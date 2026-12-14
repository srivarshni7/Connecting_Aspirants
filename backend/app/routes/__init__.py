from flask import Blueprint
from app.routes.auth        import auth_bp
from app.routes.users       import users_bp
from app.routes.employees   import employees_bp
from app.routes.clients     import clients_bp
from app.routes.departments import departments_bp
from app.routes.requests    import requests_bp
from app.routes.quotations  import quotations_bp
from app.routes.projects    import projects_bp
from app.routes.tasks       import tasks_bp
from app.routes.invoices    import invoices_bp
from app.routes.payments    import payments_bp
from app.routes.attendance  import attendance_bp
from app.routes.production  import production_bp
from app.routes.notifications import notifications_bp
from app.routes.settings    import settings_bp
from app.routes.faqs        import faqs_bp
from app.routes.dashboard   import dashboard_bp


def register_blueprints(app):
    prefix = '/api'
    app.register_blueprint(auth_bp,          url_prefix=f'{prefix}/auth')
    app.register_blueprint(users_bp,         url_prefix=f'{prefix}/users')
    app.register_blueprint(employees_bp,     url_prefix=f'{prefix}/employees')
    app.register_blueprint(clients_bp,       url_prefix=f'{prefix}/clients')
    app.register_blueprint(departments_bp,   url_prefix=f'{prefix}/departments')
    app.register_blueprint(requests_bp,      url_prefix=f'{prefix}/requests')
    app.register_blueprint(quotations_bp,    url_prefix=f'{prefix}/quotations')
    app.register_blueprint(projects_bp,      url_prefix=f'{prefix}/projects')
    app.register_blueprint(tasks_bp,         url_prefix=f'{prefix}/tasks')
    app.register_blueprint(invoices_bp,      url_prefix=f'{prefix}/invoices')
    app.register_blueprint(payments_bp,      url_prefix=f'{prefix}/payments')
    app.register_blueprint(attendance_bp,    url_prefix=f'{prefix}/attendance')
    app.register_blueprint(production_bp,    url_prefix=f'{prefix}/production')
    app.register_blueprint(notifications_bp, url_prefix=f'{prefix}/notifications')
    app.register_blueprint(settings_bp,      url_prefix=f'{prefix}/settings')
    app.register_blueprint(faqs_bp,          url_prefix=f'{prefix}/faqs')
    app.register_blueprint(dashboard_bp,     url_prefix=f'{prefix}/dashboard')
