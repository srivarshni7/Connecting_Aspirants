from datetime import date as _date
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from sqlalchemy import func
from app.extensions import db


def _parse_date(val):
    if val is None: return None
    if isinstance(val, _date): return val
    return _date.fromisoformat(str(val)[:10])
from app.models.production import (
    ProductionRecord, ProductionActivityEntry,
    ProductionActivityCategory, ProductionCalculationConfig
)
from app.models.employee import Employee
from app.utils.responses import success, created, error, not_found, conflict, paginated
from app.utils.pagination import get_pagination_args, paginate_query
from app.middleware.auth_middleware import admin_required

production_bp = Blueprint('production', __name__)

# Every endpoint in this blueprint requires admin role
@production_bp.before_request
@jwt_required()
def require_admin():
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return error('Production Report is restricted to Admin.', status_code=403)

@production_bp.get('/categories')
def list_categories():
    cats = ProductionActivityCategory.query.filter_by(is_active=True)\
               .order_by(ProductionActivityCategory.department_slug,
                         ProductionActivityCategory.display_order).all()
    # Group by department
    grouped = {}
    for c in cats:
        grouped.setdefault(c.department_slug, []).append(c.to_dict())
    return success(grouped)

@production_bp.get('/records')
def list_records():
    page, per_page = get_pagination_args()
    q = ProductionRecord.query
    emp_id    = request.args.get('employee_id')
    dept      = request.args.get('department_slug')
    date      = request.args.get('date')
    date_from = request.args.get('date_from')
    date_to   = request.args.get('date_to')
    if emp_id:    q = q.filter(ProductionRecord.employee_id == int(emp_id))
    if dept:      q = q.filter(ProductionRecord.department_slug == dept)
    if date:      q = q.filter(ProductionRecord.report_date == date)
    if date_from: q = q.filter(ProductionRecord.report_date >= date_from)
    if date_to:   q = q.filter(ProductionRecord.report_date <= date_to)
    q = q.order_by(ProductionRecord.report_date.desc())
    items, total = paginate_query(q, page, per_page)
    return paginated([r.to_dict() for r in items], total, page, per_page)

@production_bp.post('/records')
def create_record():
    data    = request.get_json(silent=True) or {}
    emp_id  = data.get('employee_id')
    date    = data.get('report_date')
    dept    = data.get('department_slug')
    entries = data.get('entries', [])
    if not emp_id or not date or not dept:
        return error('employee_id, report_date and department_slug are required.')
    # Check duplicate
    existing = ProductionRecord.query.filter_by(
        employee_id=emp_id, report_date=date, department_slug=dept
    ).first()
    if existing:
        return conflict(f'Record already exists for this employee, date and department. Use PATCH to edit.')
    if not Employee.query.get(emp_id):
        return error('Employee not found.', status_code=404)
    record = ProductionRecord(
        employee_id=emp_id, report_date=_parse_date(date), department_slug=dept,
        recorded_by=int(get_jwt_identity()), comments=data.get('comments'),
    )
    db.session.add(record)
    db.session.flush()
    for e in entries:
        cat_id = e.get('category_id')
        qty    = int(e.get('quantity', 0))
        if cat_id is not None:
            entry = ProductionActivityEntry(
                production_record_id=record.id, category_id=cat_id, quantity=qty
            )
            db.session.add(entry)
    db.session.commit()
    return created(record.to_dict())

@production_bp.get('/records/<int:rec_id>')
def get_record(rec_id):
    record = ProductionRecord.query.get_or_404(rec_id)
    return success(record.to_dict())

@production_bp.patch('/records/<int:rec_id>')
def update_record(rec_id):
    record = ProductionRecord.query.get_or_404(rec_id)
    data   = request.get_json(silent=True) or {}
    if 'comments' in data: record.comments = data['comments']
    for e in data.get('entries', []):
        cat_id = e.get('category_id')
        qty    = int(e.get('quantity', 0))
        if cat_id is None: continue
        existing = ProductionActivityEntry.query.filter_by(
            production_record_id=rec_id, category_id=cat_id
        ).first()
        if existing:
            existing.quantity = qty
        else:
            db.session.add(ProductionActivityEntry(
                production_record_id=rec_id, category_id=cat_id, quantity=qty
            ))
    db.session.commit()
    return success(record.to_dict())

@production_bp.get('/summary')
def get_summary():
    emp_id    = request.args.get('employee_id')
    dept      = request.args.get('department_slug')
    date_from = request.args.get('date_from')
    date_to   = request.args.get('date_to')

    q = db.session.query(
        ProductionActivityCategory.department_slug,
        ProductionActivityCategory.activity_name,
        func.sum(ProductionActivityEntry.quantity).label('total_quantity'),
    ).join(ProductionActivityEntry,
           ProductionActivityEntry.category_id == ProductionActivityCategory.id)\
     .join(ProductionRecord,
           ProductionRecord.id == ProductionActivityEntry.production_record_id)

    if emp_id:    q = q.filter(ProductionRecord.employee_id == int(emp_id))
    if dept:      q = q.filter(ProductionRecord.department_slug == dept)
    if date_from: q = q.filter(ProductionRecord.report_date >= date_from)
    if date_to:   q = q.filter(ProductionRecord.report_date <= date_to)

    q = q.group_by(ProductionActivityCategory.department_slug,
                   ProductionActivityCategory.activity_name)

    rows = q.all()

    # Check if production percentage formula is configured
    total_configured = ProductionCalculationConfig.query.filter_by(is_configured=True).count()
    total_categories = ProductionActivityCategory.query.filter_by(is_active=True).count()
    pct_configured   = total_configured == total_categories and total_categories > 0

    return success({
        'activities': [
            {'department_slug': r[0], 'activity_name': r[1], 'total_quantity': int(r[2] or 0)}
            for r in rows
        ],
        'percentage_configured': pct_configured,
        'percentage_note': (
            None if pct_configured
            else 'Production percentage formula not yet configured. Contact Admin to configure activity weights.'
        ),
    })

@production_bp.get('/config')
def get_config():
    configs = ProductionCalculationConfig.query.all()
    return success([c.to_dict() for c in configs])

@production_bp.patch('/config/<int:cfg_id>')
def update_config(cfg_id):
    cfg  = ProductionCalculationConfig.query.get_or_404(cfg_id)
    data = request.get_json(silent=True) or {}
    if 'weight'         in data: cfg.weight         = data['weight']
    if 'target_per_day' in data: cfg.target_per_day = data['target_per_day']
    if 'is_configured'  in data: cfg.is_configured  = bool(data['is_configured'])
    cfg.updated_by = int(get_jwt_identity())
    db.session.commit()
    return success(cfg.to_dict())
