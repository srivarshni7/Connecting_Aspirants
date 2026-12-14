from datetime import datetime, timezone
from app.extensions import db


class AttendanceRecord(db.Model):
    __tablename__ = 'attendance_records'

    id              = db.Column(db.Integer, primary_key=True)
    employee_id     = db.Column(db.Integer,
                                db.ForeignKey('employees.id', ondelete='CASCADE'),
                                nullable=False)
    attendance_date = db.Column(db.Date, nullable=False)
    status          = db.Column(db.String(20), nullable=False)
    remarks         = db.Column(db.Text, nullable=True)
    recorded_by     = db.Column(db.Integer,
                                db.ForeignKey('users.id', ondelete='RESTRICT'),
                                nullable=False)
    created_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc))
    updated_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc),
                                onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.UniqueConstraint('employee_id', 'attendance_date',
                            name='uq_attendance_employee_date'),
        db.CheckConstraint(
            "status IN ('present','absent','late')",
            name='ck_attendance_status'
        ),
    )

    # Relationships
    employee = db.relationship('Employee', back_populates='attendance_records')
    recorder = db.relationship('User', foreign_keys=[recorded_by])

    def to_dict(self):
        return {
            'id':              self.id,
            'employee_id':     self.employee_id,
            'employee_name':   self.employee.full_name if self.employee else None,
            'employee_code':   self.employee.employee_code if self.employee else None,
            'attendance_date': self.attendance_date.isoformat() if self.attendance_date else None,
            'status':          self.status,
            'remarks':         self.remarks,
            'recorded_by':     self.recorded_by,
            'created_at':      self.created_at.isoformat() if self.created_at else None,
        }
