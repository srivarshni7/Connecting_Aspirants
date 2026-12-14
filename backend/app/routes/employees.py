from datetime import date as _date
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.employee import Employee
from app.models.user import User
from app.utils.responses import success, created, error, not_found, paginated
from app.utils.code_generator import next_employee_code
from app.utils.pagination import get_pagination_args, paginate_query
from app.middleware.auth_middleware import admin_required

employees_bp = Blueprint('employees', __name__)


def _parse_date(val):
    """Convert an ISO date string or empty string to a Python date, or None."""
    if val is None or val == '':
        return None
    if isinstance(val, _date):
        return val
    try:
        return _date.fromisoformat(str(val)[:10])
    except (ValueError, TypeError):
        return None


def _parse_int_or_none(val):
    """Convert a value to int, returning None for empty string, None, or non-numeric input."""
    if val is None or val == '':
        return None
    try:
        return int(val)
    except (ValueError, TypeError):
        return None

@employees_bp.get('')
@jwt_required()
@admin_required
def list_employees():
    page, per_page = get_pagination_args()
    q = Employee.query
    search = request.args.get('search')
    dept   = request.args.get('department_id')
    active = request.args.get('is_active')
    if search:
        q = q.filter(Employee.full_name.ilike(f'%{search}%'))
    if dept:
        q = q.filter(Employee.department_id == int(dept))
    if active is not None:
        q = q.filter(Employee.is_active == (active.lower() == 'true'))
    q = q.order_by(Employee.full_name)
    items, total = paginate_query(q, page, per_page)
    return paginated([e.to_dict(include_user=True) for e in items], total, page, per_page)

@employees_bp.post('')
@jwt_required()
@admin_required
def create_employee():
    data = request.get_json(silent=True) or {}
    email    = (data.get('email') or '').strip().lower()
    name     = (data.get('full_name') or '').strip()
    password = data.get('password') or 'changeme123'
    if not email or not name:
        return error('email and full_name are required.')
    if User.query.filter_by(email=email).first():
        return error('Email already registered.', status_code=409)
    user = User(email=email, role='employee')
    user.set_password(password)
    db.session.add(user)
    db.session.flush()
    emp = Employee(
        user_id       = user.id,
        employee_code = next_employee_code(),
        full_name     = name,
        phone         = data.get('phone') or None,
        department_id = _parse_int_or_none(data.get('department_id')),
        designation   = data.get('designation') or None,
        joining_date  = _parse_date(data.get('joining_date')),
    )
    db.session.add(emp)
    db.session.commit()
    return created(emp.to_dict(include_user=True))

@employees_bp.patch('/me')
@jwt_required()
def update_my_profile():
    claims = get_jwt()
    if claims.get('role') != 'employee':
        return error('Not an employee account.', status_code=403)
    user_id = int(get_jwt_identity())
    emp = Employee.query.filter_by(user_id=user_id).first_or_404()
    data = request.get_json(silent=True) or {}
    # Employees can only update their own phone
    if 'phone' in data: emp.phone = data['phone']
    db.session.commit()
    return success(emp.to_dict(include_user=True))


@employees_bp.get('/me')
@jwt_required()
def get_my_profile():
    claims = get_jwt()
    if claims.get('role') != 'employee':
        return error('Not an employee account.', status_code=403)
    user_id = int(get_jwt_identity())
    emp = Employee.query.filter_by(user_id=user_id).first_or_404()
    return success(emp.to_dict(include_user=True))

@employees_bp.get('/<int:emp_id>')
@jwt_required()
@admin_required
def get_employee(emp_id):
    emp = Employee.query.get_or_404(emp_id)
    return success(emp.to_dict(include_user=True))

@employees_bp.patch('/<int:emp_id>')
@jwt_required()
@admin_required
def update_employee(emp_id):
    emp  = Employee.query.get_or_404(emp_id)
    data = request.get_json(silent=True) or {}
    if 'full_name'     in data: emp.full_name     = data['full_name']
    if 'phone'         in data: emp.phone         = data['phone']
    if 'department_id' in data: emp.department_id = _parse_int_or_none(data['department_id'])
    if 'designation'   in data: emp.designation   = data['designation']
    if 'joining_date'  in data:
        emp.joining_date = _parse_date(data['joining_date'])
    if 'is_active'     in data:
        emp.is_active = bool(data['is_active'])
        if emp.user: emp.user.is_active = emp.is_active
    db.session.commit()
    return success(emp.to_dict(include_user=True))
