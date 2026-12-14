from datetime import datetime, timezone
from app.extensions import db


class Project(db.Model):
    __tablename__ = 'projects'

    id                  = db.Column(db.Integer, primary_key=True)
    project_code        = db.Column(db.String(30), unique=True, nullable=False)
    client_id           = db.Column(db.Integer,
                                    db.ForeignKey('clients.id', ondelete='RESTRICT'),
                                    nullable=False)
    request_id          = db.Column(db.Integer,
                                    db.ForeignKey('project_requests.id', ondelete='RESTRICT'),
                                    nullable=False)
    quotation_id        = db.Column(db.Integer,
                                    db.ForeignKey('quotations.id', ondelete='RESTRICT'),
                                    unique=True, nullable=False)  # UNIQUE prevents duplicate projects
    project_title       = db.Column(db.String(255), nullable=False)
    project_description = db.Column(db.Text, nullable=True)
    requirements        = db.Column(db.Text, nullable=True)
    service_category    = db.Column(db.String(100), nullable=False)
    department_id       = db.Column(db.Integer,
                                    db.ForeignKey('departments.id', ondelete='SET NULL'),
                                    nullable=True)
    start_date          = db.Column(db.Date, nullable=True)
    expected_completion = db.Column(db.Date, nullable=True)
    actual_completion   = db.Column(db.Date, nullable=True)
    status              = db.Column(db.String(20), nullable=False, default='not_started')
    progress_percentage = db.Column(db.Integer, nullable=False, default=0)
    internal_notes      = db.Column(db.Text, nullable=True)
    created_at          = db.Column(db.DateTime, nullable=False,
                                    default=lambda: datetime.now(timezone.utc))
    updated_at          = db.Column(db.DateTime, nullable=False,
                                    default=lambda: datetime.now(timezone.utc),
                                    onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.CheckConstraint(
            "status IN ('not_started','in_progress','on_hold','completed','rejected')",
            name='ck_project_status'
        ),
        db.CheckConstraint(
            'progress_percentage >= 0 AND progress_percentage <= 100',
            name='ck_project_progress'
        ),
    )

    # Relationships
    client      = db.relationship('Client', back_populates='projects')
    request     = db.relationship('ProjectRequest', foreign_keys=[request_id])
    quotation   = db.relationship('Quotation', back_populates='project')
    department  = db.relationship('Department', back_populates='projects')
    assignments = db.relationship('ProjectAssignment', back_populates='project',
                                  cascade='all, delete-orphan', lazy='dynamic')
    tasks       = db.relationship('ProjectTask', back_populates='project',
                                  cascade='all, delete-orphan', lazy='dynamic')
    activity_history = db.relationship('ProjectActivityHistory', back_populates='project',
                                       cascade='all, delete-orphan', lazy='dynamic',
                                       order_by='ProjectActivityHistory.created_at.desc()')
    invoice     = db.relationship('Invoice', back_populates='project', uselist=False)

    def to_dict(self, include_assignments=False, include_tasks=False):
        data = {
            'id':                   self.id,
            'project_code':         self.project_code,
            'client_id':            self.client_id,
            'request_id':           self.request_id,
            'quotation_id':         self.quotation_id,
            'project_title':        self.project_title,
            'project_description':  self.project_description,
            'requirements':         self.requirements,
            'service_category':     self.service_category,
            'department_id':        self.department_id,
            'department':           self.department.to_dict() if self.department else None,
            'start_date':           self.start_date.isoformat() if self.start_date else None,
            'expected_completion':  self.expected_completion.isoformat() if self.expected_completion else None,
            'actual_completion':    self.actual_completion.isoformat() if self.actual_completion else None,
            'status':               self.status,
            'progress_percentage':  self.progress_percentage,
            'internal_notes':       self.internal_notes,
            'created_at':           self.created_at.isoformat() if self.created_at else None,
            'updated_at':           self.updated_at.isoformat() if self.updated_at else None,
        }
        if self.client:
            data['client_name'] = self.client.full_name
        if include_assignments:
            data['assignments'] = [a.to_dict() for a in self.assignments.filter_by(is_active=True)]
        if include_tasks:
            data['tasks'] = [t.to_dict() for t in self.tasks]
        return data

    def __repr__(self):
        return f'<Project {self.project_code}>'


class ProjectAssignment(db.Model):
    __tablename__ = 'project_assignments'

    id          = db.Column(db.Integer, primary_key=True)
    project_id  = db.Column(db.Integer,
                            db.ForeignKey('projects.id', ondelete='CASCADE'),
                            nullable=False)
    employee_id = db.Column(db.Integer,
                            db.ForeignKey('employees.id', ondelete='CASCADE'),
                            nullable=False)
    is_lead     = db.Column(db.Boolean, nullable=False, default=False)
    assigned_by = db.Column(db.Integer,
                            db.ForeignKey('users.id', ondelete='SET NULL'),
                            nullable=True)
    assigned_at = db.Column(db.DateTime, nullable=False,
                            default=lambda: datetime.now(timezone.utc))
    is_auto     = db.Column(db.Boolean, nullable=False, default=False)
    is_active   = db.Column(db.Boolean, nullable=False, default=True)
    notes       = db.Column(db.Text, nullable=True)

    __table_args__ = (
        db.UniqueConstraint('project_id', 'employee_id', name='uq_project_employee'),
    )

    # Relationships
    project  = db.relationship('Project', back_populates='assignments')
    employee = db.relationship('Employee', back_populates='assignments')
    assigner = db.relationship('User', foreign_keys=[assigned_by])

    def to_dict(self):
        return {
            'id':          self.id,
            'project_id':  self.project_id,
            'employee_id': self.employee_id,
            'employee':    self.employee.to_dict() if self.employee else None,
            'is_lead':     self.is_lead,
            'is_auto':     self.is_auto,
            'is_active':   self.is_active,
            'assigned_at': self.assigned_at.isoformat() if self.assigned_at else None,
            'notes':       self.notes,
        }


class ProjectActivityHistory(db.Model):
    __tablename__ = 'project_activity_history'

    id          = db.Column(db.Integer, primary_key=True)
    project_id  = db.Column(db.Integer,
                            db.ForeignKey('projects.id', ondelete='CASCADE'),
                            nullable=False)
    actor_id    = db.Column(db.Integer,
                            db.ForeignKey('users.id', ondelete='SET NULL'),
                            nullable=True)
    action      = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    old_value   = db.Column(db.Text, nullable=True)
    new_value   = db.Column(db.Text, nullable=True)
    created_at  = db.Column(db.DateTime, nullable=False,
                            default=lambda: datetime.now(timezone.utc))

    # Relationships
    project = db.relationship('Project', back_populates='activity_history')
    actor   = db.relationship('User', foreign_keys=[actor_id])

    def to_dict(self):
        return {
            'id':          self.id,
            'action':      self.action,
            'description': self.description,
            'old_value':   self.old_value,
            'new_value':   self.new_value,
            'created_at':  self.created_at.isoformat() if self.created_at else None,
            'actor_id':    self.actor_id,
        }
