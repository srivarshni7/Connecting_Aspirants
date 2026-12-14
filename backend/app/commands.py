"""
Flask CLI commands.
Run with: flask seed
"""
import click
from flask.cli import with_appcontext
from app.extensions import db


DEPARTMENTS = [
    {'name': 'Business Development / Direct Marketing', 'slug': 'direct_marketing',
     'description': 'Outreach, lead generation, customer acquisition'},
    {'name': 'Web Development',                         'slug': 'web_development',
     'description': 'Website design, development and maintenance'},
    {'name': 'SEO',                                     'slug': 'seo',
     'description': 'Search engine optimization and content strategy'},
    {'name': 'Graphic Design',                          'slug': 'graphic_design',
     'description': 'Visual design, posters, logos'},
    {'name': 'Digital Marketing',                       'slug': 'digital_marketing',
     'description': 'Google Ads, Meta Ads, campaign management'},
    {'name': 'Operations / Administration',             'slug': 'operations',
     'description': 'Admin tasks, meetings, coordination'},
]

PRODUCTION_ACTIVITIES = {
    'direct_marketing': [
        'Business Visited', 'Decision Makers Contacted', 'Presentation Completed',
        'Qualified Leads', 'Follow-up Appointments',
    ],
    'web_development': [
        'Client Requirements and Competitor Research',
        'WordPress Installation, Theme and Plugins',
        'Homepage Design and Development',
        'Header and Footer Navigation',
        'Inner Page Design and Development',
        'Mobile Responsive Form and SEO',
        'Testing, Bug Fixing and Reporting',
    ],
    'seo': [
        'Keyword Research', 'Competitor Analysis', 'On-page SEO',
        'Content Optimization', 'Backlink Research and Outreach', 'Technical SEO',
    ],
    'graphic_design': [
        'Simple Social Media Poster', 'Premium Poster', 'Standard Poster',
        'Customisation Poster', 'Logo Design',
    ],
    'digital_marketing': [
        'Performance Checking — Google Ads + Meta Ads',
        'Audience, Keyword and Competitor Research',
        'Meta and Google Campaign Setup',
        'Ad Groups, Targeting and Budget Setup',
        'Ad Copywriting and Creative Preparation',
        'Campaign Optimisation and Testing',
    ],
    'operations': [
        'Admin Task', 'Team Meeting', 'Client Call',
    ],
}

COMPANY_SETTINGS = [
    ('company_name',     'Connecting Aspirants',              'Company display name'),
    ('company_subtitle', 'IT Services & Consulting',          'Company subtitle shown on quotations'),
    ('company_email',    'info@connectingaspirants.com',      'Primary contact email'),
    ('company_phone',    '+91 8056171991',                    'Contact phone'),
    ('company_address',  '1/958 Rajiv Gandhi Street, Medavakkam, Chennai 600100', 'Company address'),
    ('company_website',  'https://connectingaspirants.com',   'Website URL'),
    # Financial
    ('default_tax_rate', '18',                                'Default GST/tax rate percentage'),
    ('default_tax_label','GST',                               'Tax label shown on quotations (e.g. GST, VAT)'),
    ('currency_code',    'INR',                               'Currency code'),
    ('currency_symbol',  '\u20b9',                            'Currency symbol'),
    # Numbering
    ('invoice_prefix',   'CA-INV',                            'Invoice number prefix'),
    ('quotation_prefix', 'CA-QUO',                            'Quotation number prefix'),
    # Bank details (configurable, not hardcoded)
    ('bank_account_name',  'Connecting Aspirants',            'Bank account name'),
    ('bank_name',          'Kotak Mahindra Bank',             'Bank name'),
    ('bank_account_number','2053557579',                      'Bank account number'),
    ('bank_branch',        'Chennai-Neelangarai',             'Branch name'),
    ('bank_ifsc',          'KKBK0008545',                     'IFSC code'),
    # Quotation defaults
    ('default_package_duration', '1 Month',                   'Default package duration for quotations'),
    ('default_prepared_by',      '',                          'Default "Prepared By" name on quotations'),
    ('default_prepared_by_title','Project Co-ordinator',      'Default job title on quotations'),
    # Service charge note (flagged as conflicting in reference doc)
    ('service_charge_note', 'Service charge as agreed and confirmed by client. '
                            'NOTE: The reference document contains a discrepancy — '
                            'the table shows Rs.6,000 while the terms mention Rs.1,000. '
                            'Please confirm the correct service charge before sending quotations.',
                            'Service charge clarification note for Admin'),
    # Default quotation terms (matches reference document)
    ('default_quotation_terms',
     'GST @ {tax_rate}% is calculated on taxable service charges as shown above.\n'
     'Domain registration and premium website theme charges are not included and must be paid separately.\n'
     'The package is valid for the duration agreed from the commencement date.\n'
     'Work begins after confirmation and payment.\n'
     'Any additional pages, paid plugins, third-party subscriptions, advertising spend, '
     'or services outside the agreed scope may incur extra charges.\n'
     'Please confirm to proceed.',
     'Default terms and conditions for quotations'),
]

INITIAL_FAQS = [
    ('What services does Connecting Aspirants provide?',
     'We provide Direct Marketing, Web Design & Development, SEO, Graphic Design, Meta Ads / Google Ads, and Operational Tasks. Each service is tailored to your specific business needs.', 1),
    ('How can I request a quotation?',
     'Click the "Generate Your Quote" button on our website. Fill in your project details and submit the form. Our team will review your requirements and prepare a detailed quotation.', 2),
    ('How long does it take to receive a quotation?',
     'We review all submitted requests as quickly as possible. After reviewing your requirements, we prepare a detailed quotation and send it to your registered email address.', 3),
    ('Can I request customized website development?',
     'Absolutely. All websites we build are fully customized to your business — not generated from AI templates. We work with you to understand your brand, goals and audience before writing a single line of code.', 4),
    ('Do you provide digital marketing services?',
     'Yes. We run campaigns on Meta (Facebook and Instagram) and Google Ads, handling everything from campaign creation and audience targeting to optimization and performance reporting.', 5),
    ('How does project tracking work?',
     'Once your quotation is accepted, you will receive access to your Client Portal. From there you can monitor your project checklist, track task completion, view progress updates and download your invoice.', 6),
    ('How can I contact the company?',
     'You can reach us via the contact details in the footer of this page, or submit a project request through our quote form. We respond to all enquiries promptly.', 7),
]


def register_commands(app):
    @app.cli.command('seed')
    @with_appcontext
    def seed_command():
        """Seed the database with initial data."""
        from app.models.department import Department
        from app.models.production import ProductionActivityCategory, ProductionCalculationConfig
        from app.models.settings import CompanySetting
        from app.models.faq import FAQRecord
        from app.models.user import User

        click.echo('Creating tables...')
        db.create_all()

        # Departments
        click.echo('Seeding departments...')
        for d in DEPARTMENTS:
            if not Department.query.filter_by(slug=d['slug']).first():
                dept = Department(**d)
                db.session.add(dept)
        db.session.commit()

        # Production activities
        click.echo('Seeding production activity categories...')
        for dept_slug, activities in PRODUCTION_ACTIVITIES.items():
            for i, activity_name in enumerate(activities):
                if not ProductionActivityCategory.query.filter_by(
                    department_slug=dept_slug, activity_name=activity_name
                ).first():
                    cat = ProductionActivityCategory(
                        department_slug=dept_slug,
                        activity_name=activity_name,
                        display_order=i,
                    )
                    db.session.add(cat)
        db.session.commit()

        # Create calculation configs for each category (unconfigured)
        click.echo('Creating production calculation config records...')
        from app.models.production import ProductionActivityCategory as PAC
        for cat in PAC.query.all():
            if not ProductionCalculationConfig.query.filter_by(category_id=cat.id).first():
                db.session.add(ProductionCalculationConfig(
                    category_id=cat.id, is_configured=False
                ))
        db.session.commit()

        # Company settings
        click.echo('Seeding company settings...')
        for key, value, desc in COMPANY_SETTINGS:
            if not CompanySetting.query.filter_by(key=key).first():
                db.session.add(CompanySetting(key=key, value=value, description=desc))
        db.session.commit()

        # FAQs
        click.echo('Seeding FAQs...')
        for question, answer, order in INITIAL_FAQS:
            if not FAQRecord.query.filter_by(question=question).first():
                db.session.add(FAQRecord(question=question, answer=answer, display_order=order))
        db.session.commit()

        # Admin user
        click.echo('Creating admin user...')
        import os
        admin_email    = os.getenv('ADMIN_EMAIL', 'admin@connectingaspirants.com')
        admin_password = os.getenv('ADMIN_PASSWORD', 'changeme123')
        if not User.query.filter_by(email=admin_email).first():
            admin = User(email=admin_email, role='admin')
            admin.set_password(admin_password)
            db.session.add(admin)
            db.session.commit()
            click.echo(f'Admin created: {admin_email}')
        else:
            click.echo(f'Admin already exists: {admin_email}')

        click.echo('\nSeed complete!')
        click.echo(f'Admin login: {admin_email} / {admin_password}')
        click.echo('IMPORTANT: Change the admin password immediately after first login.')
