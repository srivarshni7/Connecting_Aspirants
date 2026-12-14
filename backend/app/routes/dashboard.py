"""
Admin dashboard overview statistics.
All values come from live database queries — nothing is hardcoded.
"""
from flask import Blueprint
from flask_jwt_extended import jwt_required
from sqlalchemy import func, extract
from datetime import datetime, timezone, date
from app.extensions import db
from app.models.project_request import ProjectRequest
from app.models.quotation import Quotation
from app.models.project import Project
from app.models.client import Client
from app.models.employee import Employee
from app.models.invoice import Invoice
from app.utils.responses import success
from app.middleware.auth_middleware import admin_required

dashboard_bp = Blueprint('dashboard', __name__)


@dashboard_bp.get('/stats')
@jwt_required()
@admin_required
def get_stats():
    # Request counts
    total_requests  = ProjectRequest.query.count()
    new_requests    = ProjectRequest.query.filter_by(status='new').count()
    under_review    = ProjectRequest.query.filter_by(status='under_review').count()
    approved_reqs   = ProjectRequest.query.filter_by(status='approved').count()
    rejected_reqs   = ProjectRequest.query.filter_by(status='rejected').count()

    # Quotation counts
    total_quotes    = Quotation.query.count()
    draft_quotes    = Quotation.query.filter_by(status='draft').count()
    sent_quotes     = Quotation.query.filter_by(status='sent').count()
    accepted_quotes = Quotation.query.filter_by(status='accepted').count()
    rejected_quotes = Quotation.query.filter_by(status='rejected').count()

    # Project counts
    total_projects     = Project.query.count()
    not_started        = Project.query.filter_by(status='not_started').count()
    in_progress        = Project.query.filter_by(status='in_progress').count()
    on_hold            = Project.query.filter_by(status='on_hold').count()
    completed_projects = Project.query.filter_by(status='completed').count()

    # People counts
    total_clients   = Client.query.count()
    active_clients  = Client.query.filter_by(is_active=True).count()
    total_employees = Employee.query.count()
    active_employees= Employee.query.filter_by(is_active=True).count()

    # Invoice/revenue
    total_invoices  = Invoice.query.count()
    paid_invoices   = Invoice.query.filter_by(payment_status='paid').count()
    unpaid_invoices = Invoice.query.filter_by(payment_status='unpaid').count()
    overdue_invoices= Invoice.query.filter_by(payment_status='overdue').count()

    # Monthly project data (last 6 months)
    monthly_data = _monthly_project_data()

    # Project status distribution for pie chart
    status_dist = [
        {'status': 'Not Started', 'count': not_started,        'color': '#6868A0'},
        {'status': 'In Progress', 'count': in_progress,        'color': '#6C63FF'},
        {'status': 'On Hold',     'count': on_hold,            'color': '#FFB547'},
        {'status': 'Completed',   'count': completed_projects, 'color': '#4ECB71'},
    ]

    return success({
        'requests': {
            'total': total_requests,
            'new':   new_requests,
            'under_review': under_review,
            'approved': approved_reqs,
            'rejected': rejected_reqs,
        },
        'quotations': {
            'total':    total_quotes,
            'draft':    draft_quotes,
            'sent':     sent_quotes,
            'accepted': accepted_quotes,
            'rejected': rejected_quotes,
        },
        'projects': {
            'total':       total_projects,
            'not_started': not_started,
            'in_progress': in_progress,
            'on_hold':     on_hold,
            'completed':   completed_projects,
        },
        'people': {
            'total_clients':    total_clients,
            'active_clients':   active_clients,
            'total_employees':  total_employees,
            'active_employees': active_employees,
        },
        'invoices': {
            'total':   total_invoices,
            'paid':    paid_invoices,
            'unpaid':  unpaid_invoices,
            'overdue': overdue_invoices,
        },
        'charts': {
            'monthly_projects': monthly_data,
            'project_status':   status_dist,
        },
    })


def _monthly_project_data():
    """Return project counts for the last 6 calendar months."""
    from dateutil.relativedelta import relativedelta
    today = date.today()
    result = []
    for i in range(5, -1, -1):
        month_start = (today.replace(day=1) - relativedelta(months=i))
        month_end   = (month_start + relativedelta(months=1))
        count = Project.query.filter(
            Project.created_at >= month_start,
            Project.created_at < month_end,
        ).count()
        result.append({
            'month': month_start.strftime('%b %Y'),
            'projects': count,
        })
    return result
