"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownUp,
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  Clock3,
  MapPin,
  LocateFixed,
  MapPinned,
  MountainSnow,
  Search,
  X,
  Wallet,
  Smartphone,
  Navigation,
  TrainFront,
  Plane,
  Heart,
} from "lucide-react";
import type { Line } from "../Backend/road";
import {
  fleet,
  highlights,
  places,
  match,
  km,
  price,
  vehicle,
  when,
  ist,
  stamp,
  lengthKm,
  validPin,
  point,
  money,
} from "../Shared/taxi";
import type { Place, Trip } from "../Shared/taxi";
import {
  useTaxi,
  Modal,
  MapView,
  VehicleImage,
  PageTitle,
  Personal,
  LoginPrompt,
  Seats,
} from "./common";
export function StopSearch({
  select,
  nearby = false,
  far = false,
  saved = [],
  initial = "",
  placeholder = "Search Vadodara",
  close,
}: {
  select: (p: Place) => void;
  nearby?: boolean;
  far?: boolean;
  saved?: Place[];
  initial?: string;
  placeholder?: string;
  close?: () => void;
}) {
  const [search, setSearch] = useState(initial);
  const filtered = [...saved, ...places].filter(
    (p) => (!nearby || !p.trip) && (!far || p.trip) && match(p, search),
  );
  const [selected, setSelected] = useState(-1);
  return (
    <div className="stopSearch">
      <div className="inputFlex">
        <Search size={19} />
        <input
          autoFocus
          value={search}
          aria-label={placeholder}
          placeholder={placeholder}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelected(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSelected((i) => Math.min(i + 1, filtered.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSelected((i) => Math.max(0, i - 1));
            }
            if (e.key === "Enter" && filtered.length) {
              e.preventDefault();
              select(filtered[Math.max(selected, 0)]);
            }
            if (e.key === "Escape") close?.();
          }}
        />
        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setSearch("")}
          >
            <X size={16} />
          </button>
        )}
      </div>
      <div className="list">
        {filtered.length === 0 ? (
          <p>Try a nearby landmark or neighbourhood.</p>
        ) : (
          filtered.slice(0, 100).map((p, i) => (
            <button
              type="button"
              key={p.name + i}
              className={"result " + (selected === i ? "highlight" : "")}
              ref={(n) => {
                if (n && selected === i) n.scrollIntoView({ block: "nearest" });
              }}
              onClick={() => select(p)}
            >
              <MapPin size={17} />
              <div>
                <b>{p.name}</b>
                <small>{saved.includes(p) ? "Saved place" : p.area}</small>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
export function RideForm({ home = false }: { home?: boolean }) {
  const { trip: t, update, feed, go, notify } = useTaxi();
  const [open, setOpen] = useState<"origin" | "destination" | null>(null);
  const [q, setQ] = useState("");
  const [schedule, setSchedule] = useState(false);
  const [minute, setMinute] = useState("");
  const [pin, setPin] = useState<Place>();
  const [pinName, setPinName] = useState("");
  const [map, setMap] = useState(false);
  const [locating, setLocating] = useState(false);
  const [msg, setMsg] = useState("");
  const wrapper = useRef<HTMLDivElement>(null);
  const inputA = useRef<HTMLInputElement>(null),
    inputB = useRef<HTMLInputElement>(null);
  const [index, setIndex] = useState(-1);
  const other = open === "origin" ? t.destination : t.origin;
  const far = !!(t.out && open === "destination" && !t.origin?.trip);
  const saved = feed.account?.saved || [];
  const results = [
    ...saved,
    ...(far ? highlights.filter((p) => p.trip) : []),
    ...places,
  ]
    .filter(
      (p, i, all) =>
        all.findIndex((x) => x.name === p.name) === i &&
        (!other?.trip || !p.trip) &&
        (!far || p.trip) &&
        match(p, q),
    )
    .slice(0, 9);
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!wrapper.current?.contains(e.target as Node)) {
        setOpen(null);
        setQ("");
      }
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  function focus(k: "origin" | "destination") {
    setOpen(k);
    setQ("");
    setIndex(-1);
    setMsg("");
  }
  function choose(p: Place, k = open) {
    if (!k) return;
    const rest = k === "origin" ? t.destination : t.origin;
    if (rest && km(rest, p) < 0.1) {
      setMsg("Choose two different stops.");
      setOpen(null);
      return;
    }
    const out = !!(rest?.trip || p.trip || (k === "origin" && !rest && t.out));
    update({
      [k]: p,
      out,
      vehicle:
        out && t.vehicle && vehicle(t.vehicle).seats < 4 ? "" : t.vehicle,
    });
    setMsg("");
    setOpen(null);
    setQ("");
    setMap(false);
    if (k === "origin" && !t.destination)
      setTimeout(() => inputB.current?.focus(), 80);
  }
  function locate() {
    if (!navigator.geolocation) {
      notify("Location access is unavailable. Search for a landmark.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const p = {
          name: "Current location",
          lat: coords.latitude,
          lon: coords.longitude,
        };
        if (!validPin(p)) {
          setMsg("Your location is outside Vadodara. Choose a listed stop.");
          setOpen(null);
          return;
        }
        choose({ ...p, name: "GPS · " + point(p) }, "origin");
      },
      () => {
        setLocating(false);
        setOpen(null);
        setMsg("Allow location access or enter a pickup manually.");
      },
      { enableHighAccuracy: true, timeout: 9000 },
    );
  }
  function field(k: "origin" | "destination") {
    const isA = k === "origin",
      value = t[k],
      active = k === open;
    const hint = isA
      ? "Enter pickup location"
      : t.out && !t.origin?.trip
        ? "Choose a getaway"
        : "Enter drop location";
    return (
      <div className={"placeField " + (active ? "focused" : "")}>
        <i className={"dot " + (isA ? "green" : "red")} />
        <input
          ref={isA ? inputA : inputB}
          autoComplete="off"
          role="combobox"
          aria-expanded={active && !map}
          aria-controls={"options-" + k}
          aria-label={isA ? "Pickup location" : "Drop location"}
          value={active ? q : value?.name || ""}
          placeholder={active && value ? value.name : hint}
          onFocus={() => focus(k)}
          onClick={() => {
            if (!active) focus(k);
          }}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(k);
            setIndex(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" || e.key === "Tab") {
              setOpen(null);
              setQ("");
              return;
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setIndex((i) =>
                Math.max(
                  0,
                  Math.min(
                    results.length - 1,
                    i + (e.key === "ArrowDown" ? 1 : -1),
                  ),
                ),
              );
            }
            if (e.key === "Enter") {
              e.preventDefault();
              if (results.length) choose(results[Math.max(index, 0)]);
            }
          }}
        />
        {value ? (
          <button
            className="clear"
            type="button"
            aria-label={"Clear " + k}
            onClick={() => {
              update({ [k]: undefined });
              setOpen(null);
              setQ("");
            }}
          >
            <X size={17} />
          </button>
        ) : (
          isA && (
            <button
              className="locate"
              type="button"
              aria-label="Use current location"
              title="Use current location"
              disabled={locating}
              onClick={locate}
            >
              <LocateFixed className={locating ? "spin" : ""} size={21} />
            </button>
          )
        )}
        {active && !map && (
          <div className="suggest" id={"options-" + k} role="listbox">
            {!far && (
              <div className="searchOptions">
                {isA && (
                  <button type="button" onClick={locate}>
                    <Navigation size={16} />
                    Use GPS
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPin(undefined);
                    setPinName(q);
                    setMap(true);
                  }}
                >
                  <MapPinned size={16} />
                  Choose on map
                </button>
              </div>
            )}
            <div className="list">
              {!results.length ? (
                <p>
                  {far
                    ? "Choose a listed getaway."
                    : "No match. Try a nearby landmark or choose a pin on the map."}
                </p>
              ) : (
                results.map((p, i) => {
                  const Icon = saved.includes(p)
                    ? Heart
                    : p.name.includes("Railway")
                      ? TrainFront
                      : p.name.includes("Airport")
                        ? Plane
                        : p.trip
                          ? MountainSnow
                          : MapPin;
                  return (
                    <button
                      type="button"
                      role="option"
                      aria-selected={index === i}
                      key={p.name}
                      ref={(e) => {
                        if (e && index === i)
                          e.scrollIntoView({ block: "nearest" });
                      }}
                      className={"result " + (i === index ? "highlight" : "")}
                      onClick={() => choose(p)}
                    >
                      <Icon size={18} />
                      <span>
                        <b>{p.name}</b>
                        <small>
                          {saved.includes(p) ? "Saved place" : p.area}
                        </small>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
  function switchMode(out: boolean) {
    if (out === t.out) return;
    update({
      out,
      origin: t.origin?.trip ? undefined : t.origin,
      destination: undefined,
      vehicle:
        out && t.vehicle && vehicle(t.vehicle).seats < 4 ? "" : t.vehicle,
    });
    setOpen(null);
    setMsg("");
  }
  function find() {
    if (!t.origin) {
      focus("origin");
      inputA.current?.focus();
      return;
    }
    if (!t.destination) {
      focus("destination");
      inputB.current?.focus();
      return;
    }
    if (km(t.origin, t.destination) < 0.1) {
      setMsg("Choose two different stops.");
      return;
    }
    setOpen(null);
    if (home) go("book");
    else
      document
        .querySelector("#rideOptions")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <div className="rideForm" ref={wrapper}>
      <div className="formTabs">
        <button
          className={!t.out ? "on" : ""}
          onClick={() => switchMode(false)}
        >
          <CarFront size={21} />
          City ride
        </button>
        <button className={t.out ? "on" : ""} onClick={() => switchMode(true)}>
          <MountainSnow size={21} />
          Outstation
        </button>
      </div>
      <div className="stopPair">
        {field("origin")}
        {field("destination")}
        <button
          type="button"
          className="swap"
          title="Swap locations"
          aria-label="Swap locations"
          onClick={() => {
            update({ origin: t.destination, destination: t.origin });
            setOpen(null);
            setQ("");
            setMsg("");
          }}
        >
          <ArrowDownUp size={17} />
        </button>
      </div>
      {msg && (
        <p className="error" role="alert">
          {msg}
        </p>
      )}
      <div className="formButtons">
        <button className="primary" onClick={find}>
          <Search size={20} strokeWidth={2.4} />
          {home ? "Find a ride" : "View rides"}
        </button>
        <button
          className="schedule"
          title={t.later ? when(stamp(t.later)) : "Schedule a ride"}
          onClick={() => {
            setSchedule(true);
            setOpen(null);
            setMinute(t.later || ist(Date.now() + 3600000));
          }}
        >
          {t.later ? <CalendarDays size={18} /> : <Clock3 size={19} />}
          <span>{t.later ? "Later" : "Now"}</span>
          <ChevronDown size={16} />
        </button>
      </div>
      {t.later && (
        <small className="scheduled">
          Pickup on {when(stamp(t.later))} IST
        </small>
      )}
      {schedule && (
        <Modal
          title="When do you need a ride?"
          close={() => setSchedule(false)}
        >
          <div className="stack">
            <label>
              Pickup date and time (IST)
              <input
                type="datetime-local"
                value={minute}
                min={ist(Date.now() + 300000)}
                max={ist(Date.now() + 30 * 86400000)}
                onChange={(e) => setMinute(e.target.value)}
              />
            </label>
            <small>Pick a time from 5 minutes to 30 days ahead.</small>
            <button
              className="primary"
              disabled={
                !minute ||
                stamp(minute) < Date.now() + 240000 ||
                stamp(minute) > Date.now() + 30 * 86400000
              }
              onClick={() => {
                update({ later: minute });
                setSchedule(false);
              }}
            >
              Schedule pickup
            </button>
            <button
              className="soft"
              onClick={() => {
                update({ later: "" });
                setSchedule(false);
              }}
            >
              Ride now
            </button>
          </div>
        </Modal>
      )}
      {map && (
        <Modal
          title="Choose a spot in Vadodara"
          close={() => {
            setMap(false);
            setOpen(null);
          }}
        >
          <div className="stack">
            <p>Tap the map to place your pin.</p>
            <MapView pick={setPin} />
            <label>
              Building, street or landmark
              <input
                maxLength={64}
                value={pinName}
                onChange={(e) => setPinName(e.target.value)}
                placeholder="e.g. Gate 2, Inorbit Mall"
              />
            </label>
            {pin && !validPin(pin) && (
              <small className="error">Select a point inside Vadodara.</small>
            )}
            <button
              className="primary"
              disabled={!pin || !validPin(pin)}
              onClick={() =>
                pin &&
                choose({
                  ...pin,
                  name: (pinName.trim() || "Map pin") + " · " + point(pin),
                })
              }
            >
              Use this spot
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function Book() {
  const {
    trip: t,
    update,
    feed: { account },
    action,
    busy,
    go,
    reset,
    notify,
  } = useTaxi();
  const [name, setName] = useState(account?.name || ""),
    [phone, setPhone] = useState(account?.phone || "");
  useEffect(() => {
    if (account) {
      setName(account.name);
      setPhone(account.phone);
    }
  }, [account?.email]);
  const a = t.origin,
    b = t.destination;
  const far = !!(a?.trip || b?.trip);
  const options = fleet.filter((v) => !far || v.seats >= 4);
  const v = options.find((v) => v.id === t.vehicle);
  const [shape, setShape] = useState<{ key: string; line: Line } | null>(null);
  const key = a && b ? point(a) + "|" + point(b) : "";
  const line = shape && shape.key === key ? shape.line : null;
  useEffect(() => {
    if (__REVIEW__ || !key) return;
    const ctrl = new AbortController();
    fetch("/api/road", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "X-RT-Client": "1" },
      body: JSON.stringify({ origin: a, destination: b }),
    })
      .then((r) => r.json())
      .then((result) => {
        if (!ctrl.signal.aborted && result)
          setShape({ key, line: result as Line });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [key]);
  const distance = line?.distance ?? (a && b ? lengthKm(a, b) : 0);
  const fare = v ? price(v, distance) : 0;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!a || !b || !v) return;
    if (t.later && stamp(t.later) < Date.now() + 240000) {
      notify("Please choose a later pickup time.");
      return;
    }
    const result = await action(
      {
        ...t,
        action: "book",
        amount: fare,
        name,
        phone,
        pickup: stamp(t.later),
      },
      "Ride requested. Track driver acceptance in My rides.",
    );
    if (result) {
      reset();
      go("rides");
    }
  }
  return (
    <main className="wrap inner">
      <PageTitle
        title="Book a ride"
        sub="Choose your stops and compare fares before you request."
      />
      {!a || !b ? (
        <div className="two">
          <RideForm />
          <div className="panel">
            <MapView a={a} b={b} />
            <p>
              Choose a neighbourhood or pinpoint your address on the map. For
              trips outside Vadodara, choose a listed getaway.
            </p>
            {t.vehicle && (
              <div className="row">
                <VehicleImage id={t.vehicle} />
                <b>{vehicle(t.vehicle).name} selected</b>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="two booking">
          <div className="stack">
            <RideForm />
            <div className="panel">
              <MapView a={a} b={b} points={line?.points} />
              <div className="between">
                <strong>About {distance} km</strong>
                <span className="meta">
                  <Clock3 size={16} />
                  Approx.{" "}
                  {line?.minutes ??
                    Math.max(5, Math.ceil(distance * (far ? 1.6 : 3)))}{" "}
                  min
                </span>
              </div>
            </div>
          </div>
          <div className="stack" id="rideOptions">
            <div className="panel">
              <h2>Choose your ride</h2>
              {options.map((f) => (
                <button
                  className={"choice " + (v === f ? "chosen" : "")}
                  key={f.id}
                  aria-pressed={f === v}
                  onClick={() => update({ vehicle: f.id })}
                >
                  <VehicleImage id={f.id} />
                  <div>
                    <b>{f.name}</b>
                    <Seats n={f.seats} />
                  </div>
                  <strong>{money(price(f, distance))}</strong>
                  <i>{v === f && <Check size={15} />}</i>
                </button>
              ))}
              <small>
                Estimates use approximate distances. Traffic and road access can
                affect journey times.
              </small>
            </div>
            {v && (
              <div className="panel stack">
                <h2>Trip details</h2>
                <div className="between">
                  <span>
                    {money(v.base)} + {money(v.rate)} × {distance} km
                  </span>
                  <strong>{money(fare)}</strong>
                </div>
                <small>
                  One way. Confirm any tolls or parking charges with your
                  driver. Entry tickets are separate.
                </small>
                <label>
                  Pickup &amp; drop instructions
                  <textarea
                    rows={2}
                    value={t.notes}
                    onChange={(e) => update({ notes: e.target.value })}
                    maxLength={240}
                    placeholder="Gate number, street or a nearby landmark"
                  />
                </label>
                <div>
                  <b>Pay the driver after your ride</b>
                  <div className="pay">
                    {["Cash", "UPI"].map((p, i) => (
                      <button
                        className={t.payment === p ? "chosen" : ""}
                        key={p}
                        onClick={() => update({ payment: p })}
                      >
                        {i ? <Smartphone size={19} /> : <Wallet size={19} />}
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                {account ? (
                  <form className="stack" onSubmit={submit}>
                    {!__REVIEW__ && (
                      <Personal {...{ name, phone, setName, setPhone }} />
                    )}
                    {__REVIEW__ ? (
                      <small>
                        Try this route with an example rider and driver. No
                        vehicle will be dispatched.
                      </small>
                    ) : (
                      <small>
                        Your driver receives your name, mobile number and trip
                        details after assignment. Your request is pending until
                        a driver is confirmed.
                      </small>
                    )}
                    <button className="primary" disabled={busy}>
                      {__REVIEW__ ? "Try" : "Request"} {v.name} · {money(fare)}
                    </button>
                  </form>
                ) : (
                  <LoginPrompt book />
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
