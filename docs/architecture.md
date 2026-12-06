# Architecture and delivery decisions

## Product problem

Platform teams need visibility into the context, ownership and progress of cloud service requests before work moves to provisioning. An intake form alone cannot express the decision or failure states.

## Success criteria for this demonstration

- The user can choose a valid provider and submit a complete request.
- Approval and provisioning cannot occur in the wrong order.
- An operator can simulate a failed request and recover it.
- Each action is visible in history and survives a local server restart.
- The interface remains usable on desktop and narrow mobile screens.

## State model

```mermaid
stateDiagram-v2
    [*] --> PendingApproval
    PendingApproval --> Approved: approve
    PendingApproval --> Rejected: reject
    Approved --> Ready: simulate provisioning
    Approved --> NeedsAttention: simulate failure
    NeedsAttention --> Ready: retry simulation
```

Roles are simulated: requester submits, reviewer approves or rejects, operator runs the simulation. The API checks the role and state, but the caller chooses which demo role to send. These are **workflow guards**, not identity based authorization.

## API contract

| Method | Path                      | Purpose                        |
| ------ | ------------------------- | ------------------------------ |
| GET    | /api/health               | Local health status            |
| GET    | /api/catalogue            | Fictional provider choices     |
| GET    | /api/requests             | Request queue and history      |
| POST   | /api/requests             | Validate and submit            |
| POST   | /api/requests/:id/actions | Apply one permitted transition |

Malformed or invalid requests produce 400; incompatible role 403; missing ID 404; invalid state 409. Each mutation has a capped request body and validated fields.

## Decisions

1. **Local persistence over cloud dependencies**: JSON provides inspectable durable state and a low barrier to running the demo. Each mutation writes atomically before updating memory. This is single process storage; real concurrent production traffic needs a transactional database.
2. **Provider catalogue over duplicated forms**: service and region validation lives in one server module. A future provider adapter would add real API orchestration, credential handling and separate failure policies.
3. **Event history over status alone**: every transition includes time, simulated actor role, action and note.
4. **Build portability**: React and TypeScript are bundled by the WebAssembly version of esbuild; no platform native add-on is required.
5. **No real provisioning**: the workflow simulates completion and failure. It contains no credentials, account IDs, infrastructure templates or calls to live services.

## Delivery and quality

The domain logic is tested in isolation. The integration scenario uses a real ephemeral loopback server and verifies successful and unsuccessful API actions, then restarts the server to check persistence. CI type checks, tests and builds the project.

## Deployment boundary

This Node repository remains a local implementation. The separate [hosted adapter](https://github.com/ayushrhslm-oss/engineering-demo-lab) reuses its workflow rules with isolated, revision-aware database sessions, and is available as a [live demonstration](https://aiu-lab-engineering-demos.ayu-aiulab.chatgpt.site/cloud). See the [hosted architecture and operational decisions](https://github.com/ayushrhslm-oss/engineering-demo-lab/blob/main/docs/architecture.md). Real cloud integration would additionally require production identity, access control, monitoring, rate limits and secrets management. No real cloud resources are connected.
