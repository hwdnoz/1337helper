# Engineering Interview Practice

Run `make practice` from the project root and open [Interview Practice](http://localhost:3101). Use the header to switch paths. On smaller screens, choose a path from the dropdown. Press **Ctrl+C** to stop the services started by this command. It reuses existing practice servers and leaves them running.

Both frontends use the same [practice components](./practice-ui/Practice.jsx) and [theme palettes](./practice-ui/themes.css). LeetCode uses teal, System Design uses blue, ML Engineering uses violet and FDE uses burnt orange. Labels and icons identify each path independently of color.

To start a single app, use the commands below.

| Track | What you practice | Command |
| --- | --- | --- |
| [Coding](./v2-coding-interview-practice/) | Recognize a pattern, write Python and run ten cases | `make local` |
| [System Design](./system-design-practice/) | Size services and explain tradeoffs under a traffic spike | `make system-design` |
| [Machine Learning Engineering](./machine-learning-engineering-practice/) | Calculate losses and gradients, design retrieval systems and evaluate agents | `make machine-learning` |
| [Forward Deployed Engineering](./forward-deployed-engineering-practice/) | Lead discovery, propose a pilot, select a KPI and decide on rollout | `make fde` |

The coding app runs on [port 3101](http://localhost:3101). The three new tracks share [one React and Flask app](./practice-engine/) on [port 3201](http://127.0.0.1:3201). If the other app is offline, the path switcher shows its launch command. Each app has its own optional Gemini key setting. Each track has 21 core exercises. ML Engineering adds 21 [math and loss questions](http://127.0.0.1:3201/#machine-learning/math). Progress, confidence and notes stay in this browser. Use Ctrl+C to stop the server.

Install Make, Python 3.11+ and Node.js 20+ with npm. The first launch installs dependencies. Lessons, quizzes and scored reviews need no model key. Run `make test-practice` to build and check the three new tracks.

## Coding project history

| Version | Source | Start from the repository root |
| --- | --- | --- |
| **V2 · Current** | [Coding Interview Practice](./v2-coding-interview-practice/) — learn patterns, try problems and get coaching | `make local` or `make local-v2` |
| **V1 · Original** | [Code Runner](./v1-code-runner/) — generate, edit and run solutions | `make local-v1` |

Each coding version has its own frontend, Python backend, dependencies and local databases. Both use the same ports. Press **Ctrl+C** before switching coding versions. The files inside V1 preserve the January project, including its historical setup instructions. Use the commands above for this checkout.

## V2 · Coding Interview Practice

Practice recognizing which approach fits an unfamiliar coding interview problem. Work through seven patterns and 21 Python exercises, then test your judgment in a mixed quiz.

## Why v2

**v1** (January 23, 2026, commit `efec991`) explored how to generate, edit and run Python solutions with an LLM. It exposed prompt presets, test generation, semantic caching and several dashboards. A learner could get a working answer and still have no idea how to start the next problem.

**v2** starts with a question a learner needs to answer independently. *What clue tells me which approach to try?* Consider two exercises that look almost identical.

- **Two Sum** gives you an unsorted array. A hash map lets you find a previously seen partner while preserving its index.
- **Two Sum II** gives you sorted input and a constant-space requirement. Those constraints make it possible to move two pointers inward and rule out pairs.

The difference between those prompts is the lesson. A short walkthrough shows the pattern, ten explained cases give immediate feedback, and the quiz removes the pattern label. The learner can ask for a hint or a full solution at any point.

The core practice loop works without a paid model call. The backend reuses generated problem statements and cases by number. Coaching stays specific to the learner’s current code and conversation.

## How to evaluate v2

The primary measure is **the share of unfamiliar problems learners solve independently within a fixed time**. In a pilot, give learners comparable unseen problems before practice and a week later. Keep the time limit the same, withhold hints and generated answers during assessment, and ask learners to explain the clue that led to their approach.

Track model cost per independent solve alongside that result. If quiz scores improve but independent solves stay flat, investigate where learners struggle to turn a recognized pattern into code. If both improve, check whether the gain justifies the cost.

These are proposed pilot measures. The app currently shows self-reported progress, quiz results and estimated cache savings. Those signals alone cannot establish learning gains.

## Run locally

Install Python 3.11 or newer, Node.js with npm, and Make. The launch commands above prepare dependencies and start [the selected app](http://localhost:3101) and [Flask](http://localhost:3102/health). Root Docker Compose commands target V2.

Use this as a trusted local demo. The Python runner launches a child process with a five-second timeout. It can still access the host. Keep it off public networks and run only trusted code. The Admin login is a demo UI gate.

## Try a lesson

1. Choose **Hash maps & sets** and step through the example. Open **Contains Duplicate**.
2. Write a function in the editor. **Cases (10)** shows the inputs, expected results and why each example matters. **Run** checks all ten and expands failures.
3. After all ten cases pass, select **Finish problem** in the results to log completion. You can also set **Progress** to **Completed** manually. You can rate your confidence separately or change **Progress** back to **Started** to reopen the exercise. Progress is local to this browser. Code drafts stay in this browser tab for the session.
4. Try **Pattern quiz**. Each round mixes four exercise statements with three other scenarios. Review missed patterns from the score screen.

The built-in exercises and quiz need no API key. To use the Coach, request a solution or load another problem, enter a Gemini API key in **AI settings**. The browser keeps the key in session storage. AI requests send the relevant content to Gemini via Flask. The backend records model prompts and responses in its local observability database.

## Demonstrate the problem cache

1. With an API key set, enter **5** and choose **Get problem**. On a miss, Flask asks Gemini for a statement, a Python signature and ten explained cases. It checks the structure and unique inputs before saving. Model-generated expectations can still be wrong.
2. Get the same number again. **Saved Gemini problem** indicates a reuse. **Admin** lists saved problems, reuse counts and estimated USD savings at standard paid token rates. Estimates may differ from actual billing.
3. Check **Bypass cache** and choose **Get fresh from Gemini**. A valid response replaces the shared copy and preserves earlier savings. A failed request leaves the prior copy intact.

The cache uses one SQLite row per number in `v2-coding-interview-practice/backend-python/data/problems.db`. It is shared by clients of the same backend and excluded from Git. Built-in problems use their bundled cases when there is no saved copy. Generating solutions, editing code and chatting with the Coach always make separate, uncached requests.

## Verify

After V2 setup, run `make test` for isolated API tests, `make test-live` for smoke tests against the running V2 server, and `make build` for the V2 production frontend.
