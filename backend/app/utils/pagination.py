from flask import request


def get_pagination_args(default_per_page=20, max_per_page=100):
    try:
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', default_per_page))
    except (TypeError, ValueError):
        page, per_page = 1, default_per_page

    page     = max(1, page)
    per_page = min(max(1, per_page), max_per_page)
    return page, per_page


def paginate_query(query, page, per_page):
    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()
    return items, total
