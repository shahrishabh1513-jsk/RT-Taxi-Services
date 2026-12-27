import test from "node:test";
import assert from "node:assert/strict";
import { createReviewSession } from "../Frontend/review-store";
import { places, highlights, price, vehicle, lengthKm } from "../Shared/taxi";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
const localTrip = {
  action: "book",
  origin: places[0],
  destination: places[1],
  vehicle: "sedan",
  payment: "UPI",
};
test("Guest walkthrough supports pickup, arrival, PIN, finish and review", () => {
  const use = createReviewSession();
  const { rides, available } = use(localTrip);
  const id = rides[0].id;
  assert.equal(available[0].id, id);
  assert.equal(
    rides[0].amount,
    price(vehicle("sedan"), lengthKm(places[0], places[1])),
  );
  assert.equal(use({ action: "accept", id }).jobs[0].status, "Confirmed");
  const pin = use({ action: "arrive", id }).jobs[0].pin;
  assert.throws(() => use({ action: "start", id, pin: "1230" }));
  assert.equal(
    use({ action: "start", id, pin }).rides[0].status,
    "In progress",
  );
  assert.equal(use({ action: "complete", id }).queue.length, 0);
  assert.equal(
    use({ action: "review", id, rating: 5, review: "Perfect" }).rides[0].rating,
    5,
  );
  assert.equal(createReviewSession()({ action: "guest" }).rides.length, 1);
});
test("Client operator view accepts a different vehicle and handles support", () => {
  const use = createReviewSession();
  const f = use({ ...localTrip, destination: highlights[1], vehicle: "suv" });
  const id = f.queue[0].id;
  const d = f.drivers.find((d) => d.vehicle === "suv")!;
  const accepted = use({ action: "accept", id, driverId: d.id });
  assert.equal(accepted.jobs[0].person!.id, d.id);
  assert.equal(use({ action: "cancel", id }).queue.length, 0);
  const q = use({ action: "support", message: "What is the pickup gate?" });
  assert.equal(
    use({ action: "reply", id: q.inbox[0].id, reply: "Gate two" }).tickets[0]
      .reply,
    "Gate two",
  );
});
test(
  "The isolated client folder contains static assets and relative links only",
  { skip: !existsSync("../Public/index.html") },
  () => {
    const files = readdirSync("../Public", {
      recursive: true,
      encoding: "utf8",
    }) as string[];
    for (const f of files)
      assert(
        !/\.sqlite|\.env|\.ts$|\.cjs|\.sql$|node_modules|package-lock|Backend|Database/.test(
          f,
        ),
      );
    const html = readFileSync("../Public/index.html", "utf8");
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      assert(url.startsWith("./"));
      assert(existsSync(path.resolve("../Public", url)));
    }
    const js = readFileSync("../Public/main.js", "utf8");
    assert(!js.includes("/api/"));
    assert(js.includes("Take a tour"));
    assert(
      js.includes("https://github.com/shahrishabh1513-jsk/RT-Taxi-Services"),
    );
    for (const p of highlights)
      assert(existsSync("../Public/assets/places/" + p.photo + ".jpg"));
    for (const f of [
      "fleet.png",
      "rt-taxi.webp",
      "vadodara.png",
      "rishabh.webp",
    ])
      assert(existsSync("../Public/assets/" + f));
  },
);
test("Connected frontend contains no guest role or preview data", () => {
  const js = readFileSync("web/main.js", "utf8");
  assert(
    !js.includes("Take a tour") &&
      !js.includes("PLAN-") &&
      !js.includes("Guest rider"),
  );
  for (const url of ["account", "taxi", "road", "logout"])
    assert(js.includes("/api/" + url));
});
