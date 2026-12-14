from app.extensions import db


class QuotationLineItem(db.Model):
    """
    Individual service line in a quotation.
    One quotation -> many line items.
    The quotation.amount is kept in sync as the sum of all line items
    (excluding tax), so the existing invoice/project creation logic
    still works unchanged.
    """
    __tablename__ = 'quotation_line_items'

    id              = db.Column(db.Integer, primary_key=True)
    quotation_id    = db.Column(db.Integer,
                                db.ForeignKey('quotations.id', ondelete='CASCADE'),
                                nullable=False)
    description     = db.Column(db.String(300), nullable=False)
    unit_price      = db.Column(db.Numeric(12, 2), nullable=False, default=0)
    quantity        = db.Column(db.Integer, nullable=False, default=1)
    # Tax applied to this line? (True = include this line in GST calculation)
    is_taxable      = db.Column(db.Boolean, nullable=False, default=True)
    display_order   = db.Column(db.Integer, nullable=False, default=0)

    quotation = db.relationship('Quotation', back_populates='line_items')

    @property
    def line_total(self):
        return float(self.unit_price or 0) * int(self.quantity or 1)

    def to_dict(self):
        return {
            'id':            self.id,
            'quotation_id':  self.quotation_id,
            'description':   self.description,
            'unit_price':    float(self.unit_price) if self.unit_price else 0,
            'quantity':      self.quantity,
            'line_total':    self.line_total,
            'is_taxable':    self.is_taxable,
            'display_order': self.display_order,
        }
