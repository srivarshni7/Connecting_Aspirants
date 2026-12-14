"""
Automatic employee assignment when a project is created.
Matches project service_category to department, then assigns
the active employee with fewest active project assignments.
"""
from app.extensions import db
from app.models.project import Project, ProjectAssignment, ProjectActivityHistory
from app.models.employee import Employee
from app.models.department import Department
from app.models.notification import Notification
from app.models.user import User

SERVICE_TO_DEPT = {
    'Direct Marketing':          'direct_marketing',
    'Web Design & Development':  'web_development',
    'SEO':                       'seo',
    'Graphic Design':            'graphic_design',
    'Meta Ads / Google Ads':     'digital_marketing',
    'Operational Tasks':         'operations',
}


def auto_assign_project(project_id: int, assigned_by_user_id: int):
    project = Project.query.get(project_id)
    if not project:
        return

    dept_slug = SERVICE_TO_DEPT.get(project.service_category)
    if not dept_slug:
        _notify_admin_unassigned(project, f'Unknown service category: {project.service_category}',
                                 assigned_by_user_id)
        return

    dept = Department.query.filter_by(slug=dept_slug).first()
    if not dept:
        _notify_admin_unassigned(project, f'Department not found: {dept_slug}',
                                 assigned_by_user_id)
        return

    eligible = Employee.query.filter_by(department_id=dept.id, is_active=True).all()
    if not eligible:
        _notify_admin_unassigned(project,
                                 f'No active employees in department: {dept.name}',
                                 assigned_by_user_id)
        return

    # Select employee with fewest active assignments
    def active_project_count(emp):
        return ProjectAssignment.query.filter_by(employee_id=emp.id, is_active=True).count()

    chosen = min(eligible, key=active_project_count)

    # Set department on project
    project.department_id = dept.id

    assignment = ProjectAssignment(
        project_id  = project_id,
        employee_id = chosen.id,
        is_lead     = True,
        assigned_by = assigned_by_user_id,
        is_auto     = True,
        is_active   = True,
    )
    db.session.add(assignment)

    history = ProjectActivityHistory(
        project_id  = project_id,
        actor_id    = assigned_by_user_id,
        action      = 'auto_assignment',
        description = f'Auto-assigned to {chosen.full_name} ({dept.name})',
        new_value   = str(chosen.id),
    )
    db.session.add(history)

    # Notify the assigned employee
    if chosen.user:
        notif = Notification(
            user_id      = chosen.user_id,
            title        = 'New Project Assigned',
            message      = f'You have been assigned to project: {project.project_title}',
            type         = 'assignment',
            related_id   = project_id,
            related_type = 'project',
        )
        db.session.add(notif)

    db.session.commit()


def _notify_admin_unassigned(project, reason: str, actor_id: int):
    history = ProjectActivityHistory(
        project_id  = project.id,
        actor_id    = actor_id,
        action      = 'assignment_failed',
        description = reason,
    )
    db.session.add(history)

    # Notify all admin users
    admins = User.query.filter_by(role='admin', is_active=True).all()
    for admin in admins:
        notif = Notification(
            user_id      = admin.id,
            title        = 'Project Assignment Required',
            message      = f'Could not auto-assign project "{project.project_title}". Reason: {reason}',
            type         = 'assignment_failed',
            related_id   = project.id,
            related_type = 'project',
        )
        db.session.add(notif)

    db.session.commit()
