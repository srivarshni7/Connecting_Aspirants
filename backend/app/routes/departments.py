from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from app.extensions import db
from app.models.department import Department
from app.utils.responses import success, created, error
from app.middleware.auth_middleware import admin_required

departments_bp = Blueprint('departments', __name__)

@departments_bp.get('')
@jwt_required()
def list_departments():
    depts = Department.query.filter_by(is_active=True).order_by(Department.name).all()
    return success([d.to_dict() for d in depts])

@departments_bp.post('')
@jwt_required()
@admin_required
def create_department():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    slug = (data.get('slug') or '').strip()
    if not name or not slug:
        return error('name and slug are required.')
    if Department.query.filter_by(slug=slug).first():
        return error('Slug already exists.', status_code=409)
    dept = Department(name=name, slug=slug, description=data.get('description'))
    db.session.add(dept)
    db.session.commit()
    return created(dept.to_dict())

@departments_bp.patch('/<int:dept_id>')
@jwt_required()
@admin_required
def update_department(dept_id):
    dept = Department.query.get_or_404(dept_id)
    data = request.get_json(silent=True) or {}
    if 'name'        in data: dept.name        = data['name']
    if 'description' in data: dept.description = data['description']
    if 'is_active'   in data: dept.is_active   = bool(data['is_active'])
    db.session.commit()
    return success(dept.to_dict())
