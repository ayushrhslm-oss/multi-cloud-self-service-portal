import { useEffect, useState, type FormEvent } from "react";
import type { CloudRequest, Provider, Role, Action } from "../server/domain.ts";
type Catalogue = Record<Provider, { regions: string[]; services: string[] }>;
const labels: Record<Role, string> = {
  requester: "Requester",
  reviewer: "Reviewer",
  operator: "Operator",
};
const actions: Record<Action, string> = {
  approve: "Approve request",
  reject: "Reject request",
  provision: "Run simulation",
  simulateFailure: "Simulate failure",
  retry: "Retry simulation",
};
const description: Record<CloudRequest["status"], string> = {
  "Pending approval": "A reviewer checks the request context.",
  Approved: "An operator can run the simulated provisioning.",
  Rejected: "This request was declined. Submit a new request if needed.",
  Ready: "The simulation completed successfully.",
  "Needs attention": "The simulation encountered a fictional issue. Retry to recover.",
};
const stateClass = (status: string) =>
  status === "Ready"
    ? "success"
    : status === "Needs attention" || status === "Rejected"
      ? "danger"
      : status === "Approved"
        ? "info"
        : "warning";
const format = (s: string) =>
  new Date(s).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
const ref = (id: string) =>
  id.startsWith("cloud-") ? id.toUpperCase() : "CLD-" + id.slice(0, 6).toUpperCase();
async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({ error: "Unable to connect." }));
    throw new Error(data.error || "Request failed.");
  }
  return response.json() as Promise<T>;
}
function actionOptions(row: CloudRequest, role: Role): Action[] {
  if (role === "reviewer" && row.status === "Pending approval") return ["approve", "reject"];
  if (role === "operator" && row.status === "Approved") return ["provision", "simulateFailure"];
  if (role === "operator" && row.status === "Needs attention") return ["retry"];
  return [];
}
export default function App() {
  const [catalog, setCatalog] = useState<Catalogue | null>(null),
    [rows, setRows] = useState<CloudRequest[]>([]),
    [role, setRole] = useState<Role>("requester"),
    [provider, setProvider] = useState<Provider>("AWS"),
    [selected, setSelected] = useState(""),
    [filter, setFilter] = useState("All"),
    [view, setView] = useState<"requests" | "new">("requests");
  const [team, setTeam] = useState(""),
    [purpose, setPurpose] = useState(""),
    [service, setService] = useState(""),
    [region, setRegion] = useState(""),
    [environment, setEnvironment] = useState("Development"),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [feedback, setFeedback] = useState(""),
    [busy, setBusy] = useState(false);
  const load = async () => {
    try {
      const [c, r] = await Promise.all([
        api<Catalogue>("/api/catalogue"),
        api<CloudRequest[]>("/api/requests"),
      ]);
      setCatalog(c);
      setRows(r);
      setSelected((prev) => (r.some((x) => x.id === prev) ? prev : r[0]?.id || ""));
      setService((prev) => prev || c.AWS.services[0]);
      setRegion((prev) => prev || c.AWS.regions[0]);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const chooseProvider = (p: Provider) => {
    setProvider(p);
    if (catalog) {
      setService(catalog[p].services[0]);
      setRegion(catalog[p].regions[0]);
    }
  };
  const row = rows.find((r) => r.id === selected);
  const chooseFilter = (value: string) => {
    setFilter(value);
    const matches = rows.filter((x) => value === "All" || x.provider === value);
    if (!matches.some((x) => x.id === selected)) {
      setSelected(matches[0]?.id || "");
      setNote("");
    }
  };
  const visible = rows.filter((x) => filter === "All" || x.provider === filter);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const r = await api<CloudRequest>("/api/requests", "POST", {
        role,
        provider,
        service,
        region,
        environment,
        team,
        purpose,
      });
      setRows((prev) => [r, ...prev]);
      setSelected(r.id);
      setView("requests");
      setFilter("All");
      setTeam("");
      setPurpose("");
      setFeedback("Request submitted. Switch to Reviewer to approve it.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const act = async (action: Action) => {
    if (!row) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const next = await api<CloudRequest>("/api/requests/" + row.id + "/actions", "POST", {
        role,
        action,
        note,
      });
      setRows((prev) => prev.map((x) => (x.id === next.id ? next : x)));
      setNote("");
      setFeedback("Updated: " + next.status);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="shell">
      <header className="header">
        <a
          href="https://rational-speech-231307.framer.app/multi-cloud-self-service-portal"
          className="brand"
        >
          <span className="logo">a.</span>
          <span>
            <strong>Aiu Lab</strong>
            <small>Engineering portfolio</small>
          </span>
        </a>
        <div className="head-right">
          <span className="demo-pill">✳ Fictional demo</span>
          <label className="role">
            Demo role{" "}
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as Role);
                setNote("");
                setError("");
              }}
            >
              {Object.entries(labels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>
      <main className="main">
        <div className="intro">
          <div>
            <div className="eyebrow">01 / CLOUD ENGINEERING</div>
            <h1>
              Multi cloud self service<span>.</span>
            </h1>
            <p>
              Discover, request and track cloud services across AWS and Azure in a single guided
              workflow.
            </p>
          </div>
          <button
            className="primary"
            disabled={role !== "requester"}
            onClick={() => {
              setView("new");
              setError("");
            }}
          >
            ＋ New request
          </button>
        </div>
        <div className="notice">
          <strong>Explore the full lifecycle.</strong> Change the demo role above to submit, approve
          and simulate a request. No cloud resources or credentials are used.
        </div>
        {error && (
          <div className="alert danger" role="alert">
            {error}{" "}
            <button onClick={() => setError("")} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}
        {feedback && (
          <div className="alert success" role="status">
            {feedback}{" "}
            <button onClick={() => setFeedback("")} aria-label="Dismiss message">
              ×
            </button>
          </div>
        )}
        <div className="stats">
          {[
            [rows.length, "Requests", "#D6FF54"],
            [
              rows.filter((x) => x.status === "Pending approval").length,
              "Awaiting review",
              "#BCA6FF",
            ],
            [rows.filter((x) => x.status === "Ready").length, "Ready", "#9DDBFF"],
            [
              rows.filter((x) => x.status === "Needs attention").length,
              "Needs attention",
              "#FF7496",
            ],
          ].map(([n, label, color]) => (
            <div className="stat" key={label} style={{ background: String(color) }}>
              <span>{label}</span>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
        {view === "new" ? (
          <section className="panel form-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">GUIDED INTAKE</span>
                <h2>Configure a cloud request</h2>
              </div>
              <button className="secondary" onClick={() => setView("requests")}>
                ← Back
              </button>
            </div>
            {catalog && (
              <form onSubmit={save}>
                <div className="provider-choices">
                  {(["AWS", "Azure"] as Provider[]).map((p) => (
                    <button
                      type="button"
                      key={p}
                      className={"provider " + (p === provider ? "chosen" : "")}
                      aria-pressed={p === provider}
                      onClick={() => chooseProvider(p)}
                    >
                      <span className="provider-icon">{p === "AWS" ? "☁" : "▦"}</span>
                      <strong>{p}</strong>
                      <small>
                        {p === "AWS" ? "AWS service catalogue" : "Azure service catalogue"}
                      </small>
                    </button>
                  ))}
                </div>
                <div className="form-grid">
                  <label>
                    Service
                    <select required value={service} onChange={(e) => setService(e.target.value)}>
                      {catalog[provider].services.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Region
                    <select required value={region} onChange={(e) => setRegion(e.target.value)}>
                      {catalog[provider].regions.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Environment
                    <select value={environment} onChange={(e) => setEnvironment(e.target.value)}>
                      <option>Development</option>
                      <option>Test</option>
                    </select>
                  </label>
                  <label>
                    Team name
                    <input
                      required
                      minLength={2}
                      maxLength={60}
                      placeholder="e.g. Atlas Studio"
                      value={team}
                      onChange={(e) => setTeam(e.target.value)}
                    />
                  </label>
                  <label className="full">
                    Business purpose
                    <textarea
                      required
                      minLength={10}
                      maxLength={500}
                      placeholder="Describe the fictional workload and the reason for requesting it"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                    />
                  </label>
                </div>
                <div className="form-footer">
                  <small>Next: reviewer approval, followed by simulated provisioning.</small>
                  <button className="primary" disabled={busy || role !== "requester"}>
                    {busy ? "Submitting…" : "Submit for approval ↗"}
                  </button>
                </div>
              </form>
            )}
          </section>
        ) : (
          <div className="workspace">
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">REQUEST QUEUE</span>
                  <h2>All requests</h2>
                </div>
                <button className="secondary" onClick={() => void load()}>
                  ↻ Refresh
                </button>
              </div>
              <div className="tabs" aria-label="Filter provider">
                {["All", "AWS", "Azure"].map((x) => (
                  <button key={x} aria-pressed={filter === x} onClick={() => chooseFilter(x)}>
                    {x}
                  </button>
                ))}
              </div>
              <div className="request-list">
                {visible.map((r) => (
                  <button
                    className={"request-row " + (selected === r.id ? "selected" : "")}
                    onClick={() => {
                      setSelected(r.id);
                      setNote("");
                      setError("");
                    }}
                    key={r.id}
                  >
                    <div className="row-top">
                      <span className="chip">{r.provider}</span>
                      <span className={"status " + stateClass(r.status)}>{r.status}</span>
                    </div>
                    <strong>{r.service}</strong>
                    <div className="muted">
                      {r.team} · {r.region}
                    </div>
                    <span className="ref">{ref(r.id)} ↗</span>
                  </button>
                ))}
                {!visible.length && (
                  <p className="empty">
                    No requests match this provider. Choose All or submit a request.
                  </p>
                )}
              </div>
            </section>
            <section className="panel detail">
              {row ? (
                <>
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">REQUEST DETAILS · {ref(row.id)}</span>
                      <h2>{row.service}</h2>
                    </div>
                    <span className={"status " + stateClass(row.status)}>{row.status}</span>
                  </div>
                  <div className="lifecycle">
                    <span className="complete">1 Submit</span>
                    <span className={row.status === "Pending approval" ? "active" : "complete"}>
                      2 Review
                    </span>
                    <span
                      className={
                        row.status === "Ready"
                          ? "complete"
                          : row.status === "Approved" || row.status === "Needs attention"
                            ? "active"
                            : ""
                      }
                    >
                      3 Provision
                    </span>
                  </div>
                  <dl className="facts">
                    <div>
                      <dt>Provider</dt>
                      <dd>{row.provider}</dd>
                    </div>
                    <div>
                      <dt>Region</dt>
                      <dd>{row.region}</dd>
                    </div>
                    <div>
                      <dt>Team</dt>
                      <dd>{row.team}</dd>
                    </div>
                    <div>
                      <dt>Environment</dt>
                      <dd>{row.environment}</dd>
                    </div>
                  </dl>
                  <div className="purpose">
                    <h3>Business purpose</h3>
                    <p>{row.purpose}</p>
                  </div>
                  <div className="next">
                    <span className="eyebrow">NEXT STEP</span>
                    <p>{description[row.status]}</p>
                    {actionOptions(row, role).length > 0 ? (
                      <>
                        <label>
                          Decision note
                          <textarea
                            minLength={3}
                            maxLength={300}
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Record the reason for this decision"
                          />
                        </label>
                        <div className="action-row">
                          {actionOptions(row, role).map((a) => (
                            <button
                              key={a}
                              disabled={busy || note.trim().length < 3}
                              className={
                                a === "reject" || a === "simulateFailure" ? "secondary" : "primary"
                              }
                              onClick={() => void act(a)}
                            >
                              {actions[a]}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <small>No action available with your current demo role.</small>
                    )}
                  </div>
                  <h3>Activity history</h3>
                  <ol className="timeline">
                    {[...row.events].reverse().map((e) => (
                      <li key={e.id}>
                        <div>
                          <strong>{e.action}</strong>
                          <span>
                            {labels[e.actor]} · {format(e.at)}
                          </span>
                        </div>
                        <p>{e.note}</p>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="empty">Select or create a request to explore the lifecycle.</p>
              )}
            </section>
          </div>
        )}
      </main>
      <footer>Aiu Lab ✳ Independent portfolio project · Fictional records only</footer>
    </div>
  );
}
