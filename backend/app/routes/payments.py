from datetime import date as _date
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.invoice import Invoice, Payment
from app.utils.responses import success, created, error
from app.middleware.auth_middleware import admin_required


def _parse_date(val):
    if val is None: return None
    if isinstance(val, _date): return val
    return _date.fromisoformat(str(val)[:10])


payments_bp = Blueprint('payments', __name__)


@payments_bp.post('')
@jwt_required()
@admin_required
def record_payment():
    data       = request.get_json(silent=True) or {}
    invoice_id = data.get('invoice_id')
    amount     = data.get('amount_paid')
    pay_date   = data.get('payment_date')
    if not invoice_id or not amount or not pay_date:
        return error('invoice_id, amount_paid and payment_date are required.')
    invoice = Invoice.query.get(invoice_id)
    if not invoice:
        return error('Invoice not found.', status_code=404)
    payment = Payment(
        invoice_id       = invoice_id,
        amount_paid      = amount,
        payment_date     = _parse_date(pay_date),
        payment_method   = data.get('payment_method'),
        reference_number = data.get('reference_number'),
        recorded_by      = int(get_jwt_identity()),
        notes            = data.get('notes'),
    )
    db.session.add(payment)
    # Recalculate payment status
    total_paid = invoice.amount_paid + float(amount)
    total_due  = float(invoice.total_amount)
    if total_paid >= total_due:
        invoice.payment_status = 'paid'
    elif total_paid > 0:
        invoice.payment_status = 'partially_paid'
    db.session.commit()
    return created(payment.to_dict())


@payments_bp.get('')
@jwt_required()
@admin_required
def list_payments():
    invoice_id = request.args.get('invoice_id')
    q = Payment.query
    if invoice_id:
        q = q.filter(Payment.invoice_id == int(invoice_id))
    return success([p.to_dict() for p in q.order_by(Payment.payment_date.desc()).all()])
