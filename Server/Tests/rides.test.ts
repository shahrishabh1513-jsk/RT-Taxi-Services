import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./sqlite";
import {
  places,
  price,
  vehicle,
  lengthKm,
  highlights,
  stamp,
  ist,
  match,
} from "../Shared/taxi";
import { dispatch } from "../Backend/dispatch";
const { db, sql } = setup();
const perform = (userId: string, action: string, data = {}) =>
  dispatch(
    db,
    { userId, email: userId + "@example.com", fullName: null },
    userId === "admin",
    { action, ...data },
  );
const rider = { name: "Anita Patel", phone: "9000000001" };
const origin = places[0],
  destination = places[1],
  vehicleId = "sedan";
const request = {
  origin,
  destination,
  ...rider,
  vehicle: vehicleId,
  payment: "Cash",
  pickup: 0,
  notes: "Front gate",
  amount: price(vehicle(vehicleId), lengthKm(origin, destination)),
};
const application = {
  name: "Jignesh Patel",
  phone: "9000000002",
  model: "Dzire",
  plate: "GJ06XY0001",
  vehicle: vehicleId,
};
let id = "";
test("Catalogue and Indian date conversion", () => {
  assert.equal(stamp(ist(1799051700000)), 1799051700000);
  assert(match(highlights[1], "sou"));
  assert(match(highlights[2], "pavaghad"));
  assert.equal(places.filter((p) => p.name === origin.name).length, 1);
  assert.equal(price(vehicle("mini"), 5), 85);
});
test("Profile, saved places and per-rider isolation", async () => {
  const s = await perform("A", "profile", {
    ...rider,
    saved: [origin, highlights[1]],
  });
  assert.equal(s.account!.saved[1].name, "Statue of Unity");
  assert.equal((await perform("B", "sync")).account!.saved.length, 0);
});
test("Refuse invalid stops, inactive vehicles, edited fares and past schedules", async () => {
  for (const changes of [
    { origin: { name: "Mumbai", lat: 19, lon: 72 } },
    { origin: destination },
    { vehicle: "bike", destination: highlights[2] },
    { origin: highlights[1], destination: highlights[2] },
    { amount: 3 },
    { pickup: Date.now() - 3600000 },
    { vehicle: "boat" },
  ]) {
    await assert.rejects(perform("A", "book", { ...request, ...changes }));
  }
});
test("Pending ride, prevent duplicates, private contact and review gates", async () => {
  const ride = (await perform("A", "book", request)).rides[0];
  id = ride.id;
  assert.equal(ride.status, "Requested");
  assert(!ride.pin);
  assert.equal((await perform("B", "sync")).rides.length, 0);
  await assert.rejects(perform("A", "book", request));
  await assert.rejects(perform("A", "review", { id, rating: 5, review: "x" }));
  await assert.rejects(perform("B", "cancel", { id }));
});
test("Application and restricted operator approval", async () => {
  await perform("D", "apply", application);
  await assert.rejects(perform("D", "accept", { id }));
  await assert.rejects(perform("D", "driver", { id: "D", state: "Approved" }));
  const f = await perform("admin", "driver", { id: "D", state: "Approved" });
  assert.equal(f.queue[0].id, id);
  const driver = await perform("D", "sync");
  assert.equal(driver.available[0].id, id);
  assert(!driver.available[0].phone && !driver.available[0].origin.lat);
});
test("Driver acceptance, location and trip PIN privacy", async () => {
  const f = await perform("D", "accept", { id });
  assert.equal(f.jobs[0].phone, rider.phone);
  assert(!f.jobs[0].pin);
  await assert.rejects(perform("D", "accept", { id }));
  await perform("D", "location", { id, position: origin });
  const r = (await perform("A", "sync")).rides[0];
  assert.equal(r.person!.name, "Jignesh Patel");
  assert.equal(r.position!.lat, origin.lat);
  assert(r.pin?.length === 4);
  await assert.rejects(perform("A", "arrive", { id }));
  await perform("D", "arrive", { id });
  await assert.rejects(perform("D", "start", { id, pin: "0000" }));
  assert.equal(
    (await perform("D", "start", { id, pin: r.pin })).jobs[0].status,
    "In progress",
  );
  await assert.rejects(perform("A", "cancel", { id }));
  await assert.rejects(perform("B", "complete", { id }));
  assert.equal(
    (await perform("D", "complete", { id })).jobs[0].status,
    "Completed",
  );
  assert(!(await perform("A", "sync")).rides[0].position);
});
test("Only a rider can rate their completed ride", async () => {
  await assert.rejects(
    perform("B", "review", { id, rating: 5, review: "Wrong rider" }),
  );
  assert.equal(
    (await perform("A", "review", { id, rating: 4, review: "Smooth ride" }))
      .rides[0].rating,
    4,
  );
});
test("Outstation scheduling, operator assignment and cancellation", async () => {
  const destination = highlights[1];
  const r = (
    await perform("B", "book", {
      ...request,
      destination,
      payment: "UPI",
      amount: price(vehicle(vehicleId), lengthKm(origin, destination)),
      pickup: Date.now() + 3600000,
    })
  ).rides[0];
  assert.equal(r.amount, 1390);
  await perform("admin", "accept", { id: r.id, driverId: "D" });
  assert.equal(
    (await perform("B", "cancel", { id: r.id })).rides[0].status,
    "Cancelled",
  );
});
test("Rider support and operator replies", async () => {
  const t = (
    await perform("A", "support", {
      message: "Need help with the pickup point",
    })
  ).tickets[0];
  await assert.rejects(perform("B", "reply", { id: t.id, reply: "Test" }));
  await perform("admin", "reply", {
    id: t.id,
    reply: "Please use the main gate.",
  });
  assert.equal(
    (await perform("A", "sync")).tickets[0].reply,
    "Please use the main gate.",
  );
});
test("Unclaimed requests expire", async () => {
  const r = (await perform("C", "book", request)).rides[0];
  sql
    .prepare("UPDATE rides SET pickup=? WHERE id=?")
    .run(Date.now() - 31 * 60000, r.id);
  await assert.rejects(perform("D", "accept", { id: r.id }));
  assert.equal((await perform("C", "sync")).rides[0].status, "Expired");
});
