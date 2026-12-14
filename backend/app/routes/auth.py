from datetime import datetime, timezone
from flask import Blueprint, request
from flask_jwt_extended import (
    create_access_token, create_refresh_token,
    jwt_required, get_jwt_identity, get_jwt,
)
from app.extensions import db
from app.models.user import User
from app.utils.responses import success, error, unauthorized

auth_bp = Blueprint('auth', __name__)


@auth_bp.post('/login')
def login():
    data = request.get_json(silent=True) or {}
    email    = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    role     = data.get('role') or ''

    if not email or not password or not role:
        return error('Email, password and role are required.', status_code=400)

    if role not in ('admin', 'employee', 'client'):
        return error('Invalid role.', status_code=400)

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return unauthorized('Invalid email or password.')

    if not user.is_active:
        return unauthorized('Your account is deactivated. Contact admin.')

    if user.role != role:
        return unauthorized(f'This account is not registered as {role}.')

    # Update last login
    user.last_login = datetime.now(timezone.utc)
    db.session.commit()

    additional_claims = {'role': user.role}
    access_token  = create_access_token(identity=str(user.id),
                                        additional_claims=additional_claims)
    refresh_token = create_refresh_token(identity=str(user.id),
                                         additional_claims=additional_claims)

    return success({
        'access_token':  access_token,
        'refresh_token': refresh_token,
        'user':          user.to_dict(),
    }, 'Login successful')


@auth_bp.post('/refresh')
@jwt_required(refresh=True)
def refresh():
    user_id = int(int(get_jwt_identity()))
    user    = User.query.get(user_id)
    if not user or not user.is_active:
        return unauthorized('Account not found or deactivated.')

    claims = {'role': user.role}
    access_token = create_access_token(identity=str(user_id), additional_claims=claims)
    return success({'access_token': access_token, 'user': user.to_dict()}, 'Token refreshed')


@auth_bp.post('/logout')
@jwt_required()
def logout():
    # Stateless JWT — client discards the token.
    # In a future version, add a token blocklist here.
    return success(message='Logged out successfully')


@auth_bp.post('/change-password')
@jwt_required()
def change_password():
    user_id  = int(int(get_jwt_identity()))
    user     = User.query.get_or_404(user_id)
    data     = request.get_json(silent=True) or {}
    current  = data.get('current_password') or ''
    new_pass = data.get('new_password') or ''

    if not current or not new_pass:
        return error('Current and new password are required.')

    if not user.check_password(current):
        return error('Current password is incorrect.', status_code=401)

    if len(new_pass) < 8:
        return error('New password must be at least 8 characters.')

    user.set_password(new_pass)
    db.session.commit()
    return success(message='Password changed successfully')
