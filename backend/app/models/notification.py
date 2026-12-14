from datetime import datetime, timezone
from app.extensions import db


class Notification(db.Model):
    __tablename__ = 'notifications'

    id           = db.Column(db.Integer, primary_key=True)
    user_id      = db.Column(db.Integer,
                             db.ForeignKey('users.id', ondelete='CASCADE'),
                             nullable=False)
    title        = db.Column(db.String(255), nullable=False)
    message      = db.Column(db.Text, nullable=False)
    type         = db.Column(db.String(50), nullable=True)
    related_id   = db.Column(db.Integer, nullable=True)
    related_type = db.Column(db.String(50), nullable=True)
    is_read      = db.Column(db.Boolean, nullable=False, default=False)
    created_at   = db.Column(db.DateTime, nullable=False,
                             default=lambda: datetime.now(timezone.utc))

    user = db.relationship('User', back_populates='notifications')

    def to_dict(self):
        return {
            'id':           self.id,
            'title':        self.title,
            'message':      self.message,
            'type':         self.type,
            'related_id':   self.related_id,
            'related_type': self.related_type,
            'is_read':      self.is_read,
            'created_at':   self.created_at.isoformat() if self.created_at else None,
        }
