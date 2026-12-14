from datetime import datetime, timezone
from app.extensions import db


class FAQRecord(db.Model):
    __tablename__ = 'faq_records'

    id            = db.Column(db.Integer, primary_key=True)
    question      = db.Column(db.String(500), nullable=False)
    answer        = db.Column(db.Text, nullable=False)
    category      = db.Column(db.String(100), nullable=True)
    display_order = db.Column(db.Integer, nullable=False, default=0)
    is_active     = db.Column(db.Boolean, nullable=False, default=True)
    created_by    = db.Column(db.Integer,
                              db.ForeignKey('users.id', ondelete='SET NULL'),
                              nullable=True)
    created_at    = db.Column(db.DateTime, nullable=False,
                              default=lambda: datetime.now(timezone.utc))
    updated_at    = db.Column(db.DateTime, nullable=False,
                              default=lambda: datetime.now(timezone.utc),
                              onupdate=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id':            self.id,
            'question':      self.question,
            'answer':        self.answer,
            'category':      self.category,
            'display_order': self.display_order,
            'is_active':     self.is_active,
        }
