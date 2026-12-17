import json
import subprocess
import sys
import tempfile
from pathlib import Path
from flask import Blueprint, request, jsonify
from google import genai

code_bp = Blueprint('code', __name__)

@code_bp.route('/api/code', methods=['GET'])
def get_code():
    return jsonify({'code': open('default_problem.py').read()})

@code_bp.route('/api/run', methods=['POST'])
def run_code():
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get('code'), str):
        return jsonify(success=False, error='Python code is required.'), 400
    if data.get('function') and (not isinstance(data.get('cases'), list) or len(data['cases']) != 10):
        return jsonify(success=False, error='Expected ten practice cases.'), 400
    runner = Path(__file__).resolve().parents[1] / 'practice_runner.py'
    try:
        with tempfile.TemporaryDirectory() as directory:
            result = subprocess.run(
                [sys.executable, '-I', str(runner)], cwd=directory, env={},
                input=json.dumps(data), capture_output=True, text=True, timeout=5
            )
        return jsonify(json.loads(result.stdout))
    except subprocess.TimeoutExpired:
        return jsonify(success=False, error='Execution stopped after five seconds. Check for an infinite loop.')
    except (ValueError, OSError):
        return jsonify(success=False, error='Python stopped before returning results.')


@code_bp.route('/api/available-models', methods=['GET'])
def list_models():
    try:
        # Extract API key from query params or headers
        api_key = request.args.get('google_api_key') or request.headers.get('X-Google-API-Key')

        if not api_key:
            return jsonify({'success': False, 'error': 'No Google API key provided'}), 400

        client = genai.Client(api_key=api_key)
        models = client.models.list()
        model_names = [model.name for model in models]
        return jsonify({'success': True, 'models': model_names})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})
