from flask import jsonify


def success(data=None, message='Success', status_code=200):
    return jsonify({'success': True, 'data': data, 'message': message}), status_code


def created(data=None, message='Created successfully'):
    return success(data, message, 201)


def error(message='An error occurred', errors=None, status_code=400):
    return jsonify({
        'success': False,
        'data':    None,
        'message': message,
        'errors':  errors or {},
    }), status_code


def not_found(message='Resource not found'):
    return error(message, status_code=404)


def forbidden(message='Access denied'):
    return error(message, status_code=403)


def unauthorized(message='Authentication required'):
    return error(message, status_code=401)


def conflict(message='Resource already exists'):
    return error(message, status_code=409)


def unprocessable(message='Business rule violation', errors=None):
    return error(message, errors, status_code=422)


def paginated(items, total, page, per_page, message='Success'):
    import math
    return jsonify({
        'success': True,
        'data': {
            'items':    items,
            'total':    total,
            'page':     page,
            'per_page': per_page,
            'pages':    math.ceil(total / per_page) if per_page else 1,
        },
        'message': message,
    }), 200
