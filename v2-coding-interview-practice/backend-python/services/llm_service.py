"""
Synchronous LLM service
"""
import time
import json
import keyword
import logging
from typing import Optional, Callable, Dict, Any
from google import genai
from services import logger as observability_logger
from services.rag_service import rag_service
from services.config_service import config
from prompts.loader import prompts

logger = logging.getLogger(__name__)


def _strip_markdown_code_blocks(text: str) -> str:
    """
    Remove markdown code blocks from response text.

    Args:
        text: Response text that may contain markdown code blocks

    Returns:
        Cleaned text without markdown formatting
    """
    text = text.strip()
    if text.startswith('```python'):
        return text.split('```python')[1].split('```')[0].strip()
    elif text.startswith('```'):
        return text.split('```')[1].split('```')[0].strip()
    return text


def _execute_llm_task(
    prompt: str,
    operation_type: str,
    current_model: str,
    api_key: str,
    response_key: str = 'response',
    metadata: Optional[Dict[str, Any]] = None,
    post_processor: Optional[Callable[[str], str]] = None,
) -> Dict[str, Any]:
    """Call the configured model and record the request metrics."""
    metadata = {**(metadata or {}), 'model': current_model}
    if not api_key:
        return {
            'success': False,
            'error': 'No Google API key provided'
        }

    try:
        # Create client with provided API key
        client = genai.Client(api_key=api_key)
        logger.info(f"[LLM] Starting {operation_type} with model {current_model}")

        # Augment prompt with RAG context (if enabled)
        logger.info("[LLM] Checking RAG service...")
        rag_doc_count = 0
        rag_chunks = []
        if operation_type != 'practice_problem' and rag_service.is_enabled():
            logger.info("[LLM] RAG enabled, retrieving documents...")
            retrieved_docs = rag_service.retrieve(query=prompt, api_key=api_key)
            rag_doc_count = len(retrieved_docs)
            rag_chunks = retrieved_docs
            if retrieved_docs:
                print(f"[RAG] Found {len(retrieved_docs)} matching documents:")
                for i, doc in enumerate(retrieved_docs, 1):
                    similarity = doc.get('similarity_score', 0)
                    content_preview = doc.get('content', '')[:100]
                    print(f"[RAG]   {i}. Similarity: {similarity:.4f} | Preview: {content_preview}...")
                context = rag_service.format_context(retrieved_docs)
                prompt = f"{prompt}\n\n{context}"
            else:
                print("[RAG] No matching documents found in RAG system")
        else:
            print("[RAG] RAG is disabled, skipping document retrieval")

        # Make LLM call
        logger.info(f"[LLM] Making API call to {current_model}...")
        start_time = time.time()
        response = client.models.generate_content(
            model=current_model,
            contents=prompt,
            config={'response_mime_type': 'application/json'} if operation_type == 'practice_problem' else None,
        )
        latency_ms = (time.time() - start_time) * 1000
        logger.info(f"[LLM] API call complete in {latency_ms:.2f}ms")

        response_text = response.text

        usage = getattr(response, 'usage_metadata', None)
        tokens_sent = getattr(usage, 'prompt_token_count', None) or (len(prompt) + 3) // 4
        tokens_received = getattr(usage, 'candidates_token_count', None) or (len(response_text or '') + 3) // 4
        tokens_received += getattr(usage, 'thoughts_token_count', None) or 0

        # Post-process response if needed
        processed_response = response_text
        if post_processor:
            processed_response = post_processor(response_text)

        # Log metrics
        observability_logger.log_llm_call(
            operation_type=operation_type,
            prompt=prompt,
            response_text=response_text,
            tokens_sent=tokens_sent,
            tokens_received=tokens_received,
            latency_ms=latency_ms,
            metadata=metadata
        )

        return {
            'success': True,
            response_key: processed_response,
            'latency_ms': latency_ms,
            'rag_doc_count': rag_doc_count,
            'rag_chunks': rag_chunks,
            'tokens_sent': tokens_sent,
            'tokens_received': tokens_received
        }

    except Exception as e:
        # Log error
        observability_logger.log_llm_call(
            operation_type=operation_type,
            prompt=prompt,
            response_text='',
            tokens_sent=len(prompt.split()),
            tokens_received=0,
            latency_ms=0,
            error=str(e),
            metadata=metadata
        )

        error_text = str(e)
        if any(part in error_text.lower() for part in (
            'nodename nor servname', 'name or service not known',
            'temporary failure in name resolution', 'connection reset by peer',
            'failed to resolve',
        )):
            error_text = 'The backend could not reach Google AI. Check its internet and DNS connection, then try again.'

        return {
            'success': False,
            'error': error_text
        }


def process_leetcode(problem_number: str, api_key: str, custom_prompt: Optional[str] = None, problem_context: str = '') -> Dict[str, Any]:
    """
    Process LeetCode problem synchronously.

    Args:
        problem_number: The LeetCode problem number
        api_key: Google API key for authentication
        custom_prompt: Optional custom prompt to override default

    Returns:
        Dict with success status and response data
    """
    if not api_key:
        return {
            'success': False,
            'error': 'No Google API key provided'
        }

    logger.info(f"[TASK START] Processing LeetCode problem #{problem_number}")

    # Use custom prompt if provided, otherwise load from file
    if custom_prompt:
        prompt = custom_prompt
    else:
        prompt = prompts.get('leetcode_solve', problem_number=problem_number)

    if problem_context:
        prompt += f"\n\nPractice problem supplied by the learner:\n{problem_context}"

    logger.info(f"[TASK] Calling _execute_llm_task...")
    result = _execute_llm_task(
        prompt=prompt,
        operation_type='leetcode_solve',
        current_model=config.get_current_model(),
        api_key=api_key,
        response_key='response',
        metadata={'problem_number': problem_number},
        post_processor=_strip_markdown_code_blocks,
    )
    logger.info(f"[TASK COMPLETE] Result success: {result.get('success')}")
    return result


def process_test_cases(code: str, api_key: str) -> Dict[str, Any]:
    """
    Generate test cases for code synchronously.

    Args:
        code: The code to generate test cases for
        api_key: Google API key for authentication

    Returns:
        Dict with success status and test cases
    """
    if not api_key:
        return {
            'success': False,
            'error': 'No Google API key provided'
        }

    prompt = prompts.get('test_case_generation', code=code)

    return _execute_llm_task(
        prompt=prompt,
        operation_type='test_case_generation',
        current_model=config.get_current_model(),
        api_key=api_key,
        response_key='test_cases',
        post_processor=_strip_markdown_code_blocks,
    )


def process_coaching(code: str, question: str, history: list, api_key: str,
                     problem: str = '') -> Dict[str, Any]:
    """Generate one tutor turn grounded in the selected problem and learner's draft."""

    model = config.get_current_model()
    recent = [{k: turn[k] for k in ('role', 'content')} for turn in history[-12:]]
    prompt = (
        f"{prompts.get_raw('solution_coaching')['content'].strip()}\n\n"
        f"Problem:\n{problem or 'See the supplied code.'}\n\n"
        f"Current editor:\n{code or '(empty)'}\n\n"
        f"Recent conversation (JSON):\n{json.dumps(recent)}\n\n"
        f"Learner: {question}\n\n"
        "Respect the learner's intent in this latest message, even if an earlier turn invited practice. "
        "If they say they are finished or want to stop, acknowledge that briefly and end the reply. "
        "If they also ask for final feedback or a recap, give only what they asked for. "
        "In either closing case, omit follow-up questions, exercises and invitations to continue. "
        "Finishing one step and asking what comes next is a request to continue."
    )
    result = _execute_llm_task(
        prompt=prompt, operation_type='solution_coaching', current_model=model,
        api_key=api_key, response_key='answer',
    )
    if result.get('success'):
        result['model'] = model
        result['history_messages'] = len(recent)
    return result


def process_code_modification(prompt_text: str, code: str, api_key: str) -> Dict[str, Any]:
    """
    Modify code based on user prompt synchronously.

    Args:
        prompt_text: The modification instructions
        code: The code to modify
        api_key: Google API key for authentication

    Returns:
        Dict with success status and modified code
    """
    if not api_key:
        return {
            'success': False,
            'error': 'No Google API key provided'
        }

    full_prompt = prompts.get('code_modification', code=code, prompt=prompt_text)

    return _execute_llm_task(
        prompt=full_prompt,
        operation_type='code_modification',
        current_model=config.get_current_model(),
        api_key=api_key,
        response_key='code',
        post_processor=_strip_markdown_code_blocks,
    )

def parse_problem(text, number):
    message = "Gemini could not provide a complete problem with ten valid cases. Try a fresh request."
    try:
        item = json.loads(text or '')
        fields = ('title', 'statement', 'name')
        if not isinstance(item, dict) or any(not isinstance(item.get(k), str) or not item[k].strip() for k in fields):
            raise ValueError
        if str(item['number']) != str(number):
            raise ValueError
        params = item['parameters']
        if not isinstance(params, list) or not params or len(set(params)) != len(params):
            raise ValueError
        for name in [item['name'], *params]:
            if not isinstance(name, str) or not name.isidentifier() or keyword.iskeyword(name) or name.startswith('__'):
                raise ValueError
        cases = item['cases']
        if not isinstance(cases, list) or len(cases) != 10:
            raise ValueError
        seen = set()
        for case in cases:
            if not isinstance(case['args'], list) or len(case['args']) != len(params) or 'expected' not in case:
                raise ValueError
            if not isinstance(case['why'], str) or not case['why'].strip():
                raise ValueError
            seen.add(json.dumps(case['args'], sort_keys=True, allow_nan=False))
            json.dumps(case['expected'], allow_nan=False)
        if len(seen) != 10:
            raise ValueError
        return {**{key: item[key] for key in fields}, 'number': str(number),
                'signature': f"{item['name']}({', '.join(params)})", 'cases': cases,
                'unordered': item.get('unordered') is True}
    except (TypeError, KeyError, ValueError) as exc:
        raise ValueError(message) from exc


def generate_problem(number, key):
    model = config.get_current_model()
    prompt = (
        f"Create a practice version of LeetCode #{number}. Return an empty JSON object if unknown. "
        "Write an original concise statement with constraints. Do not reveal the solution. "
        "Use a standalone Python function with JSON-friendly positional arguments and a return value. "
        "Represent linked lists by arrays and trees by level-order arrays with nulls. Describe any adaptations. "
        "Return JSON fields number, title, statement, name (Python function name), parameters (list of bare "
        "Python parameter names), unordered (boolean for order-insensitive top-level lists), cases. "
        "Provide exactly ten distinct, small, valid inputs with verified, unambiguous expected results. "
        "Each case has args (array of positional arguments), expected (JSON return value), "
        "why (a short sentence explaining which boundary or behavior this case tests). "
        "Use only deterministic examples. Include typical cases, boundaries and common mistakes."
    )
    result = _execute_llm_task(
        prompt, 'practice_problem', model, key, response_key='problem',
        metadata={'problem_number': number}, post_processor=lambda text: parse_problem(text, number)
    )
    if not result['success']:
        raise ValueError(result['error'])
    return {**result, 'model': model}
