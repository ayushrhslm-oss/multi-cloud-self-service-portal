import { createApp } from "./app.ts";
import { resolve } from "node:path";
const port = Number(process.env.PORT || 4101);
createApp(resolve(".data/requests.json")).listen(port, "127.0.0.1", () =>
  console.log(`Aiu Lab cloud demo: http://127.0.0.1:${port}`),
);
