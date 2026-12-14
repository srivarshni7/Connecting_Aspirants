import os
from flask import Flask
from app.config import get_config
from app.extensions import db, migrate, jwt, cors, mail


def create_app(config_class=None):
    app = Flask(__name__, instance_relative_config=True)

    # Load config
    if config_class is None:
        config_class = get_config()
    app.config.from_object(config_class)

    # ── Vercel writable-path override ────────────────────────────────
    # Vercel's deployment filesystem (/var/task) is read-only.
    # The only writable location at runtime is /tmp.
    # The VERCEL environment variable is set automatically on all
    # Vercel runtimes; it is never set in local Windows development.
    # We redirect instance_path and all file-storage paths to /tmp so
    # the app starts cleanly without touching the read-only filesystem.
    # NOTE: /tmp on Vercel is ephemeral (not shared between invocations)
    # and is NOT a production database solution — use a hosted DB for that.
    if os.getenv('VERCEL'):
        # Point instance folder to /tmp/instance
        app.instance_path = '/tmp/instance'
        # Redirect SQLite database into the writable tmp area.
        # Only override when DATABASE_URL is not explicitly set to an
        # external database (Postgres, etc.) in the Vercel env variables.
        db_url = app.config.get('SQLALCHEMY_DATABASE_URI', '')
        if db_url.startswith('sqlite:///') and not os.getenv('DATABASE_URL'):
            app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:////tmp/instance/app.db'
        # Redirect upload/pdf folders into /tmp as well
        app.config['UPLOAD_FOLDER'] = '/tmp/instance/uploads'
        app.config['PDF_FOLDER']    = '/tmp/instance/pdfs'
    # ─────────────────────────────────────────────────────────────────

    # Ensure instance folder exists (now always a writable path)
    os.makedirs(app.instance_path, exist_ok=True)
    os.makedirs(app.config.get('UPLOAD_FOLDER', 'instance/uploads'), exist_ok=True)
    os.makedirs(app.config.get('PDF_FOLDER', 'instance/pdfs'), exist_ok=True)

    # Init extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    mail.init_app(app)
    cors.init_app(app, resources={
        r'/api/*': {
            'origins': [app.config.get('FRONTEND_URL', 'http://localhost:5173'), 'http://localhost:3000'],
            'supports_credentials': True,
        }
    })

    # ── SQLite foreign-key enforcement ───────────────────────────────
    # PRAGMA foreign_keys is a per-connection setting in SQLite and
    # defaults to OFF. We register a SQLAlchemy "connect" event so the
    # PRAGMA is executed on every new raw DBAPI connection.
    # The dialect check ensures this never runs against PostgreSQL.
    from sqlalchemy import event
    from sqlalchemy.engine import Engine

    @event.listens_for(Engine, "connect")
    def _set_sqlite_pragma(dbapi_conn, connection_record):
        if db.engine.dialect.name == "sqlite":
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()
    # ─────────────────────────────────────────────────────────────────

    # Register blueprints
    from app.routes import register_blueprints
    register_blueprints(app)

    # Health check
    @app.get('/api/health')
    def health():
        return {'status': 'ok', 'env': os.getenv('FLASK_ENV', 'development')}, 200

    # Register CLI commands
    from app.commands import register_commands
    register_commands(app)

    # JWT error handlers
    @jwt.invalid_token_loader
    def invalid_token_callback(reason):
        return {'success': False, 'message': f'Invalid token: {reason}'}, 401

    @jwt.unauthorized_loader
    def missing_token_callback(reason):
        return {'success': False, 'message': 'Authentication required'}, 401

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return {'success': False, 'message': 'Token has expired'}, 401

    # Generic error handlers
    @app.errorhandler(404)
    def not_found(e):
        return {'success': False, 'message': 'Resource not found'}, 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return {'success': False, 'message': 'Method not allowed'}, 405

    @app.errorhandler(500)
    def internal_error(e):
        db.session.rollback()
        return {'success': False, 'message': 'Internal server error'}, 500

    return app
