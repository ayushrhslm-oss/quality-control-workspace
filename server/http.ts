import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync, renameSync } from "node:fs";
import { dirname, resolve, extname, sep } from "node:path";

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new ApiError(400, "Expected a JSON object.");
  return value as Record<string, unknown>;
}
export function required(value: unknown, label: string, min = 1, max = 160): string {
  if (typeof value !== "string" || value.trim().length < min || value.trim().length > max)
    throw new ApiError(400, `${label} must contain ${min} to ${max} characters.`);
  return value.trim();
}
export async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (!req.headers["content-type"]?.startsWith("application/json"))
    throw new ApiError(415, "Send application/json.");
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = Buffer.from(chunk);
    size += bytes.length;
    if (size > 16_384) throw new ApiError(413, "Request is too large.");
    chunks.push(bytes);
  }
  try {
    return object(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "Malformed JSON.");
  }
}
export function send(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}
export function localStore<T>(initial: T[], file?: string) {
  let data: T[] =
    file && existsSync(file)
      ? (JSON.parse(readFileSync(file, "utf8")) as T[])
      : structuredClone(initial);
  return {
    list: () => structuredClone(data),
    update(fn: (rows: T[]) => T[]) {
      const next = fn(structuredClone(data));
      if (file) {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file + ".tmp", JSON.stringify(next, null, 2), { mode: 0o600 });
        renameSync(file + ".tmp", file);
      }
      data = next;
      return structuredClone(data);
    },
  };
}
type Handler = (req: IncomingMessage, res: ServerResponse, url: URL) => Promise<boolean>;
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};
export function application(handler: Handler, dist = resolve("dist")) {
  return createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    try {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      if (await handler(req, res, url)) return;
      if (url.pathname.startsWith("/api/")) throw new ApiError(404, "API route not found.");
      if (req.method !== "GET" && req.method !== "HEAD")
        throw new ApiError(405, "Method not allowed.");
      const folder = resolve(dist);
      const path = url.pathname.startsWith("/assets/")
        ? resolve(folder, "." + decodeURIComponent(url.pathname))
        : resolve(folder, "index.html");
      if (!path.startsWith(folder + sep) || !existsSync(path))
        throw new ApiError(404, "Build the client first with pnpm build.");
      const content = readFileSync(path);
      res.writeHead(200, {
        "Content-Type": mime[extname(path)] || "application/octet-stream",
        "Cache-Control": "no-cache",
      });
      res.end(req.method === "HEAD" ? undefined : content);
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (error instanceof ApiError) send(res, error.status, { error: error.message });
      else {
        console.error(error instanceof Error ? error.message : "Unexpected error");
        send(res, 500, { error: "Unexpected server error." });
      }
    }
  });
}
