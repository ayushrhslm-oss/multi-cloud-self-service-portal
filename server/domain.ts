import { randomUUID } from "node:crypto";
import { ApiError, required } from "./http.ts";

export const catalogue = {
  AWS: {
    regions: ["Asia Pacific (Singapore)", "Europe (Ireland)", "US East"],
    services: ["Application workspace", "Object storage", "Database sandbox"],
  },
  Azure: {
    regions: ["Southeast Asia", "West Europe", "East US"],
    services: ["Web app workspace", "Storage workspace", "Database sandbox"],
  },
} as const;
export type Provider = keyof typeof catalogue;
export type Role = "requester" | "reviewer" | "operator";
export type Status = "Pending approval" | "Approved" | "Rejected" | "Ready" | "Needs attention";
export type Action = "approve" | "reject" | "provision" | "simulateFailure" | "retry";
export type Event = { id: string; at: string; actor: Role; action: string; note: string };
export type CloudRequest = {
  id: string;
  provider: Provider;
  service: string;
  region: string;
  environment: "Development" | "Test";
  team: string;
  purpose: string;
  status: Status;
  createdAt: string;
  events: Event[];
};
export const roles: readonly Role[] = ["requester", "reviewer", "operator"];
const event = (
  actor: Role,
  action: string,
  note: string,
  at = new Date().toISOString(),
): Event => ({ id: randomUUID(), at, actor, action, note });

export function submit(
  input: Record<string, unknown>,
  now = new Date().toISOString(),
): CloudRequest {
  if (input.role !== "requester")
    throw new ApiError(403, "Only the requester demo role can submit a request.");
  const provider = input.provider;
  if (provider !== "AWS" && provider !== "Azure") throw new ApiError(400, "Choose AWS or Azure.");
  const service = required(input.service, "Service"),
    region = required(input.region, "Region");
  if (
    !(catalogue[provider].services as readonly string[]).includes(service) ||
    !(catalogue[provider].regions as readonly string[]).includes(region)
  )
    throw new ApiError(400, "The service and region must belong to the selected provider.");
  if (input.environment !== "Development" && input.environment !== "Test")
    throw new ApiError(400, "Choose a development or test environment.");
  const team = required(input.team, "Team", 2, 60),
    purpose = required(input.purpose, "Business purpose", 10, 500);
  return {
    id: randomUUID(),
    provider,
    service,
    region,
    environment: input.environment,
    team,
    purpose,
    status: "Pending approval",
    createdAt: now,
    events: [event("requester", "Submitted", "Request submitted for review.", now)],
  };
}
const transitions: Record<Action, { role: Role; from: Status[]; to: Status; title: string }> = {
  approve: { role: "reviewer", from: ["Pending approval"], to: "Approved", title: "Approved" },
  reject: { role: "reviewer", from: ["Pending approval"], to: "Rejected", title: "Rejected" },
  provision: { role: "operator", from: ["Approved"], to: "Ready", title: "Simulation completed" },
  simulateFailure: {
    role: "operator",
    from: ["Approved"],
    to: "Needs attention",
    title: "Simulation failed",
  },
  retry: {
    role: "operator",
    from: ["Needs attention"],
    to: "Ready",
    title: "Simulation recovered",
  },
};
export function allowedActions(row: CloudRequest, role: Role): Action[] {
  return (Object.keys(transitions) as Action[]).filter(
    (action) => transitions[action].role === role && transitions[action].from.includes(row.status),
  );
}
export function transition(row: CloudRequest, input: Record<string, unknown>): CloudRequest {
  const action = input.action;
  if (typeof action !== "string" || !Object.hasOwn(transitions, action))
    throw new ApiError(400, "Unknown action.");
  const t = transitions[action as Action];
  if (input.role !== t.role) throw new ApiError(403, "Switch to the appropriate demo role.");
  if (!t.from.includes(row.status))
    throw new ApiError(409, "This action is not available for the current status.");
  const note = required(input.note, "Decision note", 3, 300);
  return { ...row, status: t.to, events: [...row.events, event(t.role, t.title, note)] };
}
function sample(
  id: string,
  provider: Provider,
  service: string,
  region: string,
  team: string,
  status: Status,
): CloudRequest {
  const createdAt = "2026-01-12T09:00:00.000Z";
  const events = [event("requester", "Submitted", "Fictional portfolio request.", createdAt)];
  if (status !== "Pending approval")
    events.push(
      event(
        "reviewer",
        status === "Rejected" ? "Rejected" : "Approved",
        "Example review decision.",
        "2026-01-12T10:00:00.000Z",
      ),
    );
  if (status === "Ready")
    events.push(
      event(
        "operator",
        "Simulation completed",
        "No cloud resources were created.",
        "2026-01-12T11:00:00.000Z",
      ),
    );
  if (status === "Needs attention")
    events.push(
      event(
        "operator",
        "Simulation failed",
        "Illustrative quota issue.",
        "2026-01-12T11:00:00.000Z",
      ),
    );
  return {
    id,
    provider,
    service,
    region,
    team,
    status,
    environment: "Test",
    purpose: "Independent demo of a cloud service intake workflow.",
    createdAt,
    events,
  };
}
export const seedRequests: CloudRequest[] = [
  sample(
    "cloud-1042",
    "AWS",
    "Application workspace",
    "Asia Pacific (Singapore)",
    "Atlas Studio",
    "Pending approval",
  ),
  sample(
    "cloud-1043",
    "Azure",
    "Web app workspace",
    "Southeast Asia",
    "Orchid Collective",
    "Approved",
  ),
  sample(
    "cloud-1044",
    "AWS",
    "Object storage",
    "Europe (Ireland)",
    "Maple Research",
    "Needs attention",
  ),
  sample("cloud-1045", "Azure", "Database sandbox", "West Europe", "Northstar Labs", "Ready"),
];
