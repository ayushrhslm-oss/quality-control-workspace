import { application, ApiError, localStore, readJson, send } from "./http.ts";
import { seedReviews, updateCheck, addComment, decide, exportCsv } from "./domain.ts";
export function createApp(file?: string) {
  const store = localStore(seedReviews, file);
  return application(async (req, res, url) => {
    if (req.method === "GET" && url.pathname === "/api/health") {
      send(res, 200, { status: "ok", mode: "fictional" });
      return true;
    }
    if (req.method === "GET" && url.pathname === "/api/reviews") {
      send(res, 200, store.list());
      return true;
    }
    const detail = url.pathname.match(/^\/api\/reviews\/([^/]+)\/export$/);
    if (req.method === "GET" && detail) {
      const row = store.list().find((x) => x.id === detail[1]);
      if (!row) throw new ApiError(404, "Review not found.");
      res.writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="review-evidence.csv"',
        "Cache-Control": "no-store",
      });
      res.end(exportCsv(row));
      return true;
    }
    const match = url.pathname.match(
      /^\/api\/reviews\/([^/]+)\/(checks\/([^/]+)|comments|decision)$/,
    );
    if ((req.method === "PATCH" && match?.[3]) || (req.method === "POST" && match && !match[3])) {
      const body = await readJson(req);
      const id = match![1];
      const rows = store.update((rows) => {
        if (!rows.some((x) => x.id === id)) throw new ApiError(404, "Review not found.");
        return rows.map((x) =>
          x.id !== id
            ? x
            : match![3]
              ? updateCheck(x, match![3], body)
              : match![2] === "comments"
                ? addComment(x, body)
                : decide(x, body),
        );
      });
      send(
        res,
        200,
        rows.find((x) => x.id === id),
      );
      return true;
    }
    return false;
  });
}
