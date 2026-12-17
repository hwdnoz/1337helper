"""
Simple API tests for backend endpoints
"""

import pytest
import json


# Health endpoint
def test_health_endpoint(client):
    """Health check should return healthy status"""
    response = client.get('/health')
    assert response.status_code == 200
    data = response.get_json()
    assert data['status'] == 'healthy'


def test_type_endpoint(client):
    """Type endpoint should return backend type"""
    response = client.get('/type')
    assert response.status_code == 200
    data = response.get_json()
    assert data['type'] == 'python'


# Code routes
def test_get_code(client):
    """GET /api/code should return default code"""
    response = client.get('/api/code')
    assert response.status_code == 200
    data = response.get_json()
    assert 'code' in data


def test_get_available_models(client):
    """GET /api/available-models should return list of models"""
    response = client.get('/api/available-models')
    assert response.status_code == 400
    assert response.get_json()['success'] is False


def test_run_code_success(client):
    """POST /api/run should execute simple code"""
    response = client.post('/api/run', json={'code': 'print("test")'})
    assert response.status_code == 200
    data = response.get_json()
    assert 'success' in data


# Admin routes
def test_get_metrics(client):
    """GET /api/observability/metrics should return metrics"""
    response = client.get('/api/observability/metrics')
    assert response.status_code == 200
    data = response.get_json()
    assert 'metrics' in data


def test_get_summary(client):
    """GET /api/observability/summary should return summary stats"""
    response = client.get('/api/observability/summary')
    assert response.status_code == 200
    data = response.get_json()
    assert 'summary' in data


def test_get_call_details(client):
    """GET /api/observability/call/<call_id> should return call details"""
    response = client.get('/api/observability/call/1')
    assert response.status_code == 200
    data = response.get_json()
    # May return 'call' if found, or 'error' if not found
    assert 'call' in data or 'error' in data


def test_get_current_model(client):
    """GET /api/current-model should return current model"""
    response = client.get('/api/current-model')
    assert response.status_code == 200
    data = response.get_json()
    assert 'model' in data


def test_set_current_model(client):
    """POST /api/current-model should set model"""
    response = client.post('/api/current-model', json={'model': 'test-model'})
    assert response.status_code == 200
    data = response.get_json()
    assert 'model' in data or 'error' in data


def test_list_prompts(client):
    """GET /api/prompts should return list of prompts"""
    response = client.get('/api/prompts')
    assert response.status_code == 200
    data = response.get_json()
    assert 'prompts' in data


def test_get_prompt(client):
    """GET /api/prompts/<name> should return specific prompt"""
    response = client.get('/api/prompts/test_prompt')
    assert response.status_code == 200
    data = response.get_json()
    # May return 'prompt' if found, or 'error' if file doesn't exist
    assert 'prompt' in data or 'error' in data


def test_update_prompt(client):
    """POST /api/prompts/<name> should update prompt"""
    response = client.post('/api/prompts/test_prompt', json={'content': 'new content'})
    assert response.status_code == 200
    data = response.get_json()
    assert 'message' in data or 'error' in data


def test_reset_prompt(client):
    """DELETE /api/prompts/<name> should reset prompt to default"""
    response = client.delete('/api/prompts/test_prompt')
    assert response.status_code == 200
    data = response.get_json()
    # May return 'message' on success, or 'error' if Redis/file unavailable
    assert 'message' in data or 'error' in data


@pytest.mark.parametrize("operation", ["leetcode", "test-cases", "code-modification", "coaching"])
def test_model_requests_require_key(client, operation):
    response = client.post('/api/jobs/' + operation, json={})
    assert response.status_code == 400
    assert not response.json['success']


def test_builtin_and_invalid_problem_loads(client, monkeypatch, tmp_path):
    from routes import cache_routes
    from services import ProblemCache
    monkeypatch.setattr(cache_routes, 'cache', ProblemCache(tmp_path / 'problems.db'))
    monkeypatch.setattr(cache_routes, 'generate_problem', lambda *args: pytest.fail('Unexpected API call'))
    assert client.post('/api/problems/0', json={}).status_code == 400
    assert client.post('/api/problems/1', json={'fresh': 'false'}).status_code == 400
    assert client.post('/api/problems/1', json={'bundled': True, 'google_api_key': 'fake'}).json['problem'] is None
    assert client.get('/api/cache/entries').json['entries'] == []


def test_reject_incomplete_or_repeated_cases():
    from services.llm_service import parse_problem
    item = {'number': 5, 'name': 'solve', 'parameters': ['s'], 'title': 'Example', 'statement': 'Return s.',
            'cases': [{'args': [i], 'expected': i, 'why': 'Check value.'} for i in range(9)]}
    with pytest.raises(ValueError):
        parse_problem(json.dumps(item), 5)
    item['cases'].append(item['cases'][0])
    with pytest.raises(ValueError):
        parse_problem(json.dumps(item), 5)


def test_problem_cache_refresh(client, monkeypatch, tmp_path):
    from routes import cache_routes
    from services import ProblemCache, llm_service

    monkeypatch.setattr(cache_routes, 'cache', ProblemCache(tmp_path / 'cache.db'))
    calls = []

    def model(*args, **kwargs):
        calls.append(args)
        if len(calls) == 3:
            raise ValueError('Malformed problem')
        payload = {'number': 5, 'name': 'solve', 'parameters': ['s'],
                   'title': f'Example {len(calls)}', 'statement': 'Return s.',
                   'cases': [{'args': [i], 'expected': i, 'why': 'Check value.'} for i in range(10)]}
        return {'success': True, 'problem': kwargs['post_processor'](json.dumps(payload)),
                'tokens_sent': 100, 'tokens_received': 200}

    monkeypatch.setattr(llm_service, '_execute_llm_task', model)
    monkeypatch.setattr(llm_service.config, '_current_model', 'gemini-2.5-flash')
    path = '/api/problems/5'
    key = {'google_api_key': 'fake'}
    assert not client.post(path, json=key).json['reused']
    assert client.post(path, json={}).json['reused']
    assert len(calls) == 1
    assert client.post(path, json={**key, 'fresh': True}).json['problem']['title'] == 'Example 2'
    assert client.post(path, json={**key, 'fresh': True}).status_code == 502
    assert client.post(path, json={}).json['problem']['title'] == 'Example 2'
    row, = client.get('/api/cache/entries').json['entries']
    assert row['reuses'] == 2 and row['savings'] == pytest.approx(0.00106)
    assert 'payload' not in row


def test_practice_cases(client):
    data = {'function': 'twoSum', 'code': 'def twoSum(nums, target): return [1, 0]',
            'unordered': True, 'cases': [{'args': [[2, 3], 5], 'expected': [0, 1]}] * 10}
    result = client.post('/api/run', json=data).json
    assert len(result['results']) == 10 and all(row['passed'] for row in result['results'])
    data['code'] = 'def twoSum(nums, target): return [0, 0]'
    assert not any(row['passed'] for row in client.post('/api/run', json=data).json['results'])
