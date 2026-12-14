from datetime import datetime, timezone
from app.extensions import db


class EmailHistory(db.Model):
    __tablename__ = 'email_history'

    id              = db.Column(db.Integer, primary_key=True)
    recipient_email = db.Column(db.String(255), nullable=False)
    subject         = db.Column(db.String(500), nullable=False)
    body_text       = db.Column(db.Text, nullable=True)
    email_type      = db.Column(db.String(50), nullable=False)
    related_id      = db.Column(db.Integer, nullable=True)
    related_type    = db.Column(db.String(50), nullable=True)
    status          = db.Column(db.String(20), nullable=False, default='sent')
    error_message   = db.Column(db.Text, nullable=True)
    sent_by         = db.Column(db.Integer,
                                db.ForeignKey('users.id', ondelete='SET NULL'),
                                nullable=True)
    created_at      = db.Column(db.DateTime, nullable=False,
                                default=lambda: datetime.now(timezone.utc))

    sender = db.relationship('User', foreign_keys=[sent_by])

    def to_dict(self):
        return {
            'id':              self.id,
            'recipient_email': self.recipient_email,
            'subject':         self.subject,
            'email_type':      self.email_type,
            'related_id':      self.related_id,
            'related_type':    self.related_type,
            'status':          self.status,
            'error_message':   self.error_message,
            'created_at':      self.created_at.isoformat() if self.created_at else None,
        }
