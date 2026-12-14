"""
JWT identity helpers.
Flask-JWT-Extended (v4+) requires a string identity; we store user.id as str.
These helpers cast back to int for all DB lookups.
"""
from flask_jwt_extended import get_jwt_identity as _get_identity


def current_user_id() -> int:
    """Return the current authenticated user's ID as int."""
    return int(_get_identity())
