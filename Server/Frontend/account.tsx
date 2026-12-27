import { pathTo, asset } from "./paths";
("use client");
import { useState, useEffect, useRef } from "react";
import {
  Star,
  Phone,
  LogOut,
  MapPin,
  Trash2,
  Heart,
  RefreshCw,
  Navigation,
  Printer,
  CarFront,
  MessageSquare,
  Check,
  LocateFixed,
} from "lucide-react";
import {
  vehicle,
  fleet,
  when,
  money,
  active,
  directions,
  point,
} from "../Shared/taxi";
import type { Ride, Ticket, Place, Driver } from "../Shared/taxi";
import {
  useTaxi,
  Summary,
  Modal,
  PageTitle,
  Personal,
  MapView,
  LoginPrompt,
  Dropdown,
  PinInfo,
  Route,
  VehicleImage,
} from "./common";
import { StopSearch } from "./booking";

function Profile() {
  const { feed, action, go, busy, signOut, update } = useTaxi();
  const account = feed.account!;
  const [name, setName] = useState(account.name),
    [phone, setPhone] = useState(account.phone);
  const [pick, setPick] = useState(false);
  const save = (saved: Place[]) =>
    action({ action: "profile", name, phone, saved }, "Profile saved");
  return (
    <div className="two">
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault();
          save(account.saved);
        }}
      >
        <div className="row">
          <div className="avatar">
            {(account.name || account.email)[0].toUpperCase()}
          </div>
          <div>
            <h2>{account.name || "Rider profile"}</h2>
            <small>{account.email}</small>
          </div>
        </div>
        <Personal {...{ name, phone, setName, setPhone }} />
        <button className="primary" disabled={busy}>
          Save profile
        </button>
        <a
          className="soft"
          href={__REVIEW__ ? "#/" : signOut}
          target="_top"
          onClick={async (e) => {
            e.preventDefault();
            try {
              if (__REVIEW__) {
                await action({ action: "logout" });
                go("home");
                return;
              }
              const response = await fetch("/api/logout", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "X-RT-Client": "1",
                },
                body: "{}",
              });
              if (!response.ok) throw Error();
              sessionStorage.removeItem("rt-trip");
              location.replace("/");
            } catch {
              alert("Sign out failed. Try again.");
            }
          }}
        >
          <LogOut size={17} />
          {__REVIEW__ ? "Exit guest mode" : "Log out"}
        </a>
      </form>
      <div className="stack">
        <div className="panel stack">
          <h2>Saved places</h2>
          {account.saved.length === 0 && (
            <p>Save your favourite stops for faster booking.</p>
          )}
          {account.saved.map((p) => (
            <div className="between" key={p.name}>
              <button
                className="row"
                onClick={() => {
                  update({ destination: p, origin: undefined, out: !!p.trip });
                  go("book");
                }}
              >
                <Heart size={18} />
                {p.name}
              </button>
              <button
                className="iconBtn"
                aria-label={"Remove " + p.name}
                onClick={() =>
                  save(account.saved.filter((s) => s.name !== p.name))
                }
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          {account.saved.length < 8 && (
            <button className="soft" onClick={() => setPick(true)}>
              <MapPin size={18} />
              Add a place
            </button>
          )}
          {pick && (
            <Modal title="Save a place" close={() => setPick(false)}>
              <StopSearch
                select={async (p) => {
                  if (account.saved.some((s) => s.name === p.name)) {
                    setPick(false);
                    return;
                  }
                  if (!name.trim() || !/^[6-9]\d{9}$/.test(phone)) {
                    setPick(false);
                    document
                      .querySelector<HTMLFormElement>("form")
                      ?.reportValidity();
                    return;
                  }
                  setPick(false);
                  await save([...account.saved, p]);
                }}
              />
            </Modal>
          )}
        </div>
        <div className="panel links">
          <a href={pathTo("rides")}>My rides</a>
          <a href={pathTo("review")}>Review a ride</a>
          <a href={pathTo("help")}>Help &amp; support</a>
          <a href={pathTo("driver")}>Driver centre</a>
          {account.operator && <a href={pathTo("dispatch")}>Manage bookings</a>}
        </div>
      </div>
    </div>
  );
}

function Review({ r }: { r: Ride }) {
  const { action, busy, go } = useTaxi();
  const [rating, setRating] = useState(r.rating || 0),
    [review, setReview] = useState(r.review || "");
  return (
    <div className="panel stack">
      <Summary ride={r} />
      <h3>How was your ride{r.person ? " with " + r.person.name : ""}?</h3>
      <div className="stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            aria-label={n + " star" + (n === 1 ? "" : "s")}
            aria-pressed={rating === n}
            onClick={() => setRating(n)}
          >
            <Star
              size={33}
              color={rating >= n ? "#e9a000" : "#b7b7b7"}
              fill={rating >= n ? "#ffbb0c" : "none"}
            />
          </button>
        ))}
      </div>
      <label>
        Comments (optional)
        <textarea
          rows={3}
          value={review}
          onChange={(e) => setReview(e.target.value)}
          maxLength={600}
          placeholder="Tell us about pickup, comfort and service"
        />
      </label>
      <button
        className="primary"
        disabled={!rating || busy}
        onClick={async () => {
          if (
            await action(
              { action: "review", id: r.id, rating, review },
              "Thanks for reviewing your ride.",
            )
          )
            go("rides");
        }}
      >
        {r.rating ? "Update review" : "Submit review"}
      </button>
    </div>
  );
}
function ShareLocation({ r }: { r: Ride }) {
  const { action, notify } = useTaxi();
  const [sharing, setSharing] = useState(false);
  const latest = useRef(action);
  latest.current = action;
  useEffect(() => {
    if (!sharing) return;
    if (!navigator.geolocation) {
      notify("Location access is unavailable.");
      setSharing(false);
      return;
    }
    let sent = 0;
    const handle = navigator.geolocation.watchPosition(
      (pos) => {
        if (Date.now() - sent < 10000) return;
        sent = Date.now();
        latest.current({
          action: "location",
          id: r.id,
          position: {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            name: "Driver",
          },
        });
      },
      () => {
        notify("Allow GPS to share your position.");
        setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 7000, timeout: 20000 },
    );
    return () => {
      navigator.geolocation.clearWatch(handle);
    };
  }, [sharing, r.id]);
  return (
    <button
      className="soft"
      onClick={() => {
        if (sharing) action({ action: "location", id: r.id, position: null });
        setSharing(!sharing);
      }}
    >
      <LocateFixed size={18} />
      {sharing ? "Stop sharing GPS" : "Share GPS with rider"}
    </button>
  );
}
function Detail({
  r,
  mode = "rider",
}: {
  r: Ride;
  mode?: "rider" | "driver" | "dispatch";
}) {
  const { action, feed, busy, update, go } = useTaxi();
  const [cancel, setCancel] = useState(false),
    [pin, setPin] = useState(""),
    [driver, setDriver] = useState("");
  const running = active(r.status),
    job = mode === "driver",
    customer = mode === "rider";
  const available = feed.drivers.filter(
    (d) =>
      d.state === "Approved" &&
      d.vehicle === r.vehicle &&
      !feed.queue.some((trip) => trip.person?.plate === d.plate),
  );
  const send = (op: string) =>
    action(
      { action: op, id: r.id, pin, driverId: driver || undefined },
      "Ride updated",
    );
  const live =
    r.position && r.position.at > Date.now() - 120000 ? r.position : undefined;
  return (
    <article className="panel stack rideCard">
      <div className="between">
        <small>RT · {r.id}</small>
        <small>{r.payment} · Pay driver</small>
      </div>
      <Summary ride={r} />
      {__REVIEW__ && customer && running && (
        <a className="primary" href="#/driver">
          Continue as driver
        </a>
      )}
      {r.notes && <p className="notes">{r.notes}</p>}
      {r.status === "Requested" && customer && (
        <p>
          {__REVIEW__
            ? "Open the driver centre to accept this example trip."
            : "Waiting for a driver to accept. Unconfirmed requests expire 30 minutes after pickup time."}
        </p>
      )}
      {running && <MapView a={r.origin} b={r.destination} driver={live} />}
      {running && live && (
        <small>Blue marker · Driver location at {when(live.at)} IST</small>
      )}
      {r.person && !job && (
        <div className="driverInfo">
          <VehicleImage id={r.vehicle} />
          <div>
            <b>{r.person.name}</b>
            <small>
              {r.person.model} · {r.person.plate}
            </small>
          </div>
          {running && !__REVIEW__ && (
            <a
              aria-label="Call driver"
              className="iconBtn"
              href={"tel:+91" + r.person.phone}
            >
              <Phone size={18} />
            </a>
          )}
        </div>
      )}
      {!customer && (
        <div className="between">
          <b>{r.name}</b>
          {running && !__REVIEW__ && (
            <a href={"tel:+91" + r.phone} className="row">
              <Phone size={17} />
              +91 {r.phone}
            </a>
          )}
        </div>
      )}
      {customer && r.pin && (
        <div className="code">
          Ride PIN <b>{r.pin}</b>
          <small>Share this only after checking the vehicle and driver.</small>
        </div>
      )}
      {job && running && (
        <>
          <a
            className="soft"
            href={
              "https://www.google.com/maps/dir/?api=1&destination=" +
              point(r.status === "In progress" ? r.destination : r.origin)
            }
            target="_blank"
            rel="noreferrer"
          >
            <Navigation size={17} />
            Navigate to {r.status === "In progress" ? "drop" : "pickup"}
          </a>
          {!__REVIEW__ && (
            <>
              <ShareLocation r={r} />
              <small>
                Keep this page open while sharing. Location updates expire after
                two minutes.
              </small>
            </>
          )}
          {r.status === "Confirmed" && (
            <button
              className="primary"
              disabled={busy}
              onClick={() => send("arrive")}
            >
              I’ve arrived
            </button>
          )}
          {r.status === "Arrived" && (
            <>
              {__REVIEW__ && (
                <small>
                  Use the example rider PIN <b>{r.pin}</b> to start this trip.
                </small>
              )}
              <label>
                Rider’s 4-digit PIN
                <input
                  value={pin}
                  inputMode="numeric"
                  maxLength={4}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                />
              </label>
              <button
                className="primary"
                disabled={pin.length !== 4 || busy}
                onClick={() => send("start")}
              >
                Start ride
              </button>
            </>
          )}
          {r.status === "In progress" && (
            <button
              className="primary"
              disabled={busy}
              onClick={() => send("complete")}
            >
              Finish ride · {money(r.amount)} by {r.payment}
            </button>
          )}
        </>
      )}
      {mode === "dispatch" &&
        r.status === "Requested" &&
        (available.length ? (
          <>
            <Dropdown
              label="Assign an available driver"
              value={driver}
              onChange={setDriver}
              options={[
                ["", "Choose driver"],
                ...available.map((d) => [d.id, d.name + " · " + d.plate]),
              ]}
            />
            <button
              className="primary"
              disabled={busy || !driver}
              onClick={() => send("accept")}
            >
              Assign ride
            </button>
          </>
        ) : (
          <small>
            No approved {vehicle(r.vehicle).name} driver is available.
          </small>
        ))}
      {running && r.status !== "In progress" && (
        <button className="danger" onClick={() => setCancel(true)}>
          Cancel ride
        </button>
      )}
      {cancel && (
        <Modal title="Cancel this ride?" close={() => setCancel(false)}>
          <div className="stack">
            <Route a={r.origin} b={r.destination} />
            <button className="soft" onClick={() => setCancel(false)}>
              Keep ride
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={async () => {
                await send("cancel");
                setCancel(false);
              }}
            >
              Yes, cancel ride
            </button>
          </div>
        </Modal>
      )}
      {customer && !running && (
        <div className="row wrapRow">
          {r.status === "Completed" && (
            <>
              <button
                className="primary"
                onClick={() => go("review?ride=" + r.id)}
              >
                {r.rating ? r.rating + " ★ · Edit review" : "Review ride"}
              </button>
              <button
                className="iconBtn"
                aria-label="Print ride details"
                onClick={(e) => {
                  const node = e.currentTarget.closest("article")!;
                  node.classList.add("printing");
                  window.print();
                  node.classList.remove("printing");
                }}
              >
                <Printer size={18} />
              </button>
            </>
          )}
          <button
            className="soft"
            onClick={() => {
              update({
                origin: r.origin,
                destination: r.destination,
                later: "",
                notes: r.notes,
                payment: r.payment,
                vehicle: r.vehicle,
                out: !!(r.origin.trip || r.destination.trip),
              });
              go("book");
            }}
          >
            Book again
          </button>
        </div>
      )}
    </article>
  );
}
function Rides({ review = false }: { review?: boolean }) {
  const { feed, page, go, busy, action } = useTaxi();
  const [filter, setFilter] = useState("All");
  const selected = page.split("?ride=")[1];
  const finished = feed.rides.filter((r) => r.status === "Completed");
  if (review)
    return finished.length ? (
      <div className="grid2">
        {finished
          .filter((r) => !selected || r.id === selected)
          .map((r) => (
            <Review key={r.id} r={r} />
          ))}
        {selected && (
          <div>
            <button className="soft" onClick={() => go("review")}>
              All completed rides
            </button>
          </div>
        )}
      </div>
    ) : (
      <Empty message="Complete a ride to leave your first review." />
    );
  const list = feed.rides.filter(
    (r) =>
      filter === "All" ||
      (filter === "Active" ? active(r.status) : !active(r.status)),
  );
  return (
    <>
      <div className="between tabWrap">
        <div className="pills">
          {["All", "Active", "Past"].map((i) => (
            <button
              key={i}
              onClick={() => setFilter(i)}
              className={i === filter ? "active" : ""}
            >
              {i}
            </button>
          ))}
        </div>
        <button
          className="iconBtn"
          aria-label="Refresh rides"
          disabled={busy}
          onClick={() => action({ action: "sync" }, "Rides updated")}
        >
          <RefreshCw size={18} />
        </button>
      </div>
      {list.length ? (
        <div className="grid2">
          {list.map((r) => (
            <Detail key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <Empty
          message={
            filter === "All"
              ? "Your ride history will appear here."
              : "No rides in this category."
          }
        />
      )}
    </>
  );
}
function Empty({ message }: { message: string }) {
  return (
    <div className="panel center login">
      <div className="emblem">
        <CarFront size={30} />
      </div>
      <p>{message}</p>
      <a href={pathTo("book")} className="primary">
        Book a ride
      </a>
    </div>
  );
}
function Drive() {
  const { feed, action, busy } = useTaxi();
  const account = feed.account!,
    driver = account.driver;
  const [name, setName] = useState(account.name),
    [phone, setPhone] = useState(account.phone),
    [model, setModel] = useState(""),
    [plate, setPlate] = useState(""),
    [v, setV] = useState("sedan");
  if (driver?.state === "Pending")
    return (
      <div className="panel">
        <h2>Application received</h2>
        <p>
          {driver.name}, your {driver.model} is awaiting operator approval.
          Check this page for updates.
        </p>
      </div>
    );
  if (driver?.state !== "Approved")
    return (
      <div className="two">
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            action(
              { action: "apply", name, phone, vehicle: v, plate, model },
              "Application submitted",
            );
          }}
        >
          <h2>Drive with RT Taxi</h2>
          {driver && (
            <p>
              Your last application was declined. Check your details before
              resubmitting.
            </p>
          )}
          <Personal {...{ name, phone, setName, setPhone }} />
          <Dropdown
            label="Vehicle category"
            value={v}
            onChange={setV}
            options={fleet.map((x) => [x.id, x.name])}
          />
          <label>
            Make and model
            <input
              required
              minLength={2}
              maxLength={70}
              placeholder="Maruti Suzuki Dzire"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            />
          </label>
          <label>
            Registration number
            <input
              required
              pattern="[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}"
              placeholder="GJ06AB1234"
              value={plate}
              maxLength={11}
              onChange={(e) =>
                setPlate(
                  e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(),
                )
              }
            />
          </label>
          <button className="primary" disabled={busy}>
            Apply to drive
          </button>
        </form>
        <div className="panel stack">
          <VehicleImage id={v} />
          <h2>What riders will see</h2>
          <p>
            Use your full name, for example Jignesh Patel or Alpesh Rathod.
            After assignment, your rider sees your name, mobile number, vehicle
            and registration.
          </p>
          <p>
            The local operator must check your documents and approve your
            vehicle before you can accept a ride.
          </p>
        </div>
      </div>
    );
  const live = feed.jobs.find((r) => active(r.status));
  return (
    <div className="stack">
      <p>
        {driver.name} · {driver.model} · {driver.plate}
      </p>
      {live ? (
        <Detail mode="driver" key={live.id} r={live} />
      ) : (
        <>
          <h2>Open requests</h2>
          {!feed.available.length && (
            <p>
              No new {vehicle(driver.vehicle).name} requests.{" "}
              {__REVIEW__
                ? "Choose Take a tour to try a station pickup."
                : "This page refreshes automatically."}
            </p>
          )}
          <div className="grid2">
            {feed.available.map((r) => (
              <div className="panel stack" key={r.id}>
                <Summary ride={r} />
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    action({ action: "accept", id: r.id }, "Ride accepted")
                  }
                >
                  Accept ride
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      {__REVIEW__ && (
        <a href="#/review" className="textLink">
          Review a completed ride as the rider
        </a>
      )}
      <h2>Past jobs</h2>
      <div className="grid2">
        {feed.jobs
          .filter((r) => !active(r.status))
          .map((r) => (
            <Detail key={r.id} r={r} mode="driver" />
          ))}
      </div>
    </div>
  );
}
function SupportTicket({
  t,
  operator = false,
}: {
  t: Ticket;
  operator?: boolean;
}) {
  const { action, busy } = useTaxi();
  const [reply, setReply] = useState(t.reply || "");
  return (
    <div className="panel stack">
      <small>
        #{t.id} · {when(t.created)}
      </small>
      <p className="notes">{t.message}</p>
      {t.reply ? (
        <div className="code notes">{t.reply}</div>
      ) : operator ? (
        <>
          <textarea
            aria-label="Reply"
            maxLength={1000}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
          <button
            disabled={busy || reply.trim().length < 2}
            className="primary"
            onClick={() =>
              action({ action: "reply", reply, id: t.id }, "Reply saved")
            }
          >
            Reply
          </button>
        </>
      ) : (
        <small>Awaiting reply</small>
      )}
    </div>
  );
}
function Dispatch() {
  const { feed, action, busy } = useTaxi();
  const [tab, setTab] = useState("Requests");
  if (!feed.account?.operator)
    return <p>Only the designated operator can open this page.</p>;
  return (
    <div className="stack">
      <div className="pills">
        {["Requests", "Drivers", "Support"].map((v) => (
          <button
            key={v}
            className={tab === v ? "active" : ""}
            onClick={() => setTab(v)}
          >
            {v}
          </button>
        ))}
      </div>
      {tab === "Requests" ? (
        feed.queue.length ? (
          <div className="grid2">
            {feed.queue.map((r) => (
              <Detail key={r.id} mode="dispatch" r={r} />
            ))}
          </div>
        ) : (
          <p>No active rides.</p>
        )
      ) : tab === "Drivers" ? (
        <>
          <p>
            Check identity, licence, registration, permits and insurance before
            approving a driver.
          </p>
          {!feed.drivers.length && (
            <p>Applications from the driver centre appear here.</p>
          )}
          <div className="grid2">
            {feed.drivers.map((d) => (
              <div className="panel stack" key={d.id}>
                <div className="between">
                  <b>{d.name}</b>
                  <span className="status">{d.state}</span>
                </div>
                <p>
                  {vehicle(d.vehicle).name} · {d.model} · {d.plate}
                </p>
                {!__REVIEW__ && <a href={"tel:+91" + d.phone}>+91 {d.phone}</a>}
                <div className="row">
                  {d.state !== "Approved" && (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() =>
                        action(
                          { action: "driver", id: d.id, state: "Approved" },
                          "Driver approved",
                        )
                      }
                    >
                      Approve
                    </button>
                  )}
                  {d.state !== "Declined" && (
                    <button
                      className="danger"
                      disabled={busy}
                      onClick={() =>
                        action(
                          { action: "driver", id: d.id, state: "Declined" },
                          "Driver access removed",
                        )
                      }
                    >
                      {d.state === "Approved" ? "Suspend" : "Decline"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : feed.inbox.length ? (
        <div className="grid2">
          {feed.inbox.map((t) => (
            <SupportTicket t={t} operator key={t.id} />
          ))}
        </div>
      ) : (
        <p>No support requests.</p>
      )}
    </div>
  );
}
export function HelpForm() {
  const { feed, action, busy } = useTaxi();
  const [message, setMessage] = useState("");
  return (
    <div className="stack">
      <form
        className="panel stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await action(
              { action: "support", message },
              "Request saved. Check this page for replies.",
            )
          )
            setMessage("");
        }}
      >
        <h2>Contact support</h2>
        <label>
          How can we help?
          <textarea
            rows={4}
            placeholder="Include the ride ID if you have one."
            minLength={8}
            maxLength={1000}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </label>
        <small>
          Replies appear here in your account. This inbox is not monitored for
          emergencies.
        </small>
        {feed.account ? (
          <button disabled={busy} className="primary">
            Send request
          </button>
        ) : (
          <a href={pathTo("login")} className="primary">
            Log in to contact support
          </a>
        )}
      </form>
      {feed.tickets.map((t) => (
        <SupportTicket key={t.id} t={t} />
      ))}
    </div>
  );
}
export function AccountPage({ type }: { type: string }) {
  const { feed } = useTaxi();
  const title = (
    {
      profile: "My profile",
      rides: "My rides",
      review: "Review a ride",
      driver: "Driver centre",
      dispatch: "Operations",
      login: "My profile",
    } as Record<string, string>
  )[type];
  return (
    <main className="wrap inner">
      {feed.account ? (
        <>
          <PageTitle
            title={title}
            sub={
              __REVIEW__
                ? "Example data stays in this tab. Reload to reset."
                : undefined
            }
          />
          {type === "rides" || type === "review" ? (
            <Rides review={type === "review"} />
          ) : type === "driver" ? (
            <Drive />
          ) : type === "dispatch" ? (
            <Dispatch />
          ) : (
            <Profile />
          )}
        </>
      ) : (
        <LoginPrompt />
      )}
    </main>
  );
}
