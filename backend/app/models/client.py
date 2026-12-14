from datetime import datetime, timezone, date
from app.extensions import db


class Client(db.Model):
    __tablename__ = 'clients'

    id                = db.Column(db.Integer, primary_key=True)
    user_id           = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'),
                                  unique=True, nullable=True)
    full_name         = db.Column(db.String(150), nullable=False)
    company_name      = db.Column(db.String(200), nullable=True)
    email             = db.Column(db.String(255), unique=True, nullable=False)
    phone             = db.Column(db.String(30), nullable=True)
    address           = db.Column(db.Text, nullable=True)
    registration_date = db.Column(db.Date, nullable=False,
                                  default=lambda: date.today())
    is_active         = db.Column(db.Boolean, nullable=False, default=True)
    created_at        = db.Column(db.DateTime, nullable=False,
                                  default=lambda: datetime.now(timezone.utc))
    updated_at        = db.Column(db.DateTime, nullable=False,
                                  default=lambda: datetime.now(timezone.utc),
                                  onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    user       = db.relationship('User', back_populates='client')
    requests   = db.relationship('ProjectRequest', back_populates='client',
                                 lazy='dynamic')
    quotations = db.relationship('Quotation', back_populates='client',
                                 lazy='dynamic')
    projects   = db.relationship('Project', back_populates='client',
                                 lazy='dynamic')
    invoices   = db.relationship('Invoice', back_populates='client',
                                 lazy='dynamic')

    def to_dict(self):
        return {
            'id':                self.id,
            'full_name':         self.full_name,
            'company_name':      self.company_name,
            'email':             self.email,
            'phone':             self.phone,
            'address':           self.address,
            'registration_date': self.registration_date.isoformat() if self.registration_date else None,
            'is_active':         self.is_active,
            'has_portal_access': self.user_id is not None,
            'created_at':        self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self):
        return f'<Client {self.email}>'
