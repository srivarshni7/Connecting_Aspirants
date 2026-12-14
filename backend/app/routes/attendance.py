from datetime import date as _date
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func
from app.extensions import db
from app.models.attendance import AttendanceRecord
from app.models.employee import Employee
from app.utils.responses import success, created, error, not_found, conflict, paginated
from app.utils.pagination import get_pagination_args, paginate_query
from app.middleware.auth_middleware import admin_required


def _parse_date(val):
    if val is None: return None
    if isinstance(val, _date): return val
    return _date.fromisoformat(str(val)[:10])


attendance_bp = Blueprint('attendance', __name__)


@attendance_bp.get('')
@jwt_required()
@admin_required
def list_attendance():
    page, per_page = get_pagination_args()
    q = AttendanceRecord.query

    emp_id    = request.args.get('employee_id')
    date      = request.args.get('date')
    date_from = request.args.get('date_from')
    date_to   = request.args.get('date_to')
    status    = request.args.get('status')

    if emp_id:    q = q.filter(AttendanceRecord.employee_id == int(emp_id))
    if date:      q = q.filter(AttendanceRecord.attendance_date == date)
    if date_from: q = q.filter(AttendanceRecord.attendance_date >= date_from)
    if date_to:   q = q.filter(AttendanceRecord.attendance_date <= date_to)
    if status:    q = q.filter(AttendanceRecord.status == status)

    q = q.order_by(AttendanceRecord.attendance_date.desc())
    items, total = paginate_query(q, page, per_page)
    return paginated([r.to_dict() for r in items], total, page, per_page)


@attendance_bp.post('')
@jwt_required()
@admin_required
def record_attendance():
    data = request.get_json(silent=True) or {}
    emp_id = data.get('employee_id')
    date   = data.get('attendance_date')
    status = data.get('status')

    if not emp_id or not date or not status:
        return error('employee_id, attendance_date and status are required.')

    if status not in ('present', 'absent', 'late'):
        return error('Status must be present, absent or late.')

    # Check for duplicate
    existing = AttendanceRecord.query.filter_by(
        employee_id=emp_id, attendance_date=date
    ).first()
    if existing:
        return conflict(f'Attendance already recorded for this employee on {date}.')

    employee = Employee.query.get(emp_id)
    if not employee:
        return error('Employee not found.', status_code=404)

    record = AttendanceRecord(
        employee_id=emp_id,
        attendance_date=_parse_date(date),
        status=status,
        remarks=data.get('remarks'),
        recorded_by=int(get_jwt_identity()),
    )
    db.session.add(record)
    db.session.commit()
    return created(record.to_dict())


@attendance_bp.post('/bulk')
@jwt_required()
@admin_required
def bulk_attendance():
    data    = request.get_json(silent=True) or {}
    records = data.get('records', [])
    if not records:
        return error('records array is required.')

    created_records = []
    errors = []

    for r in records:
        emp_id = r.get('employee_id')
        date   = r.get('attendance_date')
        status = r.get('status')

        if not emp_id or not date or not status:
            errors.append({'data': r, 'error': 'Missing required fields'})
            continue

        existing = AttendanceRecord.query.filter_by(
            employee_id=emp_id, attendance_date=date
        ).first()
        if existing:
            errors.append({'employee_id': emp_id, 'date': date,
                           'error': 'Already recorded'})
            continue

        rec = AttendanceRecord(
            employee_id=emp_id,
            attendance_date=_parse_date(date),
            status=status,
            remarks=r.get('remarks'),
            recorded_by=int(get_jwt_identity()),
        )
        db.session.add(rec)
        created_records.append(rec)

    db.session.commit()
    return success({
        'created': [r.to_dict() for r in created_records],
        'errors':  errors,
    }, f'{len(created_records)} records saved')


@attendance_bp.patch('/<int:rec_id>')
@jwt_required()
@admin_required
def update_attendance(rec_id):
    rec  = AttendanceRecord.query.get_or_404(rec_id)
    data = request.get_json(silent=True) or {}
    if 'status'  in data:
        if data['status'] not in ('present', 'absent', 'late'):
            return error('Invalid status.')
        rec.status = data['status']
    if 'remarks' in data: rec.remarks = data['remarks']
    db.session.commit()
    return success(rec.to_dict())


@attendance_bp.get('/summary')
@jwt_required()
@admin_required
def attendance_summary():
    date_from = request.args.get('date_from')
    date_to   = request.args.get('date_to')
    emp_id    = request.args.get('employee_id')

    q = db.session.query(
        AttendanceRecord.employee_id,
        AttendanceRecord.status,
        func.count(AttendanceRecord.id).label('count')
    )
    if date_from: q = q.filter(AttendanceRecord.attendance_date >= date_from)
    if date_to:   q = q.filter(AttendanceRecord.attendance_date <= date_to)
    if emp_id:    q = q.filter(AttendanceRecord.employee_id == int(emp_id))

    rows = q.group_by(AttendanceRecord.employee_id, AttendanceRecord.status).all()

    # Build summary dict keyed by employee_id
    summary = {}
    for emp_id_val, status, count in rows:
        if emp_id_val not in summary:
            emp = Employee.query.get(emp_id_val)
            summary[emp_id_val] = {
                'employee_id':   emp_id_val,
                'employee_name': emp.full_name if emp else None,
                'employee_code': emp.employee_code if emp else None,
                'present':  0,
                'absent':   0,
                'late':     0,
                'total':    0,
            }
        summary[emp_id_val][status] += count
        summary[emp_id_val]['total'] += count

    return success(list(summary.values()))
