from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt
from app.extensions import db
from app.models.faq import FAQRecord
from app.utils.responses import success, created, error, not_found
from app.middleware.auth_middleware import admin_required

faqs_bp = Blueprint('faqs', __name__)


@faqs_bp.get('')
def list_faqs():
    """Public endpoint — returns active FAQs ordered by display_order."""
    faqs = FAQRecord.query.filter_by(is_active=True)\
                          .order_by(FAQRecord.display_order, FAQRecord.id).all()
    return success([f.to_dict() for f in faqs])


@faqs_bp.post('')
@jwt_required()
@admin_required
def create_faq():
    data = request.get_json(silent=True) or {}
    q = (data.get('question') or '').strip()
    a = (data.get('answer') or '').strip()
    if not q or not a:
        return error('Question and answer are required.')

    faq = FAQRecord(
        question=q,
        answer=a,
        category=data.get('category'),
        display_order=int(data.get('display_order', 0)),
    )
    db.session.add(faq)
    db.session.commit()
    return created(faq.to_dict())


@faqs_bp.patch('/<int:faq_id>')
@jwt_required()
@admin_required
def update_faq(faq_id):
    faq  = FAQRecord.query.get_or_404(faq_id)
    data = request.get_json(silent=True) or {}
    if 'question'      in data: faq.question      = data['question']
    if 'answer'        in data: faq.answer         = data['answer']
    if 'category'      in data: faq.category       = data['category']
    if 'display_order' in data: faq.display_order  = int(data['display_order'])
    if 'is_active'     in data: faq.is_active      = bool(data['is_active'])
    db.session.commit()
    return success(faq.to_dict())


@faqs_bp.delete('/<int:faq_id>')
@jwt_required()
@admin_required
def delete_faq(faq_id):
    faq = FAQRecord.query.get_or_404(faq_id)
    faq.is_active = False
    db.session.commit()
    return success(message='FAQ deactivated')
