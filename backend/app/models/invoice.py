from datetime import datetime, timezone
from app.extensions import db


class Invoice(db.Model):
    __tablename__ = 'invoices'

    id              = db.Column(db.Integer, primary_key=True)
    invoice_number  = db.Column(db.String(30), unique=True, nullable=False)
    client_id       = db.Column(db.Integer,
                                db.ForeignKey('clients.id', ondelete='RESTRICT'),
                                nullable=False)
    project_id      = db.Column(db.Integer,
                                db.ForeignKey('projects.id', ondelete='RESTRICT'),
                                nullable=False)
    quotation_id    = db.Column(db.Integer,
                                db.ForeignKey('quotations.id', ondelete='RESTRICT'),
                                nullable=False)
    invoice_date    = db.Column(db.Date, nullable=False)
    due_date        = db.Column(db.Date, nullable=False)
    amount          = db.Column(db.Numeric(12, 2), nullable=False)
    tax_rate        = db.Column(db.Numeric(5, 2), nullable=False, default=0)
    tax_amount      = db.Column(db.Numeric(12, 2), nullable=True)
    total_amount    = db.Column(db.Numeric(12, 2), nullable=False)
    payment_status  = db.Column(db.String(20), nullable=False, default='unpaid')
    notes           = db.Column(db.Text, nullable=True)
    pdf_path        = db.Column(db.String(500), nullable=True)
    created_by      = db.Column(db.Integer,
                                db.ForeignKey('users.id', ondelete='SET NULL'),
                                nullable=True)
    created_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc))
    updated_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc),
                                onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.CheckConstraint(
            "payment_status IN ('unpaid','partially_paid','paid','overdue')",
            name='ck_invoice_payment_status'
        ),
    )

    # Relationships
    client    = db.relationship('Client', back_populates='invoices')
    project   = db.relationship('Project', back_populates='invoice')
    quotation = db.relationship('Quotation', back_populates='invoice')
    payments  = db.relationship('Payment', back_populates='invoice',
                                cascade='all, delete-orphan', lazy='dynamic')
    creator   = db.relationship('User', foreign_keys=[created_by])

    @property
    def amount_paid(self):
        return sum(float(p.amount_paid) for p in self.payments)

    def to_dict(self):
        return {
            'id':              self.id,
            'invoice_number':  self.invoice_number,
            'client_id':       self.client_id,
            'project_id':      self.project_id,
            'quotation_id':    self.quotation_id,
            'invoice_date':    self.invoice_date.isoformat() if self.invoice_date else None,
            'due_date':        self.due_date.isoformat() if self.due_date else None,
            'amount':          float(self.amount) if self.amount else 0,
            'tax_rate':        float(self.tax_rate) if self.tax_rate else 0,
            'tax_amount':      float(self.tax_amount) if self.tax_amount else 0,
            'total_amount':    float(self.total_amount) if self.total_amount else 0,
            'amount_paid':     self.amount_paid,
            'payment_status':  self.payment_status,
            'notes':           self.notes,
            'created_at':      self.created_at.isoformat() if self.created_at else None,
        }


class Payment(db.Model):
    __tablename__ = 'payments'

    id               = db.Column(db.Integer, primary_key=True)
    invoice_id       = db.Column(db.Integer,
                                 db.ForeignKey('invoices.id', ondelete='CASCADE'),
                                 nullable=False)
    amount_paid      = db.Column(db.Numeric(12, 2), nullable=False)
    payment_date     = db.Column(db.Date, nullable=False)
    payment_method   = db.Column(db.String(50), nullable=True)
    reference_number = db.Column(db.String(100), nullable=True)
    recorded_by      = db.Column(db.Integer,
                                 db.ForeignKey('users.id', ondelete='SET NULL'),
                                 nullable=True)
    notes            = db.Column(db.Text, nullable=True)
    created_at       = db.Column(db.DateTime, nullable=False,
                                 default=lambda: datetime.now(timezone.utc))

    # Relationships
    invoice  = db.relationship('Invoice', back_populates='payments')
    recorder = db.relationship('User', foreign_keys=[recorded_by])

    def to_dict(self):
        return {
            'id':               self.id,
            'invoice_id':       self.invoice_id,
            'amount_paid':      float(self.amount_paid) if self.amount_paid else 0,
            'payment_date':     self.payment_date.isoformat() if self.payment_date else None,
            'payment_method':   self.payment_method,
            'reference_number': self.reference_number,
            'notes':            self.notes,
            'created_at':       self.created_at.isoformat() if self.created_at else None,
        }
