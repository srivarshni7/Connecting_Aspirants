from datetime import datetime, timezone
from app.extensions import db


class Employee(db.Model):
    __tablename__ = 'employees'

    id              = db.Column(db.Integer, primary_key=True)
    user_id         = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'),
                                unique=True, nullable=False)
    employee_code   = db.Column(db.String(20), unique=True, nullable=False)
    full_name       = db.Column(db.String(150), nullable=False)
    phone           = db.Column(db.String(30), nullable=True)
    department_id   = db.Column(db.Integer,
                                db.ForeignKey('departments.id', ondelete='SET NULL'),
                                nullable=True)
    designation     = db.Column(db.String(100), nullable=True)
    joining_date    = db.Column(db.Date, nullable=True)
    is_active       = db.Column(db.Boolean, nullable=False, default=True)
    created_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc))
    updated_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc),
                                onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    user       = db.relationship('User',       back_populates='employee')
    department = db.relationship('Department', back_populates='employees')
    assignments       = db.relationship('ProjectAssignment', back_populates='employee',
                                        lazy='dynamic', cascade='all, delete-orphan')
    attendance_records = db.relationship('AttendanceRecord', back_populates='employee',
                                         lazy='dynamic', cascade='all, delete-orphan')
    production_records = db.relationship('ProductionRecord', back_populates='employee',
                                         lazy='dynamic', cascade='all, delete-orphan')
    tasks              = db.relationship('ProjectTask', back_populates='assigned_to_emp',
                                         lazy='dynamic', foreign_keys='ProjectTask.assigned_to')

    def to_dict(self, include_user=False):
        data = {
            'id':            self.id,
            'employee_code': self.employee_code,
            'full_name':     self.full_name,
            'phone':         self.phone,
            'designation':   self.designation,
            'joining_date':  self.joining_date.isoformat() if self.joining_date else None,
            'is_active':     self.is_active,
            'department':    self.department.to_dict() if self.department else None,
            'created_at':    self.created_at.isoformat() if self.created_at else None,
        }
        if include_user and self.user:
            data['email'] = self.user.email
            data['user_id'] = self.user.id
        return data

    def __repr__(self):
        return f'<Employee {self.employee_code}: {self.full_name}>'
