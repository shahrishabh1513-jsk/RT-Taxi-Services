import { pathTo, asset } from "./paths";
("use client");
import { useState } from "react";
import {
  MapPin,
  Search,
  MountainSnow,
  CalendarDays,
  CarFront,
  MapPinned,
  Clock3,
  Check,
  Wallet,
  Navigation,
  Plus,
} from "lucide-react";
import {
  fleet,
  highlights,
  places,
  match,
  money,
  startTrip,
} from "../Shared/taxi";
import type { Place } from "../Shared/taxi";
import {
  SectionTitle,
  PageTitle,
  VehicleImage,
  Seats,
  Modal,
  PinInfo,
  useTaxi,
} from "./common";
import { RideForm } from "./booking";
import { HelpForm } from "./account";
import credits from "./assets/places/credits.json";

function FlightPath() {
  return (
    <svg className="flight" viewBox="0 0 330 178" aria-hidden="true">
      <path
        className="flightline"
        d="M8 153 C60 150 129 126 120 86 C113 57 65 81 102 105 C134 126 194 109 255 67"
        fill="none"
        stroke="#282828"
        strokeWidth="3"
        strokeDasharray="7 10"
        strokeLinecap="round"
      />
      <circle
        cx="8"
        cy="153"
        r="7"
        fill="#ffbc00"
        stroke="#222"
        strokeWidth="2.8"
      />
      <ellipse
        className="pinshadow"
        cx="261"
        cy="64"
        rx="14"
        ry="4"
        fill="#3f3324"
        opacity=".18"
      />
      <g className="floatingPin">
        <path
          d="M261 63C254 55 235 36 235 24a26 26 0 1 1 52 0c0 13-19 31-26 39z"
          fill="#ffb900"
        />
        <circle cx="261" cy="24" r="10.5" fill="#212123" />
      </g>
    </svg>
  );
}
function Vehicles({ home = false }: { home?: boolean }) {
  const { go, update, trip } = useTaxi();
  return (
    <div className={home ? "fleetRow" : "grid3 vehicles"}>
      {fleet.slice(0, home ? 5 : 6).map((v) => (
        <button
          key={v.id}
          className="vehicleCard"
          onClick={() => {
            update({
              ...(trip.out && v.seats < 4 ? startTrip : {}),
              vehicle: v.id,
            });
            go("book");
          }}
        >
          <VehicleImage id={v.id} />
          <div className="vehicleBody">
            <div className="between">
              <h3>{v.name}</h3>
              <Seats n={v.seats} />
            </div>
            {!home && <p>{v.copy}</p>}
            <div className="rate">
              {home ? "From " : ""}
              <b>{home ? money(v.base) : money(v.base) + " base"}</b>
              {home ? "" : " + " + money(v.rate) + "/km"}
            </div>
            {!home && <span className="choose">Book {v.name}</span>}
          </div>
        </button>
      ))}
    </div>
  );
}
export function VehiclePage() {
  return (
    <main className="inner wrap">
      <PageTitle
        title="Vehicles & fares"
        sub="Compare seats and starting fares. Choose a vehicle to price your route."
      />
      <Vehicles />
      <div className="panel details">
        <h2>How fares work</h2>
        <p>
          We add the base fare to the per-kilometre rate multiplied by the
          estimated trip distance, rounded to the nearest rupee. For example, a
          5 km Mini ride is ₹30 + ₹55, or ₹85.
        </p>
        <p>
          Bike and Auto rides are local only. For outstation rides, choose a
          Mini, Sedan, SUV or Traveller. Tolls, parking, tickets and return
          travel are separate.
        </p>
      </div>
    </main>
  );
}
function Photo({ place: p }: { place: Place }) {
  return (
    <img
      loading="lazy"
      src={asset("places/" + p.photo + ".jpg")}
      alt={p.name}
      style={{ objectPosition: p.photo === "unity" ? "84% 55%" : "center" }}
    />
  );
}
function Destinations({
  home = false,
  filter = "All",
  q = "",
}: {
  home?: boolean;
  filter?: string;
  q?: string;
}) {
  const [place, setPlace] = useState<Place>();
  const { go, update } = useTaxi();
  const view = highlights.filter(
    (p, i) =>
      (!home || i < 4) &&
      match(p, q) &&
      (filter === "All" || (filter === "Getaways" ? p.trip : !p.trip)),
  );
  if (!view.length) return null;
  return (
    <>
      <div className={home ? "spotGrid" : "grid3"}>
        {view.map((p) => (
          <button className="spot" key={p.name} onClick={() => setPlace(p)}>
            <Photo place={p} />
            <div>
              <h3>{p.name}</h3>
              <span>
                <MapPin size={15} />
                {p.trip ? p.trip + " km from Vadodara" : "Vadodara"}
              </span>
            </div>
          </button>
        ))}
      </div>
      {place && (
        <Modal title={place.name} close={() => setPlace(undefined)}>
          <div className="stack">
            <div className="spotPhoto">
              <Photo place={place} />
            </div>
            <p>{place.info}</p>
            <PinInfo place={place} />
            <button
              className="primary"
              onClick={() => {
                update({ ...startTrip, out: !!place.trip, destination: place });
                go("book");
              }}
            >
              Ride to {place.name}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function LocationPage() {
  const [filter, setFilter] = useState("All"),
    [q, setQ] = useState("");
  const { go, update } = useTaxi();
  const list = places
    .filter(
      (p) =>
        match(p, q) &&
        (filter === "All" || (filter === "Getaways" ? p.trip : !p.trip)),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <main className="inner wrap">
      <PageTitle
        title="Explore Vadodara"
        sub="Pick a city stop or a nearby getaway. All journeys start or end in Vadodara."
      />
      <div className="between filters">
        <div className="inputFlex">
          <Search size={20} />
          <input
            aria-label="Search locations"
            placeholder="Search places, areas and landmarks"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="pills">
          {["All", "City", "Getaways"].map((f) => (
            <button
              className={f === filter ? "active" : ""}
              key={f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <Destinations filter={filter} q={q} />
      <div className="placesList">
        <h2>{list.length ? "All matching stops" : "No matching stops"}</h2>
        {!list.length && (
          <p>
            Try another area or{" "}
            <a className="textLink" href={pathTo("book")}>
              select a pin on the booking map
            </a>
            .
          </p>
        )}
        <div className="grid3">
          {list.map((p) => (
            <button
              key={p.name}
              className="result"
              onClick={() => {
                update({ ...startTrip, destination: p, out: !!p.trip });
                go("book");
              }}
            >
              <MapPin size={19} />
              <span>
                <b>{p.name}</b>
                <small>
                  {p.trip
                    ? "Approx. " + p.trip + " km from Vadodara"
                    : "Vadodara"}
                </small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
const answers = [
  [
    "Which areas can I book?",
    "Select a neighbourhood, landmark or map pin in Vadodara. Outstation trips connect Vadodara with a listed getaway, including Pavagadh, Champaner and the Statue of Unity. To book the return leg, swap the stops and request a separate ride.",
  ],
  [
    "Can I schedule a pickup?",
    "Yes. Tap Now beside the search button to set a pickup time in India, up to 30 days ahead. Open My rides to check whether a driver has accepted.",
  ],
  [
    "When is my ride confirmed?",
    "A request stays pending until a driver accepts it or the operator assigns one. You will see the driver’s name, vehicle, registration and contact number in My rides. Check the vehicle before sharing your ride PIN.",
  ],
  [
    "How do I pay?",
    "Choose cash or UPI and pay your driver directly at the end of the ride. The estimate excludes tolls, parking and attraction tickets.",
  ],
  [
    "How can I cancel a ride?",
    "Open My rides and select Cancel ride before the driver starts the trip. Confirm the cancellation in the popup.",
  ],
  [
    "Where can I review my driver?",
    "Choose Review a ride after the trip is complete. You can update your rating and comments at any time in My rides.",
  ],
];
export function FAQ({ home = false }: { home?: boolean }) {
  return (
    <div className="faq">
      {answers.slice(0, home ? 4 : answers.length).map(([q, a]) => (
        <details key={q}>
          <summary>
            {q}
            <Plus size={21} />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
export function Home() {
  return (
    <main>
      <section className="hero">
        <div className="backdrop">
          <img
            className="heroArt"
            src={asset("vadodara.png")}
            alt="Yellow taxi outside Laxmi Vilas Palace in Vadodara"
            fetchPriority="high"
          />
          <FlightPath />
        </div>
        <div className="wrap heroInner">
          <div className="heroText">
            <h1>
              Ride across
              <br />
              <span>Vadodara</span>.
            </h1>
            <p>City rides, airport transfers &amp; nearby getaways.</p>
            <RideForm home />
          </div>
        </div>
      </section>
      <section className="wrap homeBlock ridesBlock">
        <SectionTitle
          title="Choose your ride"
          link="View all vehicles"
          href={pathTo("vehicles")}
        />
        <Vehicles home />
      </section>
      <section className="wrap homeBlock">
        <SectionTitle
          title="Popular destinations"
          link="View all locations"
          href={pathTo("locations")}
        />
        <Destinations home />
      </section>
      <section className="warm">
        <div className="wrap homeBlock">
          <SectionTitle title="How it works" />
          <div className="grid3 steps">
            {[
              [
                MapPinned,
                "Choose your stops",
                "Enter your pickup and drop, or set a precise map pin.",
              ],
              [
                CarFront,
                "Compare your options",
                "Check the seats and fare, then request a ride now or later.",
              ],
              [
                Navigation,
                "Meet your driver",
                "Check My rides for confirmation, driver details and your ride PIN.",
              ],
            ].map(([Icon, title, copy]: any) => (
              <div key={title}>
                <Icon size={29} />
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap homeBlock homeFaq">
        <SectionTitle
          title="Common questions"
          link="Help centre"
          href={pathTo("help")}
        />
        <FAQ home />
      </section>
    </main>
  );
}
export function Help() {
  return (
    <main className="inner wrap">
      <PageTitle
        title="Help centre"
        sub="Find a quick answer or ask about a specific ride."
      />
      <div className="two">
        <FAQ />
        <HelpForm />
      </div>
    </main>
  );
}
export function About() {
  return (
    <main className="inner wrap">
      <div className="two about">
        <div className="stack">
          <PageTitle title="About RT Taxi Services" />
          <p>
            From an early train at Vadodara Junction to a family day out at
            Pavagadh, RT Taxi brings local pickups and nearby getaways into one
            booking service.
          </p>
          <p>
            Compare fares before you request, choose your pickup time and see
            who will meet you. Each ride starts with a PIN shared with your
            assigned driver.
          </p>
          <div className="row wrapRow">
            <a className="primary" href={pathTo("book")}>
              Book a ride
            </a>
            <a href={pathTo("driver")} className="soft">
              Drive with us
            </a>
          </div>
        </div>
        <div className="aboutPhoto">
          <Photo place={highlights[0]} />
        </div>
      </div>
      <div className="homeBlock">
        <SectionTitle
          title="Trips around the city"
          link="All locations"
          href={pathTo("locations")}
        />
        <Destinations home />
      </div>
      <details className="credits">
        <summary>
          Photography credits <Plus size={20} />
        </summary>
        <p>
          Destination photographs from Wikimedia Commons, cropped to fit. Crops
          retain the listed licences. The taxi scene and vehicle illustrations
          are generated imagery.
        </p>
        {credits.map((c) => (
          <p key={c.key}>
            <a
              className="textLink"
              href={c.url}
              target="_blank"
              rel="noreferrer"
            >
              {c.title}
            </a>{" "}
            by {c.author} ·{" "}
            <a
              className="textLink"
              href={c.licenseUrl}
              target="_blank"
              rel="noreferrer"
            >
              {c.license}
            </a>
          </p>
        ))}
      </details>
    </main>
  );
}
export function Policies({ privacy }: { privacy: boolean }) {
  return (
    <main className="wrap inner prose">
      <PageTitle title={privacy ? "Privacy" : "Ride terms"} />
      {privacy ? (
        <>
          <h2>Your account and trips</h2>
          <p>
            Registration stores your name, email and a salted password hash. A
            session cookie keeps you signed in for up to seven days. The service
            stores profile information, mobile numbers, saved places, ride
            details, feedback and support conversations to manage requests and
            keep your history. Unsubmitted trip choices remain in this browser
            tab until you finish booking, sign out or close it.
          </p>
          <h2>Who sees your information</h2>
          <p>
            Operators manage ride requests, driver applications and support
            messages. Approved drivers see limited trip information before
            accepting. Your assigned driver can see your contact details,
            instructions and stops. The rider sees the assigned driver’s name,
            number, registration and vehicle.
          </p>
          <h2>Location</h2>
          <p>
            GPS requires your device permission. The map loads tiles from
            OpenStreetMap. Where road routing is configured, it uses your
            selected coordinates to estimate the trip. Opening directions sends
            the selected points to Google Maps. A driver can share their latest
            position during an active ride. Sharing can be stopped and the
            position is cleared on cancellation or completion.
          </p>
          <h2>Account requests</h2>
          <p>
            Use <a href={pathTo("help")}>Help centre</a> to request corrections
            or deletion of stored records.
          </p>
        </>
      ) : (
        <>
          <h2>Requests and confirmation</h2>
          <p>
            Submit accurate contact information and choose a safe, accessible
            pickup. The driver must accept the request or be assigned by the
            operator before a ride is confirmed. Check My rides for updates.
            Unconfirmed requests expire 30 minutes after pickup time.
          </p>
          <h2>Payment and travel</h2>
          <p>
            Fares are estimates for one-way travel based on approximate
            distances. Check any parking, tolls or route changes with the driver
            before departure. Pay the driver directly by cash or UPI after your
            ride. A fare is separate from entrance fees, local shuttles or
            ropeway tickets.
          </p>
          <h2>Cancellations and queries</h2>
          <p>
            Cancel from My rides before your trip starts. To ask about a
            completed ride, contact <a href={pathTo("help")}>support</a> with
            your booking ID.
          </p>
        </>
      )}
    </main>
  );
}
