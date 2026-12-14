"""
PDF generation for quotations and invoices.
Uses ReportLab — no GTK dependency, works on Windows.

Quotation layout follows the Connecting Aspirants reference document:
  Spectarum_Autodesign_Quotation_3_Months_with_Service_Charge.docx
"""
import os
import io
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Table, TableStyle,
    Spacer, HRFlowable, Image, KeepTogether,
)
from reportlab.platypus.flowables import HRFlowable
from reportlab.pdfgen import canvas as pdf_canvas
from num2words import num2words

# ── Brand colours matching the reference doc ──────────────────────────────
CA_BLUE       = colors.HexColor('#1565C0')
CA_BLUE_LIGHT = colors.HexColor('#1976D2')
CA_HEADER_BG  = colors.HexColor('#1565C0')
CA_ROW_ALT    = colors.HexColor('#E3F2FD')
CA_BORDER     = colors.HexColor('#90CAF9')
CA_GOLD       = colors.HexColor('#FF8F00')
TEXT_DARK     = colors.HexColor('#1A1A1A')
TEXT_MED      = colors.HexColor('#424242')
TEXT_LIGHT    = colors.HexColor('#757575')
WHITE         = colors.white


def _get_setting(settings: dict, key: str, default: str = '') -> str:
    return settings.get(key) or default


def _logo_path() -> str | None:
    """Return path to the company logo if it exists."""
    base = os.path.dirname(os.path.dirname(os.path.dirname(
        os.path.abspath(__file__)
    )))
    candidates = [
        os.path.join(base, 'instance', 'logo.webp'),
        os.path.join(base, 'instance', 'logo.png'),
        os.path.join(base, 'instance', 'logo.jpg'),
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
    return None


def amount_in_words(amount: float) -> str:
    """Convert a float amount to words (e.g. 50080 -> 'Fifty Thousand And Eighty')."""
    try:
        paise = round((amount % 1) * 100)
        rupees = int(amount)
        words = num2words(rupees, lang='en_IN').title()
        if paise:
            words += f' And {num2words(paise, lang="en_IN").title()} Paise'
        return words + ' Rupees'
    except Exception:
        return f'Rupees {amount:,.2f}'


def generate_quotation_pdf(quotation, settings: dict) -> bytes:
    """
    Generate a professional quotation PDF matching the CA reference document.
    Returns raw PDF bytes.
    """
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=20 * mm,
        title=f'Quotation {quotation.quotation_number}',
        author=_get_setting(settings, 'company_name', 'Connecting Aspirants'),
    )

    styles   = getSampleStyleSheet()
    elements = []

    # ── Helper styles ───────────────────────────────────────────────────
    h1 = ParagraphStyle('h1', parent=styles['Normal'],
                        fontName='Helvetica-Bold', fontSize=18,
                        textColor=CA_BLUE, spaceAfter=2, leading=22)
    h2 = ParagraphStyle('h2', parent=styles['Normal'],
                        fontName='Helvetica-Bold', fontSize=11,
                        textColor=CA_BLUE, spaceAfter=2)
    sub = ParagraphStyle('sub', parent=styles['Normal'],
                         fontName='Helvetica', fontSize=9,
                         textColor=TEXT_MED, spaceAfter=1)
    normal_sm = ParagraphStyle('normal_sm', parent=styles['Normal'],
                               fontName='Helvetica', fontSize=9,
                               textColor=TEXT_DARK)
    bold_sm = ParagraphStyle('bold_sm', parent=styles['Normal'],
                              fontName='Helvetica-Bold', fontSize=9,
                              textColor=TEXT_DARK)
    right_sm = ParagraphStyle('right_sm', parent=styles['Normal'],
                               fontName='Helvetica', fontSize=9,
                               textColor=TEXT_DARK, alignment=TA_RIGHT)
    center_sm = ParagraphStyle('center_sm', parent=styles['Normal'],
                                fontName='Helvetica', fontSize=9,
                                textColor=TEXT_DARK, alignment=TA_CENTER)
    italic_sm = ParagraphStyle('italic_sm', parent=styles['Normal'],
                                fontName='Helvetica-Oblique', fontSize=8,
                                textColor=TEXT_LIGHT)

    company_name   = _get_setting(settings, 'company_name',    'Connecting Aspirants')
    company_sub    = _get_setting(settings, 'company_subtitle', 'IT Services & Consulting')
    company_addr   = _get_setting(settings, 'company_address',  '1/958 Rajiv Gandhi Street, Medavakkam, Chennai 600100')
    company_phone  = _get_setting(settings, 'company_phone',    '+91 8056171991')
    company_email  = _get_setting(settings, 'company_email',    'info@connectingaspirants.com')

    logo_path = _logo_path()

    # ── HEADER TABLE (logo left, company right, QUOTATION heading) ──────
    if logo_path:
        try:
            logo_img = Image(logo_path, width=55 * mm, height=28 * mm)
            logo_cell = logo_img
        except Exception:
            logo_cell = Paragraph(
                f'<b><font color="#1565C0" size="14">{company_name}</font></b>',
                styles['Normal'])
    else:
        logo_cell = Paragraph(
            f'<b><font color="#1565C0" size="14">{company_name}</font></b><br/>'
            f'<font color="#FF8F00" size="9">{company_sub}</font>',
            styles['Normal'])

    company_info_right = Paragraph(
        f'<font size="8" color="#424242">'
        f'{company_addr}<br/>'
        f'{company_phone}<br/>'
        f'{company_email}'
        f'</font>',
        styles['Normal'])

    quotation_heading = Paragraph(
        '<b><font color="#1565C0" size="22">QUOTATION</font></b>',
        ParagraphStyle('qh', alignment=TA_RIGHT, fontName='Helvetica-Bold'))

    header_data = [[logo_cell, company_info_right, quotation_heading]]
    header_table = Table(header_data, colWidths=[65 * mm, 70 * mm, 45 * mm])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(header_table)
    elements.append(HRFlowable(width='100%', thickness=2, color=CA_BLUE, spaceAfter=4))

    # ── QUOTATION META (number + date, 2-col) ───────────────────────────
    quot_num  = quotation.quotation_number
    quot_date = quotation.quotation_date.strftime('%d/%m/%Y') if quotation.quotation_date else ''

    meta_data = [[
        Paragraph(f'<b>QUOTATION #</b> {quot_num}', bold_sm),
        Paragraph(f'<b>Date:</b> {quot_date}', right_sm),
    ]]
    meta_tbl = Table(meta_data, colWidths=[90 * mm, 90 * mm])
    meta_tbl.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), CA_ROW_ALT),
        ('BOX',        (0, 0), (-1, -1), 0.5, CA_BORDER),
        ('TOPPADDING',    (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
        ('RIGHTPADDING',  (0, 0), (-1, -1), 8),
    ]))
    elements.append(meta_tbl)
    elements.append(Spacer(1, 4 * mm))

    # ── TO / PREPARED BY ────────────────────────────────────────────────
    client     = quotation.client
    client_name = client.company_name or client.full_name if client else '—'
    client_full = client.full_name if client else '—'
    client_email= client.email if client else ''
    client_phone= client.phone or '' if client else ''

    prep_name  = quotation.prepared_by_name  or _get_setting(settings, 'default_prepared_by', '')
    prep_title = quotation.prepared_by_title or _get_setting(settings, 'default_prepared_by_title', 'Project Co-ordinator')

    to_cell = Paragraph(
        f'<b>To:</b><br/>'
        f'<b>{client_name.upper()}</b><br/>'
        f'<font size="8" color="#424242">'
        f'{client_full}<br/>'
        f'{client_email}{"<br/>" + client_phone if client_phone else ""}'
        f'</font>',
        normal_sm)

    prep_cell = Paragraph(
        f'<b>Quotation Prepared By</b><br/>'
        f'<font size="8" color="#424242">Job Title</font><br/><br/>'
        f'<b>{prep_name.upper() if prep_name else "—"}</b><br/>'
        f'<font size="8" color="#424242">{prep_title.upper()}</font>',
        normal_sm)

    to_data = [[to_cell, prep_cell]]
    to_tbl  = Table(to_data, colWidths=[90 * mm, 90 * mm])
    to_tbl.setStyle(TableStyle([
        ('BOX',   (0, 0), (-1, -1), 0.5, CA_BORDER),
        ('GRID',  (0, 0), (-1, -1), 0.5, CA_BORDER),
        ('TOPPADDING',    (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
        ('RIGHTPADDING',  (0, 0), (-1, -1), 8),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    elements.append(to_tbl)
    elements.append(Spacer(1, 5 * mm))

    # ── PRODUCT / DURATION meta ──────────────────────────────────────────
    duration = quotation.package_duration or _get_setting(settings, 'default_package_duration', '1 Month')
    prod_meta = Paragraph(
        f'<b>Product:</b> {quotation.project_title}&nbsp;&nbsp;&nbsp;'
        f'<b>Quotation Date:</b> {quot_date}&nbsp;&nbsp;&nbsp;'
        f'<b>Package Duration:</b> {duration}',
        normal_sm)
    prod_meta_tbl = Table([[prod_meta]], colWidths=[180 * mm])
    prod_meta_tbl.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), CA_ROW_ALT),
        ('BOX',  (0, 0), (-1, -1), 0.5, CA_BORDER),
        ('TOPPADDING',    (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
    ]))
    elements.append(prod_meta_tbl)
    elements.append(Spacer(1, 4 * mm))

    # ── LINE ITEMS TABLE ─────────────────────────────────────────────────
    curr_sym = _get_setting(settings, 'currency_symbol', '\u20b9')
    tax_rate  = float(quotation.tax_rate or 0)
    tax_label = _get_setting(settings, 'default_tax_label', 'GST')

    # Header row
    items_data = [[
        Paragraph('<b>Description</b>', ParagraphStyle('th', fontName='Helvetica-Bold', fontSize=9,
                                                       textColor=WHITE, alignment=TA_LEFT)),
        Paragraph('<b>Amount (INR)</b>', ParagraphStyle('th2', fontName='Helvetica-Bold', fontSize=9,
                                                        textColor=WHITE, alignment=TA_RIGHT)),
    ]]

    subtotal_lines = 0.0
    taxable_lines  = 0.0

    for li in quotation.line_items:
        lt = li.line_total
        subtotal_lines += lt
        if li.is_taxable:
            taxable_lines += lt
        items_data.append([
            Paragraph(li.description, normal_sm),
            Paragraph(f'{curr_sym}{lt:,.0f}', right_sm),
        ])

    service_charge = float(quotation.service_charge or 0)
    if service_charge > 0:
        items_data.append([
            Paragraph('Service Charge', normal_sm),
            Paragraph(f'{curr_sym}{service_charge:,.0f}', right_sm),
        ])

    # Tax row (only if tax_rate > 0)
    tax_amount = quotation.tax_amount
    if tax_rate > 0 and tax_amount > 0:
        # Determine which services are taxable for label
        taxable_names = [li.description for li in quotation.line_items if li.is_taxable]
        tax_desc = f'{tax_label} @ {tax_rate:.0f}%'
        if taxable_names:
            tax_desc += f' \u2013 {", ".join(taxable_names)}'
        items_data.append([
            Paragraph(tax_desc, italic_sm),
            Paragraph(f'{curr_sym}{tax_amount:,.0f}', right_sm),
        ])

    total = quotation.total_amount
    items_data.append([
        Paragraph('<b>Total Amount Payable</b>', bold_sm),
        Paragraph(f'<b>{curr_sym}{total:,.0f}</b>', ParagraphStyle(
            'tot', fontName='Helvetica-Bold', fontSize=9,
            textColor=TEXT_DARK, alignment=TA_RIGHT)),
    ])

    n_rows = len(items_data)
    items_tbl = Table(items_data, colWidths=[140 * mm, 40 * mm])
    ts = [
        # Header
        ('BACKGROUND',    (0, 0), (-1, 0),  CA_HEADER_BG),
        ('TEXTCOLOR',     (0, 0), (-1, 0),  WHITE),
        ('GRID',          (0, 0), (-1, -1), 0.5, CA_BORDER),
        ('TOPPADDING',    (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
        ('RIGHTPADDING',  (0, 0), (-1, -1), 8),
        # Alternating rows (skip header row 0)
    ]
    for i in range(1, n_rows - 1):
        if i % 2 == 0:
            ts.append(('BACKGROUND', (0, i), (-1, i), CA_ROW_ALT))
    # Total row
    ts.append(('BACKGROUND', (0, n_rows - 1), (-1, n_rows - 1), colors.HexColor('#E8EAF6')))
    ts.append(('LINEABOVE',  (0, n_rows - 1), (-1, n_rows - 1), 1.5, CA_BLUE))

    items_tbl.setStyle(TableStyle(ts))
    elements.append(items_tbl)
    elements.append(Spacer(1, 3 * mm))

    # ── TOTAL IN WORDS ───────────────────────────────────────────────────
    words_para = Paragraph(
        f'<b>Total Amount Payable: {curr_sym}{total:,.0f}/-</b>',
        normal_sm)
    words_line  = Paragraph(
        f'<b>Amount in Words:</b> {amount_in_words(total)}',
        normal_sm)
    duration_line = Paragraph(
        f'<b>Package Duration:</b> {duration}',
        normal_sm)

    summary_tbl = Table(
        [[words_para], [words_line], [duration_line]],
        colWidths=[180 * mm])
    summary_tbl.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), CA_ROW_ALT),
        ('BOX',  (0, 0), (-1, -1), 0.5, CA_BORDER),
        ('TOPPADDING',    (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
    ]))
    elements.append(summary_tbl)
    elements.append(Spacer(1, 6 * mm))

    # ── BANK DETAILS ─────────────────────────────────────────────────────
    bank_rows = [
        [Paragraph('<b>Company\'s Bank Details</b>', ParagraphStyle(
            'bk_hdr', fontName='Helvetica-Bold', fontSize=10,
            textColor=WHITE)), ''],
        ['Account Name',   _get_setting(settings, 'bank_account_name',  'Connecting Aspirants')],
        ['Bank Name',      _get_setting(settings, 'bank_name',          'Kotak Mahindra Bank')],
        ['A/c No.',        _get_setting(settings, 'bank_account_number','—')],
        ['Branch & IFSC',  f"{_get_setting(settings,'bank_branch','')} {_get_setting(settings,'bank_ifsc','')}".strip()],
    ]

    bank_data = []
    for i, (k, v) in enumerate(bank_rows):
        if i == 0:
            bank_data.append([k, v])
        else:
            bank_data.append([
                Paragraph(str(k), bold_sm),
                Paragraph(str(v), normal_sm),
            ])

    bank_tbl = Table(bank_data, colWidths=[50 * mm, 130 * mm])
    bts = [
        ('BACKGROUND', (0, 0), (-1, 0),  CA_HEADER_BG),
        ('SPAN',       (0, 0), (-1, 0)),
        ('GRID',       (0, 0), (-1, -1), 0.5, CA_BORDER),
        ('TOPPADDING',    (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
        ('RIGHTPADDING',  (0, 0), (-1, -1), 8),
    ]
    for i in range(1, len(bank_data)):
        if i % 2 == 0:
            bts.append(('BACKGROUND', (0, i), (-1, i), CA_ROW_ALT))
    bank_tbl.setStyle(TableStyle(bts))
    elements.append(KeepTogether(bank_tbl))
    elements.append(Spacer(1, 6 * mm))

    # ── CLIENT APPROVAL ──────────────────────────────────────────────────
    approval_text = (
        f'<b>Client Approval:</b><br/>'
        f'I, _______________________, approve the services selected above.<br/><br/>'
        f'<b>Signature:</b> _______________________&nbsp;&nbsp;&nbsp;&nbsp;'
        f'<b>Date:</b> ______________________<br/><br/>'
        f'<font size="8" color="#424242">'
        f'The package covers the services listed above for the agreed duration. '
        f'Domain registration and premium website theme charges are separate and payable by the client. '
        f'Any additional requests outside the agreed scope may incur extra charges. '
        f'Kindly review the selected services and confirm your approval by signing above.'
        f'</font>'
    )
    approval_para = Paragraph(approval_text, normal_sm)
    approval_tbl  = Table([[approval_para]], colWidths=[180 * mm])
    approval_tbl.setStyle(TableStyle([
        ('BOX',  (0, 0), (-1, -1), 0.5, CA_BORDER),
        ('TOPPADDING',    (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
        ('RIGHTPADDING',  (0, 0), (-1, -1), 8),
    ]))
    elements.append(KeepTogether(approval_tbl))
    elements.append(Spacer(1, 4 * mm))

    # ── THANK YOU ────────────────────────────────────────────────────────
    ty = Paragraph(
        '<b><font color="#1565C0">Thank you for your business!</font></b>',
        ParagraphStyle('ty', alignment=TA_CENTER, fontName='Helvetica-Bold',
                       fontSize=11, spaceAfter=4))
    elements.append(ty)
    elements.append(HRFlowable(width='100%', thickness=1.5, color=CA_BLUE, spaceAfter=4))

    # ── TERMS & CONDITIONS ───────────────────────────────────────────────
    terms_raw = quotation.terms_and_conditions or _get_setting(settings, 'default_quotation_terms', '')
    if terms_raw:
        # Substitute placeholders
        terms_raw = terms_raw.replace('{tax_rate}', f'{tax_rate:.0f}')
        elements.append(Paragraph('<b>Terms &amp; Conditions:</b>', bold_sm))
        for line in terms_raw.split('\n'):
            line = line.strip()
            if line:
                bullet = '\u2022 ' if not line.startswith('\u2022') else ''
                elements.append(Paragraph(f'{bullet}{line}', italic_sm))
        elements.append(Spacer(1, 2 * mm))

    doc.build(elements)
    return buf.getvalue()


def save_quotation_pdf(quotation, settings: dict, pdf_folder: str) -> str:
    """Generate PDF, save to disk, return relative path."""
    os.makedirs(pdf_folder, exist_ok=True)
    filename = f'quotation_{quotation.quotation_number.replace("/", "-")}.pdf'
    filepath = os.path.join(pdf_folder, filename)
    pdf_bytes = generate_quotation_pdf(quotation, settings)
    with open(filepath, 'wb') as f:
        f.write(pdf_bytes)
    return filepath
