"""
Email service for Connecting Aspirants.

In DEV_EMAIL_MODE=true (default):
  - Emails are logged to the console/file, NOT sent.
  - email_history records are saved with status='skipped'.

In production (DEV_EMAIL_MODE=false with valid SMTP config):
  - Emails are sent via Flask-Mail.
  - email_history records status='sent' or 'failed'.
  - On failure: error is raised to the caller (never silently swallowed).
"""
import os
import logging
from datetime import datetime, timezone
from flask import current_app
from flask_mail import Message

from app.extensions import db, mail
from app.models.email_history import EmailHistory

logger = logging.getLogger(__name__)


def _get_history(recipient, subject, email_type, related_id=None,
                 related_type=None, sent_by=None):
    return EmailHistory(
        recipient_email=recipient,
        subject=subject,
        email_type=email_type,
        related_id=related_id,
        related_type=related_type,
        sent_by=sent_by,
    )


def send_quotation_email(
    quotation,
    pdf_bytes: bytes,
    sender_user_id: int | None = None,
) -> dict:
    """
    Send a quotation email with the PDF attached.

    Returns:
        { 'success': bool, 'mode': 'sent'|'skipped'|'failed', 'error': str|None }

    Raises:
        RuntimeError if dev_mode=False and sending fails (so the caller can
        surface the error rather than showing a false success).
    """
    dev_mode = current_app.config.get('DEV_EMAIL_MODE', True)

    if isinstance(dev_mode, str):
        dev_mode = dev_mode.lower() in ('true', '1', 'yes')

    client   = quotation.client
    to_email = client.email if client else None
    if not to_email:
        raise ValueError('Quotation has no client email address.')

    company_name = _setting('company_name') or 'Connecting Aspirants'
    sender_email = current_app.config.get('MAIL_DEFAULT_SENDER', ('Connecting Aspirants', 'noreply@connectingaspirants.com'))

    subject = (
        f'Quotation {quotation.quotation_number} from {company_name} '
        f'— {quotation.project_title}'
    )

    body_html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #1565C0; padding: 20px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 20px;">{company_name}</h1>
        <p style="color: #90CAF9; margin: 4px 0 0; font-size: 13px;">IT Services &amp; Consulting</p>
      </div>
      <div style="padding: 24px; background: #f9f9f9;">
        <p style="font-size: 15px; color: #333;">Dear {client.full_name if client else 'Valued Client'},</p>
        <p style="color: #555;">
          Thank you for your interest in {company_name}. Please find attached
          <strong>Quotation {quotation.quotation_number}</strong> for
          <strong>{quotation.project_title}</strong>.
        </p>
        <p style="color: #555;">
          This quotation is valid until
          <strong>{quotation.validity_date.strftime('%d %B %Y') if quotation.validity_date else '—'}</strong>.
        </p>
        <p style="color: #555;">
          To accept this quotation, please reply to this email confirming your acceptance,
          or contact us directly.
        </p>
        <p style="color: #555; margin-top: 24px;">
          Warm regards,<br/>
          <strong>{quotation.prepared_by_name or 'The Team'}</strong><br/>
          {quotation.prepared_by_title or 'Project Co-ordinator'}<br/>
          {company_name}
        </p>
      </div>
      <div style="background: #E3F2FD; padding: 12px; text-align: center; font-size: 11px; color: #666;">
        {_setting('company_phone') or ''} &nbsp;|&nbsp; {_setting('company_email') or ''}<br/>
        {_setting('company_address') or ''}
      </div>
    </div>
    """

    history = _get_history(
        recipient=to_email,
        subject=subject,
        email_type='quotation_sent',
        related_id=quotation.id,
        related_type='quotation',
        sent_by=sender_user_id,
    )

    if dev_mode:
        logger.info(
            '[DEV EMAIL MODE] Would send quotation %s to %s\nSubject: %s',
            quotation.quotation_number, to_email, subject
        )
        print(f'\n[DEV EMAIL] To: {to_email}')
        print(f'[DEV EMAIL] Subject: {subject}')
        print(f'[DEV EMAIL] PDF size: {len(pdf_bytes)} bytes')
        print('[DEV EMAIL] (Not sent — DEV_EMAIL_MODE=true)\n')

        history.status      = 'skipped'
        history.body_text   = body_html
        history.error_message = 'Dev mode: email not sent'
        db.session.add(history)
        db.session.commit()
        return {'success': True, 'mode': 'skipped', 'error': None,
                'note': 'DEV_EMAIL_MODE is enabled. Email logged but not sent.'}

    # Production send
    try:
        msg = Message(
            subject=subject,
            recipients=[to_email],
            html=body_html,
            sender=sender_email,
        )
        filename = f'Quotation_{quotation.quotation_number}.pdf'.replace('/', '-')
        msg.attach(filename, 'application/pdf', pdf_bytes)
        mail.send(msg)

        history.status    = 'sent'
        history.body_text = body_html
        db.session.add(history)
        db.session.commit()
        return {'success': True, 'mode': 'sent', 'error': None}

    except Exception as exc:
        err_msg = str(exc)
        logger.error('Failed to send quotation email: %s', err_msg)
        history.status        = 'failed'
        history.error_message = err_msg
        db.session.add(history)
        db.session.commit()
        raise RuntimeError(f'Email sending failed: {err_msg}') from exc


def _setting(key: str) -> str:
    """Read a company setting from the database."""
    try:
        from app.models.settings import CompanySetting
        s = CompanySetting.query.filter_by(key=key).first()
        return s.value if s else ''
    except Exception:
        return ''
