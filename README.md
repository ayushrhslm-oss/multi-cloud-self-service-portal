# Multi cloud self service portal

**Aiu Lab · Full stack portfolio demonstration**

A guided cloud intake and approval workspace built to explore how platform teams can make service requests easier to understand and hand over. Choose AWS or Azure, configure a fictional service, submit for approval, then follow the simulated provisioning and recovery states.

[Try the live demo](https://aiu-lab-engineering-demos.ayu-aiulab.chatgpt.site/cloud) · [Read the portfolio case study](https://ayushahirahsalem.framer.website/multi-cloud-self-service-portal) · [Architecture and decisions](docs/architecture.md) · [Verification evidence](docs/verification.md)

The [hosted implementation](https://github.com/ayushrhslm-oss/engineering-demo-lab) reuses this interface and domain workflow with anonymous, isolated database sessions. The hosted smoke test verifies the complete request lifecycle, approval ordering, fictional failure and recovery, session separation and reset. No sign in or cloud credentials are required.

> This is an independently implemented educational reconstruction using fictional records. It does not reproduce an employer interface, use employer data, call AWS or Azure, create resources, or measure enterprise outcomes. Demo roles are intentionally selectable and do not represent real authentication.

## Recruiter quick read

| Evidence                  | What to inspect                                                                  |
| ------------------------- | -------------------------------------------------------------------------------- |
| Product definition        | Provider specific intake, explicit ownership and approval state                  |
| Software engineering      | React and TypeScript interface, Node HTTP API, domain validation and persistence |
| Forward deployed delivery | A traceable request lifecycle, exception handling and recovery walkthrough       |
| Quality verification      | Seven passing automated checks covering domain rules and HTTP persistence        |
| Boundaries                | Independent demonstration; no real cloud resources or employer systems           |

## What works

- Separate AWS and Azure catalogues and region options
- Validated request intake for development and test environments
- Explicit requester, reviewer and operator demo roles
- Server enforced state transitions for approval, rejection, simulated provisioning, failure and retry
- Request queue, status details and traceable activity history
- Local JSON persistence, API errors and responsive interface

## Run locally

Requires Node.js 24+ and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Open **http://127.0.0.1:4101**. The server listens on loopback only. Changes persist in the ignored `.data/requests.json` file. To start fresh, stop the server and remove that single generated file.

## Try a complete workflow

1. Under **Requester**, choose New request, select AWS or Azure, and fill the form with fictional details.
2. Switch to **Reviewer**, open the request, add a decision note and approve.
3. Switch to **Operator** and run the simulation. Alternatively, simulate a failure and then retry.
4. Inspect the request history. A rejection or invalid transition will not provision a resource.

## System architecture

```mermaid
flowchart LR
    U[React and TypeScript client] --> A[Node HTTP API]
    A --> D[Catalogue and state transition rules]
    D --> S[Local JSON store]
    D --> H[Activity history]
```

The domain module validates input and transitions independently of the transport. The client never calls a cloud platform. See [architecture and decisions](docs/architecture.md) for the API contract, limitations and delivery roadmap.

## Verification

```sh
pnpm check
pnpm build
```

Seven automated tests cover valid requests, provider consistency, validation, role rules, approval ordering, rejection, failure recovery and a real HTTP lifecycle with persistence across server restart. The GitHub Actions workflow repeats the checks and build on changes.

## Evidence and ownership

This independent portfolio reconstruction was developed with AI assisted coding (Codex) from the portfolio product brief. Its implementation, regression checks and architectural decisions are publicly available for technical review. The repository documents the actual behaviour and limitations of the demonstration, including what is simulated.

The public reconstruction demonstrates product definition, full stack implementation, API design, state modelling, validation and documented handover. It is separate from the professional work discussed in the case study. No production LLM, cloud integration, formal permissions model or enterprise deployment is claimed.

## Next iteration

- Authentication and server managed identities
- Database migrations and concurrent request handling
- Provider adapters with an isolated test environment, review policies and controlled deployment
- Contract and end to end tests for a larger delivery workflow
