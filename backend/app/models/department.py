from datetime import datetime, timezone
from app.extensions import db


class Department(db.Model):
    __tablename__ = 'departments'

    id          = db.Column(db.Integer, primary_key=True)
    name        = db.Column(db.String(100), unique=True, nullable=False)
    slug        = db.Column(db.String(100), unique=True, nullable=False)
    description = db.Column(db.Text, nullable=True)
    is_active   = db.Column(db.Boolean, nullable=False, default=True)
    created_at  = db.Column(db.DateTime, nullable=False,
                            default=lambda: datetime.now(timezone.utc))

    # Relationships
    employees = db.relationship('Employee', back_populates='department', lazy='dynamic')
    projects  = db.relationship('Project',  back_populates='department', lazy='dynamic')

    def to_dict(self):
        return {
            'id':          self.id,
            'name':        self.name,
            'slug':        self.slug,
            'description': self.description,
            'is_active':   self.is_active,
        }

    def __repr__(self):
        return f'<Department {self.name}>'
