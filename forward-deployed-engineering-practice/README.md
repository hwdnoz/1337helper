# Forward Deployed Engineering Practice

Run `make fde` from the repository root. Open [First conversation](http://127.0.0.1:3201/#fde/discovery/support) or [Release decision](http://127.0.0.1:3201/#fde/release/go-live).

Seven skills span discovery, the business case, pilot scope, data readiness, oversight, rollout and iteration. Each has three fictional customer meetings. Choose an opening question, use the evidence to propose a pilot, choose a KPI and defend an expansion decision.

## Example opening

> Before we discuss a solution, could you walk me through the last ticket that took too long? Who touched it, how long did each step take, and what happened to the customer?

Eight hours of waiting and four minutes of writing point toward routing. Start with one queue and compare time to resolution against similar cases. Watch for incorrect assignments and reopened tickets. Give the queue manager authority to pause the pilot.

## Example release decision

In the example pilot, the customer requires at least 85% verified resolution and zero critical incidents. A 92% resolution rate with one unauthorized action means hold expansion. Investigate the trace, repair the authorization boundary and rerun the failure case with independent review. Agree on sample size, eligible users, the observation window and a rollback owner before extending a real pilot.

The thresholds are illustrative. [Curriculum](./curriculum.py) defines customer evidence and metric explanations. [Evaluation](./evaluation.py) applies the decision rule. The optional coach can role-play a customer and discuss alternatives beyond the scored choices.
