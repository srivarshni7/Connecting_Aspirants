from datetime import datetime, timezone
from app.extensions import db


class ProjectTask(db.Model):
    __tablename__ = 'project_tasks'

    id          = db.Column(db.Integer, primary_key=True)
    project_id  = db.Column(db.Integer,
                            db.ForeignKey('projects.id', ondelete='CASCADE'),
                            nullable=False)
    assigned_to = db.Column(db.Integer,
                            db.ForeignKey('employees.id', ondelete='SET NULL'),
                            nullable=True)
    title       = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=True)
    priority    = db.Column(db.String(20), nullable=True, default='medium')
    status      = db.Column(db.String(20), nullable=False, default='todo')
    due_date    = db.Column(db.Date, nullable=True)
    completed_at = db.Column(db.DateTime, nullable=True)
    created_by  = db.Column(db.Integer,
                            db.ForeignKey('users.id', ondelete='SET NULL'),
                            nullable=True)
    created_at  = db.Column(db.DateTime, nullable=False,
                            default=lambda: datetime.now(timezone.utc))
    updated_at  = db.Column(db.DateTime, nullable=False,
                            default=lambda: datetime.now(timezone.utc),
                            onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.CheckConstraint(
            "priority IN ('low','medium','high','urgent')",
            name='ck_task_priority'
        ),
        db.CheckConstraint(
            "status IN ('todo','in_progress','completed','cancelled')",
            name='ck_task_status'
        ),
    )

    # Relationships
    project          = db.relationship('Project', back_populates='tasks')
    assigned_to_emp  = db.relationship('Employee', back_populates='tasks',
                                       foreign_keys=[assigned_to])
    creator          = db.relationship('User', foreign_keys=[created_by])
    updates          = db.relationship('TaskUpdate', back_populates='task',
                                       cascade='all, delete-orphan', lazy='dynamic',
                                       order_by='TaskUpdate.created_at.desc()')

    def to_dict(self, include_updates=False):
        data = {
            'id':           self.id,
            'project_id':   self.project_id,
            'assigned_to':  self.assigned_to,
            'title':        self.title,
            'description':  self.description,
            'priority':     self.priority,
            'status':       self.status,
            'due_date':     self.due_date.isoformat() if self.due_date else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'created_at':   self.created_at.isoformat() if self.created_at else None,
            'updated_at':   self.updated_at.isoformat() if self.updated_at else None,
        }
        if self.assigned_to_emp:
            data['assigned_to_name'] = self.assigned_to_emp.full_name
        if include_updates:
            data['updates'] = [u.to_dict() for u in self.updates.limit(10)]
        return data


class TaskUpdate(db.Model):
    __tablename__ = 'task_updates'

    id         = db.Column(db.Integer, primary_key=True)
    task_id    = db.Column(db.Integer,
                           db.ForeignKey('project_tasks.id', ondelete='CASCADE'),
                           nullable=False)
    updated_by = db.Column(db.Integer,
                           db.ForeignKey('users.id', ondelete='RESTRICT'),
                           nullable=False)
    comment    = db.Column(db.Text, nullable=False)
    old_status = db.Column(db.String(20), nullable=True)
    new_status = db.Column(db.String(20), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False,
                           default=lambda: datetime.now(timezone.utc))

    # Relationships
    task    = db.relationship('ProjectTask', back_populates='updates')
    updater = db.relationship('User', foreign_keys=[updated_by])

    def to_dict(self):
        return {
            'id':         self.id,
            'task_id':    self.task_id,
            'comment':    self.comment,
            'old_status': self.old_status,
            'new_status': self.new_status,
            'updated_by': self.updated_by,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
