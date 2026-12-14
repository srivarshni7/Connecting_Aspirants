"""
Reusable decorators for route-level authorization.
Usage:
    @jwt_required()
    @require_role('admin')
    def my_endpoint():
        ...
"""
from functools import wraps
from flask_jwt_extended import get_jwt, verify_jwt_in_request
from app.utils.responses import forbidden, unauthorized


def require_role(*roles):
    """Restrict endpoint to specific roles. Must be used after @jwt_required()."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            claims = get_jwt()
            if claims.get('role') not in roles:
                return forbidden(f"This action requires one of: {', '.join(roles)}")
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def admin_required(fn):
    """Shorthand for @require_role('admin')."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        claims = get_jwt()
        if claims.get('role') != 'admin':
            return forbidden('Admin access required')
        return fn(*args, **kwargs)
    return wrapper


def get_current_user_id():
    from flask_jwt_extended import get_jwt_identity
    return int(get_jwt_identity())


def get_current_role():
    return get_jwt().get('role')
