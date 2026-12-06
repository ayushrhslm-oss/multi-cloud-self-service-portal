import { application, ApiError, localStore, readJson, send } from "./http.ts";
import { catalogue, seedRequests, submit, transition } from "./domain.ts";
export function createApp(file?: string) {
  const store = localStore(seedRequests, file);
  return application(async (req, res, url) => {
    const path = url.pathname;
    if (req.method === "GET" && path === "/api/health") {
      send(res, 200, { status: "ok", mode: "fictional" });
      return true;
    }
    if (req.method === "GET" && path === "/api/catalogue") {
      send(res, 200, catalogue);
      return true;
    }
    if (req.method === "GET" && path === "/api/requests") {
      send(res, 200, store.list());
      return true;
    }
    if (req.method === "POST" && path === "/api/requests") {
      const body = await readJson(req),
        row = submit(body);
      store.update((rows) => [row, ...rows]);
      send(res, 201, row);
      return true;
    }
    const match = path.match(/^\/api\/requests\/([^/]+)\/actions$/);
    if (req.method === "POST" && match) {
      const body = await readJson(req);
      const rows = store.update((existing) => {
        if (!existing.some((x) => x.id === match[1])) throw new ApiError(404, "Request not found.");
        return existing.map((x) => (x.id === match[1] ? transition(x, body) : x));
      });
      send(
        res,
        200,
        rows.find((x) => x.id === match[1]),
      );
      return true;
    }
    return false;
  });
}
