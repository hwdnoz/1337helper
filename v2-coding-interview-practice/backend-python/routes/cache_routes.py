from flask import Blueprint, jsonify, request
from services import cache
from services.llm_service import generate_problem

cache_bp = Blueprint('cache', __name__)


@cache_bp.get('/api/cache/entries')
def entries():
    return jsonify(success=True, entries=cache.entries())


@cache_bp.post('/api/problems/<int:number>')
def load_problem(number):
    data = request.get_json(silent=True) or {}
    if not 1 <= number <= 999999999 or not isinstance(data, dict) or not isinstance(data.get('fresh', False), bool):
        return jsonify(success=False, error='Invalid problem request.'), 400
    key = data.get('google_api_key') or request.headers.get('X-Google-API-Key')
    fresh = data.get('fresh', False)

    def generate():
        # The curriculum ships with its own cases. Only an explicit refresh should replace them.
        if not key or (data.get('bundled') and not fresh):
            return None
        return generate_problem(number, key)

    try:
        problem, reused = cache.load(number, fresh, generate)
    except ValueError as error:
        return jsonify(success=False, error=str(error)), 502
    return jsonify(success=True, problem=problem, reused=reused)
