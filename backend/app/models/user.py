from datetime import datetime, timezone
import uuid
from app.extensions import db
from werkzeug.security import generate_password_hash, check_password_hash


class User(db.Model):
    __tablename__ = 'users'

    id            = db.Column(db.Integer, primary_key=True)
    uuid          = db.Column(db.String(36), unique=True, nullable=False,
                              default=lambda: str(uuid.uuid4()))
    email         = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role          = db.Column(db.String(20), nullable=False)  # admin|employee|client
    is_active     = db.Column(db.Boolean, nullable=False, default=True)
    created_at    = db.Column(db.DateTime, nullable=False,
                              default=lambda: datetime.now(timezone.utc))
    updated_at    = db.Column(db.DateTime, nullable=False,
                              default=lambda: datetime.now(timezone.utc),
                              onupdate=lambda: datetime.now(timezone.utc))
    last_login    = db.Column(db.DateTime, nullable=True)

    # Relationships (back_populates defined on the other side)
    employee   = db.relationship('Employee', back_populates='user',
                                 uselist=False, lazy='select')
    client     = db.relationship('Client', back_populates='user',
                                 uselist=False, lazy='select')
    notifications = db.relationship('Notification', back_populates='user',
                                    lazy='dynamic', cascade='all, delete-orphan')

    __table_args__ = (
        db.CheckConstraint("role IN ('admin','employee','client')", name='ck_user_role'),
    )

    def set_password(self, password: str):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def to_dict(self, include_sensitive=False):
        data = {
            'id':         self.id,
            'uuid':       self.uuid,
            'email':      self.email,
            'role':       self.role,
            'is_active':  self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None,
        }
        # Attach name from employee or client profile if available
        if self.employee:
            data['name'] = self.employee.full_name
            data['employee_id'] = self.employee.id
        elif self.client:
            data['name'] = self.client.full_name
            data['client_id'] = self.client.id
        else:
            data['name'] = self.email.split('@')[0]
        return data

    def __repr__(self):
        return f'<User {self.email} [{self.role}]>'
