from datetime import datetime, timezone, date as _date
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.project import Project, ProjectAssignment, ProjectActivityHistory
from app.models.employee import Employee
from app.models.client import Client
from app.utils.responses import success, created, error, not_found, paginated
from app.utils.pagination import get_pagination_args, paginate_query
from app.middleware.auth_middleware import admin_required


def _parse_date(val):
    if val is None: return None
    if isinstance(val, _date): return val
    return _date.fromisoformat(str(val)[:10])

projects_bp = Blueprint('projects', __name__)

def _assert_project_access(project, claims, user_id):
    role = claims.get('role')
    if role == 'admin':
        return True
    if role == 'employee':
        emp = Employee.query.filter_by(user_id=user_id).first()
        if not emp:
            return False
        return project.assignments.filter_by(employee_id=emp.id, is_active=True).first() is not None
    if role == 'client':
        client = Client.query.filter_by(user_id=user_id).first()
        return client and project.client_id == client.id
    return False

@projects_bp.get('')
@jwt_required()
@admin_required
def list_projects():
    page, per_page = get_pagination_args()
    q = Project.query
    status    = request.args.get('status')
    client_id = request.args.get('client_id')
    search    = request.args.get('search')
    if status:    q = q.filter(Project.status == status)
    if client_id: q = q.filter(Project.client_id == int(client_id))
    if search:    q = q.filter(Project.project_title.ilike(f'%{search}%'))
    q = q.order_by(Project.created_at.desc())
    items, total = paginate_query(q, page, per_page)
    return paginated([p.to_dict(include_assignments=True) for p in items], total, page, per_page)

@projects_bp.get('/my')
@jwt_required()
def my_projects():
    claims  = get_jwt()
    user_id = int(get_jwt_identity())
    role    = claims.get('role')
    if role == 'employee':
        emp = Employee.query.filter_by(user_id=user_id).first_or_404()
        project_ids = [a.project_id for a in emp.assignments.filter_by(is_active=True)]
        projects = Project.query.filter(Project.id.in_(project_ids)).all()
        return success([p.to_dict(include_assignments=True, include_tasks=True) for p in projects])
    if role == 'client':
        client = Client.query.filter_by(user_id=user_id).first_or_404()
        projects = client.projects.all()
        return success([p.to_dict(include_tasks=True) for p in projects])
    return error('Role not supported.', status_code=403)

@projects_bp.get('/<int:proj_id>')
@jwt_required()
def get_project(proj_id):
    project = Project.query.get_or_404(proj_id)
    claims  = get_jwt()
    user_id = int(get_jwt_identity())
    if not _assert_project_access(project, claims, user_id):
        return error('Access denied.', status_code=403)
    return success(project.to_dict(include_assignments=True, include_tasks=True))

@projects_bp.patch('/<int:proj_id>')
@jwt_required()
def update_project(proj_id):
    project = Project.query.get_or_404(proj_id)
    claims  = get_jwt()
    user_id = int(get_jwt_identity())
    role    = claims.get('role')
    if not _assert_project_access(project, claims, user_id):
        return error('Access denied.', status_code=403)
    data = request.get_json(silent=True) or {}
    old_status = project.status
    if role == 'admin':
        scalar_fields = ['status', 'progress_percentage', 'internal_notes', 'department_id']
        for f in scalar_fields:
            if f in data: setattr(project, f, data[f])
        for date_field in ('expected_completion', 'start_date'):
            if date_field in data:
                setattr(project, date_field, _parse_date(data[date_field]))
    elif role == 'employee':
        emp_fields = ['progress_percentage']
        for f in emp_fields:
            if f in data: setattr(project, f, data[f])

    if data.get('status') and data['status'] != old_status:
        history = ProjectActivityHistory(
            project_id  = project.id,
            actor_id    = user_id,
            action      = 'status_change',
            description = f'Status changed from {old_status} to {data["status"]}',
            old_value   = old_status,
            new_value   = data['status'],
        )
        db.session.add(history)
    db.session.commit()
    return success(project.to_dict())

@projects_bp.get('/<int:proj_id>/tasks')
@jwt_required()
def project_tasks(proj_id):
    project = Project.query.get_or_404(proj_id)
    claims  = get_jwt()
    user_id = int(get_jwt_identity())
    if not _assert_project_access(project, claims, user_id):
        return error('Access denied.', status_code=403)
    return success([t.to_dict() for t in project.tasks])

@projects_bp.post('/<int:proj_id>/tasks')
@jwt_required()
@admin_required
def add_task(proj_id):
    from app.models.task import ProjectTask
    project = Project.query.get_or_404(proj_id)
    data    = request.get_json(silent=True) or {}
    title   = (data.get('title') or '').strip()
    if not title:
        return error('Task title is required.')
    task = ProjectTask(
        project_id  = proj_id,
        assigned_to = data.get('assigned_to'),
        title       = title,
        description = data.get('description'),
        priority    = data.get('priority', 'medium'),
        due_date    = data.get('due_date'),
        created_by  = int(get_jwt_identity()),
    )
    db.session.add(task)
    db.session.commit()
    return created(task.to_dict())

@projects_bp.post('/<int:proj_id>/assignments')
@jwt_required()
@admin_required
def manual_assign(proj_id):
    from app.models.project import ProjectAssignment
    project  = Project.query.get_or_404(proj_id)
    data     = request.get_json(silent=True) or {}
    emp_id   = data.get('employee_id')
    if not emp_id:
        return error('employee_id is required.')
    employee = Employee.query.get(emp_id)
    if not employee:
        return not_found('Employee not found.')
    # Deactivate existing lead assignment
    existing = project.assignments.filter_by(is_active=True).first()
    if existing:
        existing.is_active = False
    assignment = ProjectAssignment(
        project_id  = proj_id,
        employee_id = emp_id,
        is_lead     = True,
        assigned_by = int(get_jwt_identity()),
        is_auto     = False,
        is_active   = True,
        notes       = data.get('notes'),
    )
    db.session.add(assignment)
    history = ProjectActivityHistory(
        project_id  = proj_id,
        actor_id    = int(get_jwt_identity()),
        action      = 'manual_assignment',
        description = f'Manually assigned to employee {emp_id}',
        new_value   = str(emp_id),
    )
    db.session.add(history)
    db.session.commit()
    return created(assignment.to_dict())

@projects_bp.get('/<int:proj_id>/activity')
@jwt_required()
@admin_required
def project_activity(proj_id):
    project = Project.query.get_or_404(proj_id)
    history = project.activity_history.limit(50).all()
    return success([h.to_dict() for h in history])
