from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.notification import Notification
from app.utils.responses import success, paginated
from app.utils.pagination import get_pagination_args, paginate_query

notifications_bp = Blueprint('notifications', __name__)

@notifications_bp.get('')
@jwt_required()
def list_notifications():
    user_id = int(get_jwt_identity())
    page, per_page = get_pagination_args()
    q = Notification.query.filter_by(user_id=user_id).order_by(Notification.created_at.desc())
    items, total = paginate_query(q, page, per_page)
    unread_count = Notification.query.filter_by(user_id=user_id, is_read=False).count()
    return paginated([n.to_dict() for n in items], total, page, per_page)

@notifications_bp.patch('/<int:notif_id>/read')
@jwt_required()
def mark_read(notif_id):
    user_id = int(get_jwt_identity())
    notif   = Notification.query.filter_by(id=notif_id, user_id=user_id).first_or_404()
    notif.is_read = True
    db.session.commit()
    return success(notif.to_dict())

@notifications_bp.post('/read-all')
@jwt_required()
def mark_all_read():
    user_id = int(get_jwt_identity())
    Notification.query.filter_by(user_id=user_id, is_read=False).update({'is_read': True})
    db.session.commit()
    return success(message='All notifications marked as read')
