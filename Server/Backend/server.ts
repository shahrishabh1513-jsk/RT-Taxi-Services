import { createServer } from "node:http";
import { readFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { accounts } from "./identity";
import { adapter } from "./database";
import { dispatch, Rejected } from "./dispatch";
import { road } from "./road";
import { emptyFeed } from "../Shared/taxi";
import { ZodError } from "zod";
process.chdir(__dirname);
const data = path.resolve(process.env.DATA_DIR || "Database/data");
const web = path.resolve("web");
if (data === web || data.startsWith(web + path.sep))
  throw Error("DATA_DIR must be outside web.");
mkdirSync(data, { recursive: true, mode: 0o700 });
const sql = new DatabaseSync(path.join(data, "rt.sqlite"));
sql.exec("PRAGMA journal_mode=WAL;PRAGMA busy_timeout=5000;");
if (
  !sql
    .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='rides'")
    .get()
) {
  sql.exec(
    "BEGIN IMMEDIATE;" +
      readFileSync("Database/schema.sql", "utf8") +
      ";COMMIT;",
  );
}
const identity = accounts(sql);
const db = adapter(sql);
if (process.argv[2] === "operator") {
  const email = process.argv[3]?.trim().toLowerCase();
  if (!email)
    throw Error("Supply the email of a registered account you control.");
  const enabled = process.argv[4] === "remove" ? 0 : 1;
  const result = sql
    .prepare("UPDATE accounts SET operator=? WHERE email=?")
    .run(enabled, email);
  if (!result.changes) throw Error("Register this account first.");
  console.log(
    enabled
      ? "Operator enabled. Reload /dispatch."
      : "Operator access removed.",
  );
  sql.close();
  process.exit(0);
}
const secure = process.env.NODE_ENV === "production";
const host = process.env.HOST || "127.0.0.1",
  port = Number(process.env.PORT || 3000);
const allowed = process.env.PUBLIC_ORIGIN;
if (secure && (!allowed || !allowed.startsWith("https://")))
  throw Error("Set PUBLIC_ORIGIN to the HTTPS address for production.");
if (!secure && !["127.0.0.1", "localhost", "::1"].includes(host))
  throw Error(
    "Enable production and configure HTTPS before serving other devices.",
  );
const mimes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const server = createServer(async (req, res) => {
  const json = (value: unknown, status = 200) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(value));
  };
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: https://tile.openstreetmap.org; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  try {
    const url = new URL(req.url || "/", "http://localhost");
    if (
      !secure &&
      !["127.0.0.1", "localhost", "[::1]"].includes(
        new URL("http://" + req.headers.host).hostname,
      )
    )
      return json({ error: "Invalid host." }, 403);
    const cookieName = secure ? "__Host-rt" : "rt";
    const token =
      (req.headers.cookie || "")
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith(cookieName + "="))
        ?.split("=")[1] || "";
    function cookie(value: string, age: number) {
      res.setHeader(
        "Set-Cookie",
        cookieName +
          "=" +
          value +
          "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
          age +
          (secure ? "; Secure" : ""),
      );
    }
    if (url.pathname.startsWith("/api/")) {
      if (
        req.method !== "POST" ||
        req.headers["x-rt-client"] !== "1" ||
        !req.headers["content-type"]?.startsWith("application/json") ||
        req.headers["sec-fetch-site"] === "cross-site" ||
        (allowed && req.headers.origin !== allowed)
      )
        return json({ error: "Open this action from RT Taxi." }, 403);
      let text = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        text += chunk;
        if (text.length > 16000)
          return json({ error: "Request too large." }, 413);
      }
      const input = JSON.parse(text);
      if (url.pathname === "/api/account") {
        try {
          const ip =
            secure && process.env.TRUST_PROXY === "1"
              ? String(req.headers["x-real-ip"] || req.socket.remoteAddress)
              : req.socket.remoteAddress;
          const next = await identity.login(input, ip || "local");
          identity.logout(token);
          cookie(next, 604800);
          return json({ ok: true });
        } catch (e) {
          return json(
            {
              error:
                e instanceof Error &&
                /^(Unable|Try again|Incorrect|Check)/.test(e.message)
                  ? e.message
                  : "Unable to sign in.",
            },
            400,
          );
        }
      }
      if (url.pathname === "/api/logout") {
        identity.logout(token);
        cookie("", 0);
        return json({ ok: true });
      }
      if (url.pathname === "/api/road")
        return json(
          await road(process.env.ROUTER_URL, input.origin, input.destination),
        );
      if (url.pathname !== "/api/taxi")
        return json({ error: "Not found." }, 404);
      const user = identity.get(token);
      if (!user)
        return input.action === "sync"
          ? json(emptyFeed)
          : json({ error: "Please log in to continue." }, 401);
      return json(
        await dispatch(
          db,
          user,
          !!user.operator,
          input,
          process.env.ROUTER_URL,
        ),
      );
    }
    if (!["GET", "HEAD"].includes(req.method || ""))
      return json({ error: "Method unavailable." }, 405);
    const pathname = decodeURIComponent(url.pathname);
    const file = path.resolve(web, "." + pathname);
    const asset =
      file.startsWith(web + path.sep) &&
      existsSync(file) &&
      statSync(file).isFile();
    const final = asset ? file : path.join(web, "index.html");
    if (!asset && pathname.includes(".") && !pathname.endsWith(".html"))
      return json({ error: "Not found." }, 404);
    res.writeHead(200, {
      "Content-Type": mimes[path.extname(final)] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : readFileSync(final));
  } catch (e) {
    if (e instanceof Rejected) return json({ error: e.message }, 409);
    if (
      e instanceof ZodError ||
      e instanceof SyntaxError ||
      e instanceof URIError
    )
      return json({ error: "Check the submitted details." }, 400);
    json(
      { error: "Service unavailable. Please check My rides before retrying." },
      500,
    );
  }
});
export { server, sql };
if (require.main === module)
  server.listen(port, host, () =>
    console.log(
      "RT Taxi Services is running at " +
        (allowed || "http://" + host + ":" + port),
    ),
  );
