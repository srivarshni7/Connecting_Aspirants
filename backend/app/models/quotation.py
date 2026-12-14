from datetime import datetime, timezone
from app.extensions import db


class Quotation(db.Model):
    __tablename__ = 'quotations'

    id                   = db.Column(db.Integer, primary_key=True)
    quotation_number     = db.Column(db.String(30), unique=True, nullable=False)
    request_id           = db.Column(db.Integer,
                                     db.ForeignKey('project_requests.id', ondelete='RESTRICT'),
                                     nullable=False)
    client_id            = db.Column(db.Integer,
                                     db.ForeignKey('clients.id', ondelete='RESTRICT'),
                                     nullable=False)
    created_by           = db.Column(db.Integer,
                                     db.ForeignKey('users.id', ondelete='RESTRICT'),
                                     nullable=False)
    project_title        = db.Column(db.String(255), nullable=False)
    project_description  = db.Column(db.Text, nullable=True)
    scope_of_work        = db.Column(db.Text, nullable=True)

    # --- Financial fields ---
    # `amount` = subtotal (sum of line items before tax).
    # Kept in sync by the route whenever line items change so the existing
    # invoice/project workflow still reads a single amount field.
    amount               = db.Column(db.Numeric(12, 2), nullable=False, default=0)
    service_charge       = db.Column(db.Numeric(12, 2), nullable=False, default=0)
    # tax_rate is applied only to taxable line items
    tax_rate             = db.Column(db.Numeric(5, 2), nullable=False, default=0)

    # --- Document metadata ---
    package_duration     = db.Column(db.String(100), nullable=True)
    prepared_by_name     = db.Column(db.String(150), nullable=True)   # e.g. RITHIKA
    prepared_by_title    = db.Column(db.String(150), nullable=True)   # e.g. PROJECT CO-ORDINATOR

    terms_and_conditions = db.Column(db.Text, nullable=True)
    payment_terms        = db.Column(db.Text, nullable=True)
    quotation_date       = db.Column(db.Date, nullable=False)
    validity_date        = db.Column(db.Date, nullable=False)
    status               = db.Column(db.String(20), nullable=False, default='draft')
    sent_at              = db.Column(db.DateTime, nullable=True)
    response_date        = db.Column(db.DateTime, nullable=True)
    response_notes       = db.Column(db.Text, nullable=True)
    pdf_path             = db.Column(db.String(500), nullable=True)
    created_at           = db.Column(db.DateTime, nullable=False,
                                     default=lambda: datetime.now(timezone.utc))
    updated_at           = db.Column(db.DateTime, nullable=False,
                                     default=lambda: datetime.now(timezone.utc),
                                     onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.CheckConstraint(
            "status IN ('draft','sent','accepted','rejected')",
            name='ck_quotation_status'
        ),
    )

    # Relationships
    request    = db.relationship('ProjectRequest', back_populates='quotations')
    client     = db.relationship('Client', back_populates='quotations')
    creator    = db.relationship('User', foreign_keys=[created_by])
    project    = db.relationship('Project', back_populates='quotation', uselist=False)
    invoice    = db.relationship('Invoice', back_populates='quotation', uselist=False)
    line_items = db.relationship('QuotationLineItem', back_populates='quotation',
                                 cascade='all, delete-orphan',
                                 order_by='QuotationLineItem.display_order')

    # ------------------------------------------------------------------ #
    #  Computed financials (all from actual data, never hardcoded)         #
    # ------------------------------------------------------------------ #

    @property
    def taxable_subtotal(self):
        """Sum of line items flagged is_taxable=True."""
        return sum(item.line_total for item in self.line_items if item.is_taxable)

    @property
    def tax_amount(self):
        if self.tax_rate:
            return round(self.taxable_subtotal * float(self.tax_rate) / 100, 2)
        return 0.0

    @property
    def total_amount(self):
        """Grand total = sum of all lines + service_charge + tax."""
        lines_total = sum(item.line_total for item in self.line_items)
        return round(lines_total + float(self.service_charge or 0) + self.tax_amount, 2)

    def sync_amount(self):
        """Call after saving line items to keep amount field in sync."""
        self.amount = sum(item.line_total for item in self.line_items)

    def to_dict(self, include_client=False, include_lines=True):
        data = {
            'id':                    self.id,
            'quotation_number':      self.quotation_number,
            'request_id':            self.request_id,
            'client_id':             self.client_id,
            'project_title':         self.project_title,
            'project_description':   self.project_description,
            'scope_of_work':         self.scope_of_work,
            'amount':                float(self.amount) if self.amount else 0,
            'service_charge':        float(self.service_charge) if self.service_charge else 0,
            'tax_rate':              float(self.tax_rate) if self.tax_rate else 0,
            'tax_amount':            self.tax_amount,
            'taxable_subtotal':      self.taxable_subtotal,
            'total_amount':          self.total_amount,
            'package_duration':      self.package_duration,
            'prepared_by_name':      self.prepared_by_name,
            'prepared_by_title':     self.prepared_by_title,
            'terms_and_conditions':  self.terms_and_conditions,
            'payment_terms':         self.payment_terms,
            'quotation_date':        self.quotation_date.isoformat() if self.quotation_date else None,
            'validity_date':         self.validity_date.isoformat() if self.validity_date else None,
            'status':                self.status,
            'sent_at':               self.sent_at.isoformat() if self.sent_at else None,
            'response_date':         self.response_date.isoformat() if self.response_date else None,
            'response_notes':        self.response_notes,
            'pdf_path':              self.pdf_path,
            'created_at':            self.created_at.isoformat() if self.created_at else None,
            'has_project':           self.project is not None,
        }
        if include_client and self.client:
            data['client'] = self.client.to_dict()
        if include_lines:
            data['line_items'] = [li.to_dict() for li in self.line_items]
        return data

    def __repr__(self):
        return f'<Quotation {self.quotation_number}>'
