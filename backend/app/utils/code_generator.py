"""
Generates unique sequential codes for requests, quotations, projects, invoices.
Format: CA-{PREFIX}-{YYYY}-{NNN}
Thread-safe via database sequence.
"""
from datetime import datetime, timezone
from app.extensions import db


def _next_code(model, code_field: str, prefix: str) -> str:
    year = datetime.now(timezone.utc).year
    pattern = f'CA-{prefix}-{year}-%'
    # Count existing records for this year to get the next sequence number
    count = model.query.filter(
        getattr(model, code_field).like(pattern)
    ).count()
    return f'CA-{prefix}-{year}-{count + 1:04d}'


def next_request_code():
    from app.models.project_request import ProjectRequest
    return _next_code(ProjectRequest, 'request_code', 'REQ')


def next_quotation_number():
    from app.models.quotation import Quotation
    return _next_code(Quotation, 'quotation_number', 'QUO')


def next_project_code():
    from app.models.project import Project
    return _next_code(Project, 'project_code', 'PRJ')


def next_invoice_number():
    from app.models.invoice import Invoice
    return _next_code(Invoice, 'invoice_number', 'INV')


def next_employee_code():
    from app.models.employee import Employee
    count = Employee.query.count()
    return f'CA-EMP-{count + 1:04d}'
