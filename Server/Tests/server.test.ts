import test from "node:test";
import { Readable } from "node:stream";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { places, lengthKm, vehicle, price } from "../Shared/taxi";
test("Bundled server serves pages, handles registration, persists requests and closes sessions", async () => {
  const folder = mkdtempSync(join(tmpdir(), "rt-test-"));
  process.env.DATA_DIR = folder;
  process.env.NODE_ENV = "test";
  delete process.env.PUBLIC_ORIGIN;
  const { server, sql } = createRequire(import.meta.url)("../run.cjs");
  const handler = server.listeners("request")[0];
  let cookie = "";
  async function call(url: string, data?: object) {
    const req = Object.assign(
      Readable.from(data ? [JSON.stringify(data)] : []),
      {
        url,
        method: data ? "POST" : "GET",
        headers: {
          host: "localhost:3000",
          "sec-fetch-site": "same-origin",
          "x-rt-client": "1",
          "content-type": "application/json",
          cookie,
        },
        socket: { remoteAddress: "127.0.0.1" },
      },
    );
    const result: { code: number; content: any } = { code: 0, content: null };
    const res = {
      setHeader(k: string, v: string) {
        if (k === "Set-Cookie") cookie = v.split(";")[0];
      },
      writeHead(code: number) {
        result.code = code;
      },
      end(value: any) {
        result.content = data ? JSON.parse(value) : String(value);
      },
    };
    await handler(req, res);
    return result;
  }
  try {
    assert.match((await call("/locations")).content, /main.js/);
    assert.equal((await call("/main.css")).code, 200);
    assert.equal((await call("/assets/rt-taxi.webp")).code, 200);
    assert.equal((await call("/assets/places/unity.jpg")).code, 200);
    for (const url of [
      "/Database/schema.sql",
      "/Database/data/rt.sqlite",
      "/Backend/identity.ts",
      "/run.cjs",
      "/Frontend/auth.tsx",
    ])
      assert.equal((await call(url)).code, 404);
    assert.equal((await call("/api/taxi", { action: "guest" })).code, 401);
    assert.equal((await call("/api/taxi", { action: "book" })).code, 401);
    assert.equal(
      (
        await call("/api/account", {
          register: true,
          name: "Neha Patel",
          email: "neha@example.com",
          password: crypto.randomUUID(),
        })
      ).code,
      200,
    );
    assert.match(cookie, /^rt=.+/);
    const origin = places[0],
      destination = places[4];
    const answer = await call("/api/taxi", {
      action: "book",
      name: "Neha Patel",
      origin,
      destination,
      phone: "9000000005",
      payment: "Cash",
      pickup: 0,
      notes: "Main gate",
      vehicle: "mini",
      amount: price(vehicle("mini"), lengthKm(origin, destination)),
    });
    assert.equal(answer.code, 200);
    assert.equal(
      (await call("/api/taxi", { action: "sync" })).content.rides[0].status,
      "Requested",
    );
    await call("/api/logout", {});
    assert.equal(
      (await call("/api/taxi", { action: "sync" })).content.account,
      null,
    );
  } finally {
    sql.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
