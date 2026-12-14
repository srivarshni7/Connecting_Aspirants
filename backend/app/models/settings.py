from datetime import datetime, timezone
from app.extensions import db


class CompanySetting(db.Model):
    __tablename__ = 'company_settings'

    id          = db.Column(db.Integer, primary_key=True)
    key         = db.Column(db.String(100), unique=True, nullable=False)
    value       = db.Column(db.Text, nullable=True)
    description = db.Column(db.String(500), nullable=True)
    updated_by  = db.Column(db.Integer,
                            db.ForeignKey('users.id', ondelete='SET NULL'),
                            nullable=True)
    updated_at  = db.Column(db.DateTime, nullable=False,
                            default=lambda: datetime.now(timezone.utc),
                            onupdate=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'key':         self.key,
            'value':       self.value,
            'description': self.description,
            'updated_at':  self.updated_at.isoformat() if self.updated_at else None,
        }
