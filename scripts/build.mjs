import { build } from "esbuild-wasm";
import { mkdir, readFile, writeFile } from "node:fs/promises";

await mkdir("dist/assets", { recursive: true });
await build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  minify: true,
  sourcemap: false,
  target: "es2022",
  format: "esm",
  outfile: "dist/assets/app.js",
  define: { "process.env.NODE_ENV": '"production"' },
  jsx: "automatic",
  logLevel: "info",
});
const template = await readFile("index.html", "utf8");
await writeFile(
  "dist/index.html",
  template.replace(
    '<script type="module" src="/src/main.tsx"></script>',
    '<link rel="stylesheet" href="/assets/app.css"><script type="module" src="/assets/app.js"></script>',
  ),
);
