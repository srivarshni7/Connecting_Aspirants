from datetime import datetime, timezone
from app.extensions import db


class ProductionActivityCategory(db.Model):
    __tablename__ = 'production_activity_categories'

    id              = db.Column(db.Integer, primary_key=True)
    department_slug = db.Column(db.String(100), nullable=False)
    activity_name   = db.Column(db.String(200), nullable=False)
    display_order   = db.Column(db.Integer, nullable=False, default=0)
    is_active       = db.Column(db.Boolean, nullable=False, default=True)

    __table_args__ = (
        db.UniqueConstraint('department_slug', 'activity_name',
                            name='uq_prod_cat_dept_activity'),
    )

    entries = db.relationship('ProductionActivityEntry', back_populates='category',
                              lazy='dynamic')
    config  = db.relationship('ProductionCalculationConfig', back_populates='category',
                              uselist=False)

    def to_dict(self):
        return {
            'id':              self.id,
            'department_slug': self.department_slug,
            'activity_name':   self.activity_name,
            'display_order':   self.display_order,
            'is_active':       self.is_active,
        }


class ProductionRecord(db.Model):
    __tablename__ = 'production_records'

    id              = db.Column(db.Integer, primary_key=True)
    employee_id     = db.Column(db.Integer,
                                db.ForeignKey('employees.id', ondelete='CASCADE'),
                                nullable=False)
    report_date     = db.Column(db.Date, nullable=False)
    department_slug = db.Column(db.String(100), nullable=False)
    recorded_by     = db.Column(db.Integer,
                                db.ForeignKey('users.id', ondelete='RESTRICT'),
                                nullable=False)
    comments        = db.Column(db.Text, nullable=True)
    created_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc))
    updated_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc),
                                onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.UniqueConstraint('employee_id', 'report_date', 'department_slug',
                            name='uq_prod_record_emp_date_dept'),
    )

    employee = db.relationship('Employee', back_populates='production_records')
    recorder = db.relationship('User', foreign_keys=[recorded_by])
    entries  = db.relationship('ProductionActivityEntry', back_populates='record',
                               cascade='all, delete-orphan', lazy='joined')

    def to_dict(self):
        return {
            'id':              self.id,
            'employee_id':     self.employee_id,
            'employee_name':   self.employee.full_name if self.employee else None,
            'report_date':     self.report_date.isoformat() if self.report_date else None,
            'department_slug': self.department_slug,
            'comments':        self.comments,
            'entries':         [e.to_dict() for e in self.entries],
            'created_at':      self.created_at.isoformat() if self.created_at else None,
            'updated_at':      self.updated_at.isoformat() if self.updated_at else None,
        }


class ProductionActivityEntry(db.Model):
    __tablename__ = 'production_activity_entries'

    id                   = db.Column(db.Integer, primary_key=True)
    production_record_id = db.Column(db.Integer,
                                     db.ForeignKey('production_records.id', ondelete='CASCADE'),
                                     nullable=False)
    category_id          = db.Column(db.Integer,
                                     db.ForeignKey('production_activity_categories.id',
                                                   ondelete='RESTRICT'),
                                     nullable=False)
    quantity             = db.Column(db.Integer, nullable=False, default=0)

    __table_args__ = (
        db.UniqueConstraint('production_record_id', 'category_id',
                            name='uq_prod_entry_record_category'),
    )

    record   = db.relationship('ProductionRecord', back_populates='entries')
    category = db.relationship('ProductionActivityCategory', back_populates='entries')

    def to_dict(self):
        return {
            'id':           self.id,
            'category_id':  self.category_id,
            'activity_name': self.category.activity_name if self.category else None,
            'quantity':     self.quantity,
        }


class ProductionCalculationConfig(db.Model):
    __tablename__ = 'production_calculation_config'

    id            = db.Column(db.Integer, primary_key=True)
    category_id   = db.Column(db.Integer,
                               db.ForeignKey('production_activity_categories.id'),
                               unique=True, nullable=False)
    weight        = db.Column(db.Numeric(10, 4), nullable=True)
    target_per_day = db.Column(db.Integer, nullable=True)
    is_configured = db.Column(db.Boolean, nullable=False, default=False)
    updated_by    = db.Column(db.Integer,
                               db.ForeignKey('users.id', ondelete='SET NULL'),
                               nullable=True)
    updated_at    = db.Column(db.DateTime, nullable=False,
                               default=lambda: datetime.now(timezone.utc),
                               onupdate=lambda: datetime.now(timezone.utc))

    category = db.relationship('ProductionActivityCategory', back_populates='config')

    def to_dict(self):
        return {
            'id':             self.id,
            'category_id':    self.category_id,
            'weight':         float(self.weight) if self.weight else None,
            'target_per_day': self.target_per_day,
            'is_configured':  self.is_configured,
        }
