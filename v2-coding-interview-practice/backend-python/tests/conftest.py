"""
Test configuration and fixtures
"""
import pytest
from unittest.mock import Mock, MagicMock


@pytest.fixture(autouse=True)
def mock_services(monkeypatch):
    """Mock all services to isolate route testing"""

    # Mock logger/observability service
    mock_logger = Mock()
    mock_logger.get_metrics.return_value = [{'id': 1, 'model': 'test'}]
    mock_logger.get_summary_stats.return_value = {'total_calls': 100}
    mock_logger.get_call_by_id.return_value = {'id': 1, 'prompt': 'test'}

    # Mock prompts loader
    mock_prompts = Mock()
    mock_prompts.list_all.return_value = [{'name': 'test', 'edited': False}]
    mock_prompts.get_raw.return_value = 'test prompt content'
    mock_prompts.set.return_value = True  # Return success
    mock_prompts.reset.return_value = 'default content'
    mock_prompts.exists.return_value = True  # Make prompts exist

    monkeypatch.setattr('services.logger', mock_logger)
    monkeypatch.setattr('prompts.loader.prompts', mock_prompts)
    monkeypatch.setattr('google.genai.Client', Mock())


@pytest.fixture
def client():
    """Flask test client with mocked services"""
    from app import app
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client
