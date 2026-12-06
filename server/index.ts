import { createApp } from "./app.ts";
import { resolve } from "node:path";
const port = Number(process.env.PORT || 4102);
createApp(resolve(".data/reviews.json")).listen(port, "127.0.0.1", () =>
  console.log(`Aiu Lab QC demo: http://127.0.0.1:${port}`),
);
