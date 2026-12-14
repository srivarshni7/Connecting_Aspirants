import os
from flask import Blueprint, request, current_app, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename

from app.extensions import db
from app.models.settings import CompanySetting
from app.utils.responses import success, error
from app.middleware.auth_middleware import admin_required

settings_bp = Blueprint('settings', __name__)

PUBLIC_KEYS = {
    'company_name', 'company_subtitle', 'company_email', 'company_phone',
    'company_address', 'company_website', 'currency_code', 'currency_symbol',
}

LOGO_EXTENSIONS = {'webp', 'png', 'jpg', 'jpeg'}


@settings_bp.get('/public')
def get_public_settings():
    rows = CompanySetting.query.filter(CompanySetting.key.in_(PUBLIC_KEYS)).all()
    return success({s.key: s.value for s in rows})


@settings_bp.get('')
@jwt_required()
@admin_required
def get_all_settings():
    # Never return SMTP password to frontend
    rows = CompanySetting.query.filter(CompanySetting.key != 'smtp_pass').all()
    return success({s.key: s.value for s in rows})


@settings_bp.patch('')
@jwt_required()
@admin_required
def update_settings():
    data    = request.get_json(silent=True) or {}
    user_id = int(get_jwt_identity())
    for key, value in data.items():
        setting = CompanySetting.query.filter_by(key=key).first()
        if setting:
            setting.value      = str(value) if value is not None else None
            setting.updated_by = user_id
        else:
            db.session.add(CompanySetting(
                key=key, value=str(value) if value else None, updated_by=user_id
            ))
    db.session.commit()
    return success(message='Settings updated')


@settings_bp.post('/logo')
@jwt_required()
@admin_required
def upload_logo():
    """Upload company logo. Saved as instance/logo.{ext}"""
    if 'logo' not in request.files:
        return error('No file uploaded. Send file in field "logo".')

    f = request.files['logo']
    if not f or not f.filename:
        return error('Empty file.')

    ext = f.filename.rsplit('.', 1)[-1].lower() if '.' in f.filename else ''
    if ext not in LOGO_EXTENSIONS:
        return error(f'Invalid file type. Allowed: {", ".join(LOGO_EXTENSIONS)}')

    max_mb = int(current_app.config.get('MAX_CONTENT_LENGTH', 10 * 1024 * 1024)) // (1024 * 1024)
    instance_dir = current_app.instance_path
    os.makedirs(instance_dir, exist_ok=True)

    # Remove any old logo files first
    for old_ext in LOGO_EXTENSIONS:
        old_path = os.path.join(instance_dir, f'logo.{old_ext}')
        if os.path.isfile(old_path):
            os.remove(old_path)

    save_path = os.path.join(instance_dir, f'logo.{ext}')
    f.save(save_path)

    # Update setting to record the path
    setting = CompanySetting.query.filter_by(key='company_logo_path').first()
    if setting:
        setting.value = save_path
    else:
        db.session.add(CompanySetting(
            key='company_logo_path',
            value=save_path,
            description='Path to company logo file',
        ))
    db.session.commit()

    return success({'logo_path': save_path}, 'Logo uploaded successfully')


@settings_bp.get('/logo')
def get_logo():
    """Serve the company logo if it exists."""
    for ext in LOGO_EXTENSIONS:
        try:
            path = os.path.join(current_app.instance_path, f'logo.{ext}')
            if os.path.isfile(path):
                return send_file(path)
        except Exception:
            pass
    return error('No logo uploaded.', status_code=404)


@settings_bp.post('/test-email')
@jwt_required()
@admin_required
def test_email():
    """Send a test email to verify SMTP configuration."""
    from app.models.settings import CompanySetting
    settings = {s.key: s.value for s in CompanySetting.query.all()}
    admin_email = settings.get('company_email') or ''

    if not admin_email:
        return error('Set company_email in settings first.')

    from flask import current_app
    from app.extensions import mail
    from flask_mail import Message

    dev_mode = current_app.config.get('DEV_EMAIL_MODE', True)
    if isinstance(dev_mode, str):
        dev_mode = dev_mode.lower() in ('true', '1', 'yes')

    if dev_mode:
        return success(
            message='DEV_EMAIL_MODE is enabled. '
                    'Set DEV_EMAIL_MODE=false with valid SMTP credentials to send real emails.'
        )

    try:
        msg = Message(
            subject='Test Email from Connecting Aspirants Dashboard',
            recipients=[admin_email],
            body='This is a test email from your Connecting Aspirants management dashboard.',
        )
        mail.send(msg)
        return success(message=f'Test email sent to {admin_email}')
    except Exception as exc:
        return error(f'Email test failed: {str(exc)}', status_code=500)
