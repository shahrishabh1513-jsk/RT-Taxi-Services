"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  X,
  MapPin,
  UsersRound,
  ChevronDown,
  CarFront,
  Clock3,
  MapPinned,
} from "lucide-react";
import type { Trip, Place, Feed, Ride } from "../Shared/taxi";
import {
  center,
  point,
  directions,
  money,
  when,
  fleet,
  vehicle,
} from "../Shared/taxi";
export type Ctx = {
  feed: Feed;
  trip: Trip;
  update: (change: Partial<Trip>) => void;
  go: (page: string) => void;
  action: (
    body: Record<string, unknown>,
    message?: string,
  ) => Promise<Feed | null>;
  notify: (s: string) => void;
  busy: boolean;
  loading: boolean;
  signIn: string;
  signBook: string;
  signOut: string;
  reset: () => void;
  page: string;
};
export const Context = createContext<Ctx>(null!);
export const useTaxi = () => useContext(Context);
export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="pageTitle">
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  );
}
export function SectionTitle({
  title,
  link,
  href,
}: {
  title: string;
  link?: string;
  href?: string;
}) {
  return (
    <div className="headline">
      <h2>{title}</h2>
      {link && (
        <a className="textLink" href={href}>
          {link}
        </a>
      )}
    </div>
  );
}
export function VehicleImage({ id }: { id: string }) {
  const i = fleet.findIndex((v) => v.id === id);
  return (
    <div
      role="img"
      aria-label={vehicle(id)?.name}
      className={"vehicleImg img-" + id}
    >
      <div
        style={{
          backgroundPosition: (i % 3) * 50 + "% " + (i >= 3 ? 100 : 0) + "%",
        }}
      />
    </div>
  );
}
export function Seats({ n }: { n: number }) {
  return (
    <span className="seats">
      <UsersRound size={16} />
      {n} {n === 1 ? "seat" : "seats"}
    </span>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      className="modal"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="between">
          <h2>{title}</h2>
          <button
            type="button"
            className="iconBtn"
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Dropdown({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[][];
}) {
  return (
    <label>
      {label}
      <span className="select">
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (
            <option key={o[0]} value={o[0]}>
              {o[1]}
            </option>
          ))}
        </select>
        <ChevronDown size={18} />
      </span>
    </label>
  );
}
export function Route({ a, b }: { a: Place; b: Place }) {
  return (
    <div className="route">
      <div>
        <i className="dot green" />
        {a.name}
      </div>
      <div>
        <i className="dot red" />
        {b.name}
      </div>
    </div>
  );
}
export function Summary({ ride: r }: { ride: Ride }) {
  return (
    <>
      <div className="between">
        <span className={"status " + (r.status === "Completed" ? "done" : "")}>
          {r.status}
        </span>
        <strong>{money(r.amount)}</strong>
      </div>
      <Route a={r.origin} b={r.destination} />
      <div className="meta">
        <Clock3 size={16} />
        {when(r.pickup)} · {vehicle(r.vehicle).name} · {r.km} km
      </div>
    </>
  );
}
export function MapView({
  a,
  b,
  driver,
  pick,
  points,
}: {
  points?: [number, number][];
  a?: Place;
  b?: Place;
  driver?: Place;
  pick?: (p: Place) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const cb = useRef(pick);
  cb.current = pick;
  const choose = !!pick;
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!el.current) return;
    let gone = false,
      cleanup = () => {};
    import("leaflet")
      .then((L) => {
        if (gone || !el.current) return;
        const map = L.map(el.current, {
          scrollWheelZoom: false,
          zoomControl: true,
          attributionControl: true,
          minZoom: 7,
          maxZoom: 19,
        }).setView([center.lat, center.lon], 12);
        const tiles = L.tileLayer(
          "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors',
          },
        ).addTo(map);
        let seen = false,
          errors = 0;
        tiles.on("tileload", () => {
          seen = true;
          if (!gone) setFailed(false);
        });
        tiles.on("tileerror", () => {
          if (!seen && ++errors > 2 && !gone) setFailed(true);
        });
        const coords = (p: Place): [number, number] => [p.lat, p.lon];
        const list = [a, b, driver].filter(Boolean) as Place[];
        function mark(p: Place, kind: string) {
          const text = document.createElement("span");
          text.textContent = p.name;
          return L.marker(coords(p), {
            title: p.name,
            icon: L.divIcon({
              className: "mappin " + kind,
              iconSize: [18, 18],
              iconAnchor: [9, 9],
            }),
          })
            .bindTooltip(text)
            .addTo(map);
        }
        let current = a ? mark(a, "first") : null;
        if (b) mark(b, "last");
        if (driver) mark(driver, "driver");
        if (list.length > 1)
          map.fitBounds(list.map(coords), { padding: [38, 38], maxZoom: 16 });
        else if (list.length === 1) map.setView(coords(list[0]), 15);
        if (points)
          L.polyline(points, { color: "#e09600", weight: 5 }).addTo(map);
        else if (a && b)
          L.polyline([coords(a), coords(b)], {
            color: "#28282a",
            weight: 3,
            dashArray: "6 9",
            className: "guide",
          }).addTo(map);
        if (choose)
          map.on("click", (e) => {
            const p = { lat: e.latlng.lat, lon: e.latlng.lng, name: "Map pin" };
            current?.remove();
            current = mark(p, "first");
            cb.current?.(p);
          });
        const observer = new ResizeObserver(() => map.invalidateSize());
        observer.observe(el.current);
        cleanup = () => {
          observer.disconnect();
          map.remove();
        };
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      cleanup();
    };
  }, [
    a?.lat,
    a?.lon,
    b?.lat,
    b?.lon,
    driver?.lat,
    driver?.lon,
    choose,
    reload,
    points,
  ]);
  return (
    <div className="mapBox">
      <div className="map" ref={el} aria-label="Ride map" />
      {failed && (
        <div className="tileFail">
          <MapPinned />
          <strong>Street map unavailable</strong>
          <p>Use location search or GPS to choose a stop.</p>
          <button
            className="soft"
            type="button"
            onClick={() => {
              setFailed(false);
              setReload((n) => n + 1);
            }}
          >
            Reload map
          </button>
        </div>
      )}
      {a && b && (
        <div className="between mapLegend">
          <span>
            {points ? "Road route" : "Direct line · approximate stops"}
          </span>
          <a
            className="textLink"
            href={directions(a, b)}
            target="_blank"
            rel="noreferrer"
          >
            Road directions
          </a>
        </div>
      )}
    </div>
  );
}
export { LoginPrompt } from "./auth";
export function Personal({
  name,
  phone,
  setName,
  setPhone,
}: {
  name: string;
  phone: string;
  setName: (n: string) => void;
  setPhone: (n: string) => void;
}) {
  return (
    <>
      <label>
        Full name
        <input
          value={name}
          required
          minLength={2}
          maxLength={70}
          placeholder="Your full name"
          autoComplete="name"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Mobile number
        <span className="phone">
          <b>+91</b>
          <input
            pattern="[6-9][0-9]{9}"
            inputMode="tel"
            required
            maxLength={10}
            autoComplete="tel-national"
            value={phone}
            placeholder="10-digit mobile number"
            onChange={(e) =>
              setPhone(
                e.target.value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""),
              )
            }
          />
        </span>
      </label>
    </>
  );
}
export function PinInfo({ place }: { place: Place }) {
  return (
    <a
      className="meta"
      href={"https://www.google.com/maps/search/?api=1&query=" + point(place)}
      target="_blank"
      rel="noreferrer"
    >
      <MapPin size={16} />
      Open in Google Maps
    </a>
  );
}
