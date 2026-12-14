from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.user import User
from app.utils.responses import success, error

users_bp = Blueprint('users', __name__)


@users_bp.get('/me')
@jwt_required()
def get_me():
    user = User.query.get_or_404(int(get_jwt_identity()))
    return success(user.to_dict())


@users_bp.patch('/me')
@jwt_required()
def update_me():
    user = User.query.get_or_404(int(get_jwt_identity()))
    data = request.get_json(silent=True) or {}
    # Allowed: name fields are on the Employee/Client profiles, not User
    # Only password change here (via /auth/change-password)
    db.session.commit()
    return success(user.to_dict())
