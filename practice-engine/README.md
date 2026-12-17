# Shared interview practice app

System Design, Machine Learning Engineering and Forward Deployed Engineering each own a curriculum and evaluation module. This directory houses the React interface, Flask API, review logic and optional Gemini coach. The coding app uses a separate server. Both frontends import the shared navigation, theme, lesson library and AI settings from [practice-ui](../practice-ui/).

Run `make practice` from the repository root for all four paths. To start this service independently, use `make system-design`, `make machine-learning` or `make fde`. Each command selects the initial track in the same service. Open [the app](http://127.0.0.1:3201), then use the header to change tracks. Stop with Ctrl+C. Use `make test-practice` from the repository root for the production UI build and API tests.

## How it works

- Flask serves the built frontend on loopback. The browser fetches the three curricula from `GET /api/patterns`.
- `POST /api/scenarios/<id>/review` evaluates selections against a curated rubric and a scenario-specific calculation. It never calls an LLM. Notes stay outside the score. Other architectures and recommendations can be defensible with different assumptions.
- The browser stores choices, notes, status and confidence locally per scenario. Completing a scenario is the learner’s decision. Quiz scores stay in memory.
- Optional coaching sends the current case, decisions, notes, question and up to six previous messages to Gemini via `POST /api/scenarios/<id>/coach`. Supply a key in AI settings. It lives in tab session storage. Set `PRACTICE_MODEL` to override the default Gemini model. Coaching does not perform external actions or update scores. Use fictional data.
- Each pattern quiz asks seven questions. Four are transfer prompts and three come from practice cases. The separate ML math quiz samples one calculation and explanation from each math topic. Results link back to missed material.
- ML math exercises use the same review endpoint with a numeric string and a concept choice. The backend accepts decimals or simple fractions within 0.0005 of the expected value. Worked solutions appear on success, explicit reveal or a quiz submission.

For frontend development with the Flask server running, use `npm --prefix frontend run dev` in this directory. Vite proxies API requests to Flask. Restart the server for Python and curriculum changes.
