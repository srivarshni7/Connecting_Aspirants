from datetime import datetime, timezone
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.task import ProjectTask, TaskUpdate
from app.models.employee import Employee
from app.models.client import Client
from app.utils.responses import success, created, error
from app.middleware.auth_middleware import admin_required

tasks_bp = Blueprint('tasks', __name__)

def _can_access_task(task, claims, user_id):
    role = claims.get('role')
    if role == 'admin': return True
    if role == 'employee':
        emp = Employee.query.filter_by(user_id=user_id).first()
        return emp and task.assigned_to == emp.id
    if role == 'client':
        client = Client.query.filter_by(user_id=user_id).first()
        return client and task.project and task.project.client_id == client.id
    return False

@tasks_bp.get('/my')
@jwt_required()
def my_tasks():
    claims = get_jwt()
    if claims.get('role') != 'employee':
        return error('Employee access only.', status_code=403)
    emp = Employee.query.filter_by(user_id=int(get_jwt_identity())).first_or_404()
    q = ProjectTask.query.filter_by(assigned_to=emp.id)
    status = request.args.get('status')
    if status: q = q.filter(ProjectTask.status == status)
    tasks = q.order_by(ProjectTask.due_date.asc()).all()
    return success([t.to_dict() for t in tasks])

@tasks_bp.get('/<int:task_id>')
@jwt_required()
def get_task(task_id):
    task   = ProjectTask.query.get_or_404(task_id)
    claims = get_jwt()
    if not _can_access_task(task, claims, int(get_jwt_identity())):
        return error('Access denied.', status_code=403)
    return success(task.to_dict(include_updates=True))

@tasks_bp.patch('/<int:task_id>')
@jwt_required()
def update_task(task_id):
    task    = ProjectTask.query.get_or_404(task_id)
    claims  = get_jwt()
    user_id = int(get_jwt_identity())
    role    = claims.get('role')
    if not _can_access_task(task, claims, user_id):
        return error('Access denied.', status_code=403)
    data = request.get_json(silent=True) or {}
    old_status = task.status
    if role == 'admin':
        for f in ['title','description','priority','status','due_date','assigned_to']:
            if f in data: setattr(task, f, data[f])
    elif role == 'employee':
        for f in ['status']:
            if f in data: setattr(task, f, data[f])
    if data.get('status') == 'completed' and task.status == 'completed':
        task.completed_at = datetime.now(timezone.utc)
    db.session.commit()
    return success(task.to_dict())

@tasks_bp.delete('/<int:task_id>')
@jwt_required()
@admin_required
def delete_task(task_id):
    task = ProjectTask.query.get_or_404(task_id)
    db.session.delete(task)
    db.session.commit()
    return success(message='Task deleted')

@tasks_bp.post('/<int:task_id>/updates')
@jwt_required()
def add_update(task_id):
    task    = ProjectTask.query.get_or_404(task_id)
    claims  = get_jwt()
    user_id = int(get_jwt_identity())
    if not _can_access_task(task, claims, user_id):
        return error('Access denied.', status_code=403)
    if claims.get('role') == 'client':
        return error('Clients cannot add task updates.', status_code=403)
    data    = request.get_json(silent=True) or {}
    comment = (data.get('comment') or '').strip()
    if not comment:
        return error('comment is required.')
    old_status = task.status
    new_status = data.get('new_status')
    if new_status and new_status != old_status:
        task.status = new_status
        if new_status == 'completed':
            task.completed_at = datetime.now(timezone.utc)
    update = TaskUpdate(
        task_id    = task_id,
        updated_by = user_id,
        comment    = comment,
        old_status = old_status,
        new_status = new_status or old_status,
    )
    db.session.add(update)
    db.session.commit()
    return created(update.to_dict())

@tasks_bp.get('/<int:task_id>/updates')
@jwt_required()
def get_updates(task_id):
    task   = ProjectTask.query.get_or_404(task_id)
    claims = get_jwt()
    if not _can_access_task(task, claims, int(get_jwt_identity())):
        return error('Access denied.', status_code=403)
    updates = task.updates.limit(50).all()
    return success([u.to_dict() for u in updates])
