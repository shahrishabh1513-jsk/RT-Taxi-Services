// Frontend-only client walkthrough. The production bundle discards this module.
// The store never calls the network or writes to a server or browser storage.
import {
  active,
  emptyFeed,
  fleet,
  lengthKm,
  places,
  price,
  vehicle,
  highlights,
} from "../Shared/taxi";
import type { Driver, Feed, Place, Ride, Ticket } from "../Shared/taxi";

export function createReviewSession() {
  const names = [
    "Yash Trivedi",
    "Kiran Solanki",
    "Ravi Shah",
    "Nilesh Patel",
    "Imran Sheikh",
    "Mehul Desai",
  ];
  const cars = [
    "Commuter bike",
    "Auto rickshaw",
    "Wagon R",
    "Dzire",
    "Ertiga",
    "Traveller",
  ];
  const people: Driver[] = fleet.map((f, i) => ({
    id: "sample-" + i,
    name: names[i],
    phone: "",
    model: cars[i],
    plate: "GJ 06 • " + f.name.toUpperCase(),
    vehicle: f.id,
    state: "Approved",
  }));
  people.push({
    id: "pending",
    name: "Asha Parmar",
    phone: "",
    model: "Aura",
    plate: "GJ 06 • NEW",
    vehicle: "sedan",
    state: "Pending",
  });
  let next = 1;
  let tickets: Ticket[] = [];
  let account = {
    name: "Guest rider",
    phone: "",
    email: "Client preview",
    saved: [places[0], places[1]],
    operator: true,
  };
  function ride(
    origin: Place,
    destination: Place,
    v: string,
    pickup: number,
    notes: string,
    payment: string,
  ): Ride {
    const distance = lengthKm(origin, destination);
    return {
      id: "PLAN-" + next++,
      name: account.name,
      phone: "",
      origin,
      destination,
      vehicle: v,
      km: distance,
      amount: price(vehicle(v), distance),
      status: "Requested",
      created: Date.now(),
      updated: Date.now(),
      pickup,
      notes,
      payment,
      rating: null,
      review: "",
      person: null,
    };
  }
  const past = ride(
    places[0],
    highlights[2],
    "sedan",
    Date.now() - 86400000,
    "",
    "Cash",
  );
  past.status = "Completed";
  past.person = people[3];
  const rides = [past];
  function snapshot(): Feed {
    const queue = rides.filter((r) => active(r.status));
    const available = rides.filter((r) => r.status === "Requested");
    const jobs = rides.filter((r) => r.person && r.status !== "Cancelled");
    const assigned = jobs.find((r) => active(r.status));
    const driver =
      assigned?.person ||
      people.find(
        (d) => d.vehicle === available[0]?.vehicle && d.state === "Approved",
      ) ||
      people.find((d) => d.state === "Approved");
    return {
      ...emptyFeed,
      account: { ...account, driver },
      rides: [...rides],
      jobs,
      available,
      drivers: [...people],
      queue,
      tickets: [...tickets],
      inbox: [...tickets],
    };
  }
  return (body: Record<string, any>): Feed => {
    const id = body.id;
    const r = rides.find((r) => r.id === id);
    switch (body.action) {
      case "guest":
      case "sync":
        break;
      case "profile":
        account = {
          ...account,
          name: body.name?.trim() || "Guest rider",
          phone: body.phone || "",
          saved: body.saved,
        };
        break;
      case "book": {
        if (rides.some((x) => active(x.status)))
          throw Error("Finish or cancel your open trip in My rides first.");
        rides.unshift(
          ride(
            body.origin,
            body.destination,
            body.vehicle,
            body.pickup || Date.now(),
            body.notes || "",
            body.payment,
          ),
        );
        break;
      }
      case "accept": {
        const driver = people.find(
          (d) =>
            d.vehicle === r?.vehicle &&
            d.state === "Approved" &&
            (!body.driverId || body.driverId === d.id),
        );
        if (!driver || !r || r.status !== "Requested")
          throw Error("Approve a matching driver in Operations first.");
        r.person = { ...driver };
        r.status = "Confirmed";
        r.pin = "4826";
        break;
      }
      case "arrive":
        if (r?.status !== "Confirmed") throw Error("Accept the ride first.");
        r.status = "Arrived";
        break;
      case "start":
        if (r?.status !== "Arrived" || body.pin !== r.pin)
          throw Error("Enter the four-digit example PIN shown here.");
        r.status = "In progress";
        delete r.pin;
        break;
      case "complete":
        if (r?.status !== "In progress") throw Error("Start the trip first.");
        r.status = "Completed";
        break;
      case "cancel":
        if (r && ["Requested", "Confirmed", "Arrived"].includes(r.status)) {
          r.status = "Cancelled";
          delete r.pin;
        }
        break;
      case "review":
        if (r?.status !== "Completed")
          throw Error("Only completed rides can be rated.");
        r.rating = body.rating;
        r.review = body.review;
        break;
      case "support":
        tickets.unshift({
          id: "NOTE-" + next++,
          message: body.message,
          reply: "",
          created: Date.now(),
        });
        break;
      case "reply": {
        const ticket = tickets.find((t) => t.id === id);
        if (ticket) ticket.reply = body.reply;
        break;
      }
      case "driver": {
        const d = people.find((x) => x.id === id);
        if (rides.some((x) => active(x.status) && x.person?.id === id))
          throw Error("Finish this driver’s current trip first.");
        if (d) d.state = body.state;
        break;
      }
      case "apply":
        people.push({
          id: "sample-" + next++ + "-application",
          name: body.name,
          vehicle: body.vehicle,
          model: body.model,
          plate: body.plate,
          state: "Pending",
          phone: "",
        });
        break;
      default:
        throw Error("This feature needs the connected service.");
    }
    return snapshot();
  };
}
let current: ReturnType<typeof createReviewSession> | undefined;
export function reviewAction(body: Record<string, unknown>): Feed {
  if (body.action === "logout") {
    current = undefined;
    return emptyFeed;
  }
  if (body.action === "sync" && !current) return emptyFeed;
  current ??= createReviewSession();
  return current(body);
}
