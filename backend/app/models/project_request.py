from datetime import datetime, timezone
from app.extensions import db


class ProjectRequest(db.Model):
    __tablename__ = 'project_requests'

    id                  = db.Column(db.Integer, primary_key=True)
    request_code        = db.Column(db.String(30), unique=True, nullable=False)
    client_id           = db.Column(db.Integer,
                                    db.ForeignKey('clients.id', ondelete='SET NULL'),
                                    nullable=True)
    submitter_name      = db.Column(db.String(150), nullable=False)
    submitter_company   = db.Column(db.String(200), nullable=True)
    submitter_email     = db.Column(db.String(255), nullable=False)
    submitter_phone     = db.Column(db.String(30), nullable=True)
    service_category    = db.Column(db.String(100), nullable=False)
    project_title       = db.Column(db.String(255), nullable=False)
    project_description = db.Column(db.Text, nullable=False)
    requirements        = db.Column(db.Text, nullable=True)
    expected_budget     = db.Column(db.Numeric(12, 2), nullable=True)
    expected_timeline   = db.Column(db.String(100), nullable=True)
    additional_notes    = db.Column(db.Text, nullable=True)
    attachment_path     = db.Column(db.String(500), nullable=True)
    status              = db.Column(db.String(30), nullable=False, default='new')
    internal_notes      = db.Column(db.Text, nullable=True)
    rejection_reason    = db.Column(db.Text, nullable=True)
    reviewed_by         = db.Column(db.Integer,
                                    db.ForeignKey('users.id', ondelete='SET NULL'),
                                    nullable=True)
    reviewed_at         = db.Column(db.DateTime, nullable=True)
    created_at          = db.Column(db.DateTime, nullable=False,
                                    default=lambda: datetime.now(timezone.utc))
    updated_at          = db.Column(db.DateTime, nullable=False,
                                    default=lambda: datetime.now(timezone.utc),
                                    onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.CheckConstraint(
            "status IN ('new','under_review','approved','rejected')",
            name='ck_request_status'
        ),
    )

    # Relationships
    client     = db.relationship('Client', back_populates='requests')
    reviewer   = db.relationship('User', foreign_keys=[reviewed_by])
    quotations = db.relationship('Quotation', back_populates='request', lazy='dynamic')

    def to_dict(self):
        return {
            'id':                   self.id,
            'request_code':         self.request_code,
            'client_id':            self.client_id,
            'submitter_name':       self.submitter_name,
            'submitter_company':    self.submitter_company,
            'submitter_email':      self.submitter_email,
            'submitter_phone':      self.submitter_phone,
            'service_category':     self.service_category,
            'project_title':        self.project_title,
            'project_description':  self.project_description,
            'requirements':         self.requirements,
            'expected_budget':      float(self.expected_budget) if self.expected_budget else None,
            'expected_timeline':    self.expected_timeline,
            'additional_notes':     self.additional_notes,
            'attachment_path':      self.attachment_path,
            'status':               self.status,
            'internal_notes':       self.internal_notes,
            'rejection_reason':     self.rejection_reason,
            'reviewed_by':          self.reviewed_by,
            'reviewed_at':          self.reviewed_at.isoformat() if self.reviewed_at else None,
            'created_at':           self.created_at.isoformat() if self.created_at else None,
            'updated_at':           self.updated_at.isoformat() if self.updated_at else None,
        }

    def __repr__(self):
        return f'<ProjectRequest {self.request_code}>'
