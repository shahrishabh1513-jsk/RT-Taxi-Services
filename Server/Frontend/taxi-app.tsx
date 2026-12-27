import { pathTo, asset } from "./paths";
("use client");
import { useRef, useState, useCallback, useEffect } from "react";
import {
  MapPin,
  ChevronDown,
  UserRound,
  Menu,
  X,
  MapPinned,
  MountainSnow,
  CarFront,
} from "lucide-react";
import { emptyFeed, startTrip, active } from "../Shared/taxi";
import type { Feed, Trip } from "../Shared/taxi";
import { Context, useTaxi } from "./common";
import {
  Home,
  About,
  Help,
  VehiclePage,
  LocationPage,
  Policies,
} from "./public-pages";
import { AccountPage } from "./account";
import { Book } from "./booking";
const nav = [
  ["home", "Home"],
  ["book", "Book a ride"],
  ["vehicles", "Vehicles"],
  ["locations", "Locations"],
  ["about", "About us"],
];
import { TourBar } from "./tour";
import { reviewAction } from "./review-store";
const href = pathTo;
function Logo() {
  return (
    <a href={pathTo("")} className="brand">
      <img src={asset("rt-taxi.webp")} alt="RT Taxi Services" />
    </a>
  );
}
function Header({ route }: { route: string }) {
  const {
    feed: { account },
    page,
  } = useTaxi();
  const [menu, setMenu] = useState(""),
    head = useRef<HTMLElement>(null);
  useEffect(() => setMenu(""), [page]);
  useEffect(() => {
    const close = (e: Event) => {
      if (!head.current?.contains(e.target as Node)) setMenu("");
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu("");
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const toggle = (m: string) => setMenu((v) => (m === v ? "" : m));
  return (
    <header ref={head}>
      <div className="wrap navWrap">
        <Logo />
        <nav className={menu === "main" ? "show" : ""}>
          {nav.map(([k, n]) => (
            <a
              key={k}
              aria-current={route === k ? "page" : undefined}
              href={href(k)}
              onClick={() => setMenu("")}
            >
              {n}
            </a>
          ))}
          <a className="mobile" href={pathTo("rides")}>
            My rides
          </a>
          <a className="mobile" href={pathTo("help")}>
            Help centre
          </a>
        </nav>
        <div className="tools">
          <div className="cityMenu">
            <button
              className="city"
              aria-expanded={menu === "city"}
              onClick={() => toggle("city")}
            >
              <MapPin size={19} />
              Vadodara
              <ChevronDown size={15} />
            </button>
            {menu === "city" && (
              <div className="flyout">
                <h3>Vadodara, Gujarat</h3>
                <p>City rides and selected getaways from Vadodara.</p>
                <a href={pathTo("locations")}>Explore coverage</a>
              </div>
            )}
          </div>
          {!account ? (
            <a className="loginBtn" href={pathTo("login")}>
              <UserRound size={18} />
              Log in
            </a>
          ) : (
            <div className="userMenu">
              <button
                className="loginBtn"
                onClick={() => toggle("user")}
                aria-expanded={menu === "user"}
              >
                <UserRound size={18} />
                Account
                <ChevronDown size={14} />
              </button>
              {menu === "user" && (
                <div className="flyout links">
                  <a href={pathTo("profile")}>My profile</a>
                  <a href={pathTo("rides")}>My rides</a>
                  <a href={pathTo("review")}>Review a ride</a>
                  <a href={pathTo("driver")}>Driver centre</a>
                  {account.operator && (
                    <a href={pathTo("dispatch")}>Operations</a>
                  )}
                  <a href={pathTo("help")}>Help centre</a>
                </div>
              )}
            </div>
          )}
          <button
            className="burger mobile"
            aria-label="Menu"
            aria-expanded={menu === "main"}
            onClick={() => toggle("main")}
          >
            {menu === "main" ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="foot">
          <div>
            <Logo />
            <p>
              Local rides and nearby getaways
              <br />
              from Vadodara, Gujarat.
            </p>
          </div>
          <div>
            <b>Explore</b>
            <a href={pathTo("book")}>Book a ride</a>
            <a href={pathTo("vehicles")}>Vehicles &amp; fares</a>
            <a href={pathTo("locations")}>Locations</a>
            <a href={pathTo("about")}>About us</a>
          </div>
          <div>
            <b>Riders</b>
            <a href={pathTo("profile")}>My profile</a>
            <a href={pathTo("rides")}>My rides</a>
            <a href={pathTo("review")}>Review a ride</a>
            <a href={pathTo("help")}>Help centre</a>
          </div>
          <div>
            <b>Partners</b>
            <a href={pathTo("driver")}>Drive with us</a>
            <a href={pathTo("terms")}>Ride terms</a>
            <a href={pathTo("privacy")}>Privacy</a>
          </div>
        </div>
        <div className="footEnd">
          <small>© 2026 RT Taxi Services</small>
          <div className="row">
            Developed by{" "}
            <a
              href="https://github.com/shahrishabh1513-jsk/RT-Taxi-Services"
              target="_blank"
              rel="noreferrer"
              className="developer"
            >
              <img src={asset("rishabh.webp")} alt="Rishabh Shah on GitHub" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
export default function App({
  initial,
  signIn,
  signBook,
  signOut,
}: {
  initial: string;
  signIn: string;
  signBook: string;
  signOut: string;
}) {
  const [page, setPage] = useState(initial),
    [feed, setFeed] = useState<Feed>(emptyFeed),
    [trip, setTrip] = useState<Trip>(startTrip),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [toast, setToast] = useState("");
  const route = page.split("?")[0];
  const seq = useRef(0),
    pending = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = useCallback((s: string) => {
    clearTimeout(timer.current);
    setToast(s);
    timer.current = setTimeout(() => setToast(""), 5500);
  }, []);
  const action = useCallback(
    async (
      body: Record<string, unknown>,
      message?: string,
    ): Promise<Feed | null> => {
      const silent = body.action === "sync" || body.action === "location";
      if (pending.current) return null;
      const n = ++seq.current;
      if (!silent) {
        setBusy(true);
        pending.current = true;
      }
      try {
        if (__REVIEW__) {
          const result = reviewAction(body);
          setFeed(result);
          if (body.action === "book")
            notify("Trip added to this preview. No driver was contacted.");
          else if (body.action === "support")
            notify("Preview message saved in this tab.");
          else if (message) notify(message);
          return result;
        } else {
          const res = await fetch("/api/taxi", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-RT-Client": "1" },
            body: JSON.stringify(body),
            cache: "no-store",
          });
          const data = (await res.json()) as Feed & { error?: string };
          if (!res.ok) throw Error(data.error || "Please try again.");
          if (seq.current === n) setFeed(data);
          if (message) notify(message);
          return data;
        }
      } catch (e) {
        if (!silent || message || !navigator.onLine)
          notify(
            e instanceof Error && !e.message.startsWith("Unexpected")
              ? e.message
              : "Connection unavailable. Check My rides before retrying.",
          );
        return null;
      } finally {
        if (!silent) {
          pending.current = false;
          setBusy(false);
        }
        setLoading(false);
      }
    },
    [notify],
  );
  const go = useCallback((p: string) => {
    const target = href(p);
    if (__REVIEW__) {
      if (location.hash !== target) location.hash = target;
    } else if (location.pathname + location.search !== target)
      window.history.pushState(null, "", target);
    setPage(p);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const update = useCallback(
    (p: Partial<Trip>) =>
      setTrip((v) => {
        const next = { ...v, ...p };
        try {
          if (!__REVIEW__)
            sessionStorage.setItem("rt-trip", JSON.stringify(next));
        } catch {}
        return next;
      }),
    [],
  );
  const reset = useCallback(() => {
    setTrip(startTrip);
    try {
      if (!__REVIEW__) sessionStorage.removeItem("rt-trip");
    } catch {}
  }, []);
  useEffect(() => {
    if (__REVIEW__) {
      const readHash = () => {
        setPage(location.hash.slice(2) || "home");
        window.scrollTo(0, 0);
      };
      window.addEventListener("hashchange", readHash);
      action({ action: "sync" });
      return () => window.removeEventListener("hashchange", readHash);
    }
    try {
      const draft = sessionStorage.getItem("rt-trip");
      if (draft) setTrip({ ...startTrip, ...JSON.parse(draft) });
    } catch {}
    if (location.search) setPage(initial + location.search);
    const onBack = () => {
      setPage((location.pathname.slice(1) || "home") + location.search);
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
      if (
        e.defaultPrevented ||
        !a ||
        a.origin !== location.origin ||
        a.target ||
        a.hasAttribute("download") ||
        e.button ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        a.hash
      )
        return;
      e.preventDefault();
      go((a.pathname.slice(1) || "home") + a.search);
    };
    window.addEventListener("popstate", onBack);
    document.addEventListener("click", click);
    action({ action: "sync" });
    return () => {
      window.removeEventListener("popstate", onBack);
      document.removeEventListener("click", click);
    };
  }, [action, go, initial]);
  useEffect(() => {
    document.title =
      (nav.find((i) => i[0] === route)?.[1] ||
        route.charAt(0).toUpperCase() + route.slice(1)) +
      " | RT Taxi Services · Vadodara";
    if (
      __REVIEW__ ||
      !feed.account ||
      !["driver", "dispatch", "rides", "help", "review"].includes(route)
    )
      return;
    const refresh = () => {
      if (document.visibilityState === "visible") action({ action: "sync" });
    };
    refresh();
    const handle = setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(handle);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [route, feed.account?.email, action]);
  const logged = ["profile", "login", "rides", "review", "driver", "dispatch"];
  return (
    <Context.Provider
      value={{
        feed,
        trip,
        update,
        go,
        action,
        notify,
        busy,
        loading,
        signIn,
        signBook,
        signOut,
        reset,
        page,
      }}
    >
      {__REVIEW__ && <TourBar />}
      <Header route={route} />
      {route === "home" && feed.rides.some((r) => active(r.status)) && (
        <a className="banner" href={pathTo("rides")}>
          {__REVIEW__ ? "View your example trip" : "View your active ride"}
        </a>
      )}
      {route === "home" ? (
        <Home />
      ) : route === "vehicles" ? (
        <VehiclePage />
      ) : route === "locations" ? (
        <LocationPage />
      ) : route === "book" ? (
        <Book />
      ) : route === "about" ? (
        <About />
      ) : route === "help" ? (
        <Help />
      ) : route === "terms" || route === "privacy" ? (
        <Policies privacy={route === "privacy"} />
      ) : logged.includes(route) ? (
        <AccountPage key={route} type={route} />
      ) : (
        <main className="wrap inner">
          <h1>Page unavailable</h1>
          <a className="textLink" href={pathTo("")}>
            Back home
          </a>
        </main>
      )}
      <Footer />
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button aria-label="Dismiss" onClick={() => setToast("")}>
            <X size={18} />
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
