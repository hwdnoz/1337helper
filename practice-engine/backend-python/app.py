"""Serve the React app and its review API from the same local origin."""
import json
import os
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from google import genai

from catalog import BY_CASE, LESSONS, MATH_BY_ID, math_questions
from review import review, validate

DIST = Path(__file__).resolve().parents[1] / 'frontend' / 'dist'
app = Flask(__name__, static_folder=str(DIST / 'assets'), static_url_path='/assets')
app.config['MAX_CONTENT_LENGTH'] = 48 * 1024
MODEL = os.getenv('PRACTICE_MODEL', 'gemini-2.5-flash')


@app.get('/')
def index():
    return send_from_directory(DIST, 'index.html')


@app.get('/api/patterns')
def patterns():
    return jsonify(tracks=LESSONS, model=MODEL, default=os.getenv('PRACTICE_TRACK', 'system-design'))


@app.post('/api/scenarios/<slug>/review')
def check(slug):
    data = request.get_json(silent=True)
    if slug in MATH_BY_ID:
        try:
            return jsonify(math_questions.review(MATH_BY_ID[slug], data))
        except ValueError:
            return jsonify(error='Enter a decimal or a simple fraction and choose an explanation.'), 400
    if slug not in BY_CASE:
        return jsonify(error='Unknown scenario.'), 404
    pattern, case, rules, track = BY_CASE[slug]
    if not validate(pattern, data):
        return jsonify(error='Choose a size and both policies before reviewing.'), 400
    return jsonify(review(pattern, case, data, rules))


@app.post('/api/scenarios/<slug>/coach')
def coach(slug):
    if slug not in BY_CASE and slug not in MATH_BY_ID:
        return jsonify(error='Unknown scenario.'), 404
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error='Send a question and a design.'), 400
    key = request.headers.get('X-Google-API-Key', '').strip()
    question, notes, history = (data.get('question'), data.get('notes', ''), data.get('history', []))
    if not key or not isinstance(question, str) or not 1 <= len(question.strip()) <= 1500:
        return jsonify(error='Enter your Gemini key and a question up to 1,500 characters.'), 400
    if not isinstance(notes, str) or len(notes) > 4000 or not isinstance(history, list) or len(history) > 6:
        return jsonify(error='Shorten your design notes or start a new conversation.'), 400
    if any(not isinstance(t, dict) or t.get('role') not in ('learner', 'coach')
           or not isinstance(t.get('text'), str) or len(t['text']) > 3000 for t in history):
        return jsonify(error='Invalid chat history.'), 400
    design = data.get('design')
    context = dict(notes=notes, conversation=history, question=question)
    if slug in MATH_BY_ID:
        track = 'machine learning math'
        item = MATH_BY_ID[slug]
        if not isinstance(design, dict) or not isinstance(design.get('value'), str) or len(design['value']) > 64:
            return jsonify(error='Invalid math attempt.'), 400
        pick = design.get('pick')
        if pick is not None and (type(pick) is not int or not 0 <= pick < len(item['options'])):
            return jsonify(error='Invalid explanation.'), 400
        context.update(exercise=item, attempt=design)
    else:
        pattern, case, rules, track = BY_CASE[slug]
        if not validate(pattern, design):
            return jsonify(error='Invalid design.'), 400
        context.update(scenario=case['name'], brief=case['brief'], evidence=case.get('evidence'),
                       load=rules.workload(pattern['id'], case),
                       sizing={pattern['sizing']['label']: design['size']}, surge=design['surge'],
                       current_review=review(pattern, case, design, rules))
    try:
        with genai.Client(api_key=key, http_options={'timeout': 30000}) as client:
            response = client.models.generate_content(
                model=MODEL, contents=json.dumps(context),
                config={'system_instruction': (
                    f'Coach a {track} interview candidate. Answer the latest question in plain text '
                    'under 130 words. Use the supplied arithmetic and distinguish model assumptions from facts. '
                    'Suggest one concrete tradeoff or a small hint, respecting the request. Consider alternate '
                    'designs beyond the exercise choices. If finished, acknowledge briefly and stop. '
                    'Do not use Markdown or claim to have tested a live service.')})
            answer = (response.text or '').strip()
        if not answer:
            raise ValueError('Empty answer')
    except Exception:
        return jsonify(error='Gemini could not answer. Check the key, model and connection, then retry.'), 502
    return jsonify(answer=answer[:3000], model=MODEL)


if __name__ == '__main__':
    app.run(host='127.0.0.1', port=3201)
