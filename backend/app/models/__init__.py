from app.extensions import db

# Import all models so SQLAlchemy discovers them for migrations
from app.models.user import User
from app.models.department import Department
from app.models.employee import Employee
from app.models.client import Client
from app.models.project_request import ProjectRequest
from app.models.quotation import Quotation
from app.models.quotation_line_item import QuotationLineItem
from app.models.project import Project, ProjectAssignment, ProjectActivityHistory
from app.models.task import ProjectTask, TaskUpdate
from app.models.invoice import Invoice, Payment
from app.models.attendance import AttendanceRecord
from app.models.production import (
    ProductionActivityCategory,
    ProductionRecord,
    ProductionActivityEntry,
    ProductionCalculationConfig,
)
from app.models.notification import Notification
from app.models.email_history import EmailHistory
from app.models.settings import CompanySetting
from app.models.faq import FAQRecord
