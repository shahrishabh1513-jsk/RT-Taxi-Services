import type { Database } from "./database";
import { road } from "./road";
import { z } from "zod";
import {
  canonical,
  km,
  lengthKm,
  price,
  vehicle,
  emptyFeed,
} from "../Shared/taxi";
import type { Driver, Place, Feed } from "../Shared/taxi";
export type Identity = {
  userId: string;
  email: string;
  fullName: string | null;
};
export class Rejected extends Error {}
function check(value: unknown, message: string): asserts value {
  if (!value) throw new Rejected(message);
}
const label = z.string().trim().min(2).max(70);
const mobile = z.string().regex(/^[6-9]\d{9}$/);
const point = z.object({
  name: z.string().trim().min(1).max(100),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});
const readPoint = (raw: unknown): Place => {
  const p = point.parse(raw);
  try {
    return canonical(p);
  } catch {
    throw new Rejected(
      "Choose a point within Vadodara or a listed destination.",
    );
  }
};
const rideId = () =>
  crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
function clean(row: Record<string, any>, role: string) {
  const {
    pin,
    tries,
    rider,
    driver,
    origin,
    destination,
    position,
    person,
    ...data
  } = row;
  return {
    ...data,
    origin: JSON.parse(origin),
    destination: JSON.parse(destination),
    person: person ? JSON.parse(person) : null,
    position: position ? JSON.parse(position) : null,
    ...(role === "rider" && ["Arrived", "Confirmed"].includes(data.status)
      ? { pin }
      : {}),
  };
}
const delay = 30 * 60000;
export async function dispatch(
  db: Database,
  user: Identity,
  operator: boolean,
  payload: unknown,
  router?: string,
): Promise<Feed> {
  const body = z
    .object({ action: z.string(), id: z.string().max(200).optional() })
    .passthrough()
    .parse(payload);
  const { action, id = "" } = body;
  const uid = user.userId;
  const now = Date.now();
  const stmt = (sql: string, ...args: unknown[]) =>
    db.prepare(sql).bind(...args);
  const first = <T = any>(sql: string, ...args: unknown[]) =>
    stmt(sql, ...args).first<T>();
  const all = async (sql: string, ...args: unknown[]) =>
    (await stmt(sql, ...args).all<any>()).results;
  const update = async (sql: string, ...args: unknown[]) => {
    const r = await stmt(sql, ...args).run();
    check(
      r.meta.changes,
      "This request changed or is unavailable. Please refresh and try again.",
    );
  };
  const myDriver = await first<Driver>("SELECT * FROM drivers WHERE id=?", uid);
  if (action === "profile") {
    const { name, phone } = z
      .object({ name: label, phone: mobile })
      .parse(body);
    const saved = JSON.stringify(
      z.array(point).max(8).parse(body.saved).map(readPoint),
    );
    await update(
      "INSERT INTO people(id,name,phone,saved) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,phone=excluded.phone,saved=excluded.saved",
      uid,
      name,
      phone,
      saved,
    );
  } else if (action === "book") {
    const b = z
      .object({
        vehicle: label,
        name: label,
        phone: mobile,
        notes: z.string().trim().max(240),
        payment: z.enum(["Cash", "UPI"]),
        pickup: z.number().int().nonnegative(),
        amount: z.number().int(),
      })
      .parse(body);
    const a = readPoint(body.origin),
      d = readPoint(body.destination);
    check(
      !(a.trip && d.trip) && km(a, d) > 0.1,
      "Choose two different stops with at least one in Vadodara.",
    );
    const v = vehicle(b.vehicle);
    check(
      v && (!(a.trip || d.trip) || v.seats >= 4),
      "Select a vehicle that serves this route.",
    );
    check(
      !b.pickup ||
        (b.pickup > now + 4 * 60000 && b.pickup <= now + 30 * 86400000),
      "Schedule your ride 5 minutes to 30 days ahead.",
    );
    const route = await road(router, a, d);
    const distance = route?.distance ?? lengthKm(a, d),
      amount = price(v, distance);
    check(
      b.amount === amount,
      "Your estimate changed. Please check the fare again.",
    );
    const code = String(
      1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000),
    );
    const at = b.pickup || now;
    const insert = stmt(
      `INSERT INTO rides(id,rider,name,phone,origin,destination,notes,vehicle,pickup,km,amount,payment,status,created,updated,pin)
  SELECT ?,?,?,?,?,?,?,?,?,?,?,?,'Requested',?,?,? WHERE NOT EXISTS
  (SELECT 1 FROM rides WHERE rider=? AND ((status='Requested' AND pickup>?) OR status IN ('Confirmed','Arrived','In progress')) AND ABS(pickup-?)<1800000)
  AND (SELECT COUNT(*) FROM rides WHERE rider=? AND created>?)<8`,
      rideId(),
      uid,
      b.name,
      b.phone,
      JSON.stringify(a),
      JSON.stringify(d),
      b.notes,
      v.id,
      at,
      distance,
      amount,
      b.payment,
      now,
      now,
      code,
      uid,
      now - delay,
      at,
      uid,
      now - 3600000,
    );
    const r = await insert.run();
    check(
      r.meta.changes,
      "You have a nearby booking time or too many recent requests. Check My rides first.",
    );
    await stmt(
      "INSERT INTO people(id,name,phone) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING",
      uid,
      b.name,
      b.phone,
    ).run();
  } else if (action === "apply") {
    check(
      !myDriver || myDriver.state === "Declined",
      "You already have a driver application.",
    );
    const {
      name,
      phone,
      plate,
      model,
      vehicle: v,
    } = z
      .object({
        name: label,
        phone: mobile,
        plate: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/),
        model: label,
        vehicle: label,
      })
      .parse(body);
    check(vehicle(v), "Choose a vehicle.");
    await update(
      "INSERT INTO drivers VALUES(?,?,?,?,?,?,'Pending',?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,phone=excluded.phone,vehicle=excluded.vehicle,model=excluded.model,plate=excluded.plate,state='Pending',created=excluded.created WHERE drivers.state='Declined'",
      uid,
      name,
      phone,
      v,
      model,
      plate,
      now,
    );
  } else if (action === "driver") {
    check(operator, "Operator access required.");
    const state = z.enum(["Approved", "Declined"]).parse(body.state);
    await update(
      "UPDATE drivers SET state=? WHERE id=? AND NOT EXISTS(SELECT 1 FROM rides WHERE driver=? AND status IN ('Confirmed','Arrived','In progress'))",
      state,
      id,
      id,
    );
  } else if (action === "accept") {
    const driverId =
      operator && typeof body.driverId === "string" ? body.driverId : uid;
    const d = await first<Driver>(
      "SELECT * FROM drivers WHERE id=? AND state='Approved'",
      driverId,
    );
    check(d, "An approved driver is required.");
    const info = JSON.stringify({
      name: d.name,
      phone: d.phone,
      model: d.model,
      vehicle: d.vehicle,
      plate: d.plate,
    });
    await update(
      `UPDATE rides SET driver=?,person=?,status='Confirmed',updated=? WHERE id=? AND status='Requested' AND rider<>?
   AND vehicle=? AND pickup>? AND EXISTS(SELECT 1 FROM drivers WHERE id=? AND state='Approved')
   AND NOT EXISTS(SELECT 1 FROM rides other WHERE other.driver=? AND other.status IN ('Confirmed','Arrived','In progress'))`,
      d.id,
      info,
      now,
      id,
      d.id,
      d.vehicle,
      now - delay,
      d.id,
      d.id,
    );
  } else if (action === "cancel") {
    await update(
      "UPDATE rides SET status='Cancelled',updated=?,position=NULL WHERE id=? AND (rider=? OR driver=? OR ?=1) AND status IN ('Requested','Confirmed','Arrived')",
      now,
      id,
      uid,
      uid,
      +operator,
    );
  } else if (action === "arrive") {
    await update(
      "UPDATE rides SET status='Arrived',updated=? WHERE id=? AND driver=? AND status='Confirmed'",
      now,
      id,
      uid,
    );
  } else if (action === "start") {
    const pin = z
      .string()
      .regex(/^\d{4}$/)
      .parse(body.pin);
    const res = await stmt(
      "UPDATE rides SET status=CASE WHEN pin=? THEN 'In progress' ELSE status END,tries=tries+1,updated=? WHERE id=? AND driver=? AND status='Arrived' AND (tries<5 OR updated<?) RETURNING status",
      pin,
      now,
      id,
      uid,
      now - 300000,
    ).first<{ status: string }>();
    check(res, "Check ride status or try again in five minutes.");
    check(
      res.status === "In progress",
      "Incorrect ride PIN. Ask the rider to check My rides.",
    );
  } else if (action === "complete") {
    await update(
      "UPDATE rides SET status='Completed',updated=?,position=NULL WHERE id=? AND driver=? AND status='In progress'",
      now,
      id,
      uid,
    );
  } else if (action === "location") {
    const p = body.position ? point.parse(body.position) : null;
    await update(
      "UPDATE rides SET position=? WHERE id=? AND driver=? AND status IN ('Confirmed','Arrived','In progress')",
      p ? JSON.stringify({ ...p, at: now }) : null,
      id,
      uid,
    );
  } else if (action === "review") {
    const r = z
      .object({
        rating: z.number().int().min(1).max(5),
        review: z.string().trim().max(600),
      })
      .parse(body);
    await update(
      "UPDATE rides SET rating=?,review=? WHERE id=? AND rider=? AND status='Completed'",
      r.rating,
      r.review,
      id,
      uid,
    );
  } else if (action === "support") {
    const message = z.string().trim().min(8).max(1000).parse(body.message);
    await update(
      "INSERT INTO tickets(id,rider,message,created) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM tickets WHERE rider=? AND created>?)<6",
      rideId(),
      uid,
      message,
      now,
      uid,
      now - 3600000,
    );
  } else if (action === "reply") {
    check(operator, "Operator access required.");
    await update(
      "UPDATE tickets SET reply=? WHERE id=?",
      z.string().trim().min(2).max(1000).parse(body.reply),
      id,
    );
  } else check(action === "sync", "Unknown request.");
  const me = await first("SELECT * FROM people WHERE id=?", uid);
  const driver =
    action === "apply" || action === "driver"
      ? await first("SELECT * FROM drivers WHERE id=?", uid)
      : myDriver;
  const feed = { ...emptyFeed };
  feed.account = {
    name: me?.name || user.fullName || "",
    phone: me?.phone || "",
    saved: JSON.parse(me?.saved || "[]"),
    email: user.email,
    operator,
    driver,
  };
  const list = async (role: string, filter: string, ...args: unknown[]) => {
    const rows = await all(
      "SELECT * FROM rides WHERE " +
        filter +
        " ORDER BY created DESC LIMIT 150",
      ...args,
    );
    return rows.map((r) =>
      clean(
        r.status === "Requested" && r.pickup < now - delay
          ? { ...r, status: "Expired" }
          : r,
        role,
      ),
    ) as Feed["rides"];
  };
  feed.rides = await list("rider", "rider=?", uid);
  feed.tickets = await all(
    "SELECT id,message,reply,created FROM tickets WHERE rider=? ORDER BY created DESC LIMIT 40",
    uid,
  );
  if (driver?.state === "Approved") {
    feed.jobs = await list("driver", "driver=?", uid);
    const open = await all(
      "SELECT id,origin,destination,pickup,vehicle,amount,km,status,created FROM rides WHERE status='Requested' AND vehicle=? AND rider<>? AND pickup>? ORDER BY pickup LIMIT 50",
      driver.vehicle,
      uid,
      now - delay,
    );
    const rough = (s: string) => {
      const p = JSON.parse(s);
      return { name: p.name.includes(" · ") ? "Vadodara area" : p.name };
    };
    feed.available = open.map((r) => ({
      ...r,
      origin: rough(r.origin),
      destination: rough(r.destination),
    }));
  }
  if (operator) {
    feed.drivers = await all(
      "SELECT * FROM drivers ORDER BY created DESC LIMIT 500",
    );
    feed.queue = await list(
      "admin",
      "status IN ('Confirmed','Arrived','In progress') OR (status='Requested' AND pickup>?)",
      now - delay,
    );
    feed.inbox = await all(
      "SELECT id,message,reply,created FROM tickets ORDER BY created DESC LIMIT 100",
    );
  }
  return feed;
}
