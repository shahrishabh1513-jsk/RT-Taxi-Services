export type Place = {
  name: string;
  lat: number;
  lon: number;
  area?: string;
  keys?: string;
  trip?: number;
  photo?: string;
  info?: string;
};
export type Driver = {
  id: string;
  name: string;
  phone: string;
  model: string;
  plate: string;
  vehicle: string;
  state: string;
};
export type Ride = {
  id: string;
  name: string;
  phone: string;
  origin: Place;
  destination: Place;
  vehicle: string;
  notes: string;
  pickup: number;
  km: number;
  amount: number;
  payment: string;
  status: string;
  created: number;
  updated: number;
  person: Driver | null;
  pin?: string;
  position?: Place & { at: number };
  rating: number | null;
  review: string;
};
export type Ticket = {
  id: string;
  message: string;
  created: number;
  reply: string;
};
export type Account = {
  name: string;
  phone: string;
  email: string;
  saved: Place[];
  operator: boolean;
  driver?: Driver;
};
export type Trip = {
  origin?: Place;
  destination?: Place;
  later: string;
  out: boolean;
  vehicle: string;
  notes: string;
  payment: string;
};
export type Feed = {
  account: Account | null;
  rides: Ride[];
  jobs: Ride[];
  available: Ride[];
  queue: Ride[];
  drivers: Driver[];
  tickets: Ticket[];
  inbox: Ticket[];
};
export const emptyFeed: Feed = {
  account: null,
  rides: [],
  jobs: [],
  available: [],
  queue: [],
  drivers: [],
  tickets: [],
  inbox: [],
};
export const startTrip: Trip = {
  later: "",
  out: false,
  vehicle: "",
  notes: "",
  payment: "Cash",
};
export const fleet = [
  {
    id: "bike",
    name: "Bike",
    base: 15,
    rate: 6,
    seats: 1,
    copy: "A quick solo ride with room for a small bag.",
  },
  {
    id: "auto",
    name: "Auto",
    base: 20,
    rate: 8,
    seats: 3,
    copy: "A three-wheeler for short trips around town.",
  },
  {
    id: "mini",
    name: "Mini",
    base: 30,
    rate: 11,
    seats: 4,
    copy: "An air-conditioned hatchback for everyday rides.",
  },
  {
    id: "sedan",
    name: "Sedan",
    base: 40,
    rate: 15,
    seats: 4,
    copy: "Extra boot space for luggage and airport pickups.",
  },
  {
    id: "suv",
    name: "SUV",
    base: 60,
    rate: 19,
    seats: 6,
    copy: "A roomy cab for families and group getaways.",
  },
  {
    id: "van",
    name: "Traveller",
    base: 150,
    rate: 29,
    seats: 12,
    copy: "A shared itinerary for your whole group.",
  },
];
export const vehicle = (id: string) => fleet.find((f) => f.id === id)!;
export const highlights: Place[] = [
  {
    name: "Laxmi Vilas Palace",
    area: "J. N. Marg, Vadodara",
    lat: 22.2935,
    lon: 73.1911,
    keys: "lakshmi laxmi palace",
    photo: "palace",
    info: "Meet your ride near the visitor entrance to the Gaekwad palace.",
  },
  {
    name: "Statue of Unity",
    area: "Ekta Nagar, Gujarat",
    lat: 21.837,
    lon: 73.726,
    keys: "sou kevadia kevadiya sardar patel",
    trip: 90,
    photo: "unity",
    info: "Travel to the visitor parking area at Ekta Nagar. Continue by local shuttle to the statue.",
  },
  {
    name: "Pavagadh Hill",
    area: "Panchmahal, Gujarat",
    lat: 22.4739,
    lon: 73.517,
    keys: "pavaghad pavagadh pava gadh kalika mata mandir machi",
    trip: 50,
    photo: "pavagadh",
    info: "Head for the hill and arrange your roadside stop with the driver. The climb or ropeway is separate.",
  },
  {
    name: "Sursagar Lake",
    area: "Mandvi, Vadodara",
    lat: 22.3005,
    lon: 73.2051,
    photo: "sursagar",
    info: "Visit the waterfront and Shiva statue in the old city.",
  },
  {
    name: "Sayaji Baug",
    area: "Sayajigunj, Vadodara",
    lat: 22.3131,
    lon: 73.1893,
    keys: "kamati baug kamati bag sayaji garden museum zoo",
    photo: "baug",
    info: "Choose a garden gate for a walk through the park or a trip to the museum.",
  },
  {
    name: "Champaner",
    area: "Panchmahal, Gujarat",
    lat: 22.483,
    lon: 73.536,
    trip: 45,
    keys: "jama masjid archaeological park",
    photo: "champaner",
    info: "Explore the historic mosques and stone gateways at the foot of Pavagadh.",
  },
];
// Expanded from the Vadodara landmarks and fares in RT QuickCab.
const local: [string, number, number, string?][] = [
  [
    "Vadodara Railway Station",
    22.3102,
    73.1809,
    "junction brc train station baroda",
  ],
  ["Vadodara Airport", 22.3299, 73.2198, "harni bdq airport"],
  ["Central Bus Station", 22.3118, 73.1823, "gsrtc st depot bus stand"],
  ["Alkapuri", 22.3116, 73.1669],
  ["Gotri", 22.3201, 73.1404],
  [
    "MS University",
    22.3113,
    73.1857,
    "msu pratapgunj maharaja sayajirao university",
  ],
  ["Manjalpur", 22.2728, 73.1912],
  ["Parul University", 22.2892, 73.3637, "waghodia limda"],
  ["Akota", 22.2958, 73.1671],
  ["Sama", 22.343, 73.1914],
  ["Karelibaug", 22.3217, 73.2063],
  ["Waghodia Road", 22.3028, 73.2371, "vaghodia"],
  ["Nizampura", 22.331, 73.1826],
  ["Vasna Road", 22.2942, 73.1493],
  ["Tarsali", 22.264, 73.2175],
  ["Ellora Park", 22.32, 73.1617],
  ["Subhanpura", 22.323, 73.155],
  ["Harni", 22.341, 73.219],
  ["Chhani", 22.354, 73.17],
  ["Gorwa", 22.3342, 73.159],
  ["Makarpura GIDC", 22.258, 73.184],
  ["Fatehgunj", 22.3238, 73.1892, "fatehganj"],
  ["Sayajigunj", 22.3077, 73.185],
  ["Race Course Circle", 22.311, 73.16],
  ["Old Padra Road", 22.2874, 73.1623, "op road"],
  ["New VIP Road", 22.325, 73.226],
  ["Bhayli", 22.288, 73.123],
  ["Diwalipura", 22.2993, 73.1507],
  ["Jetalpur Road", 22.306, 73.174],
  ["Panigate", 22.298, 73.217],
  ["Mandvi Gate", 22.3028, 73.2074],
  ["Vadodara Central Mall", 22.298, 73.1654],
  ["Inorbit Mall", 22.3237, 73.1658],
  ["EME Temple", 22.3361, 73.1945, "dashrath mandir"],
  ["Kirti Mandir", 22.307, 73.19],
  ["Ajwa Road", 22.312, 73.233],
  ["Atladara", 22.2709, 73.151],
  ["Sun Pharma Road", 22.278, 73.1452],
  ["Sevasi", 22.312, 73.113],
  ["Khanpur", 22.326, 73.112],
  ["New Alkapuri", 22.3302, 73.1351],
  ["Vasna Bhayli Road", 22.2934, 73.1343],
  ["Fatehpura", 22.307, 73.213],
  ["Pratapnagar", 22.2853, 73.2059],
  ["New Sama Road", 22.349, 73.1963],
  ["Dabhoi Road", 22.28, 73.2221],
  ["Danteshwar", 22.2716, 73.2109],
  ["Kishanwadi", 22.312, 73.224],
  ["Soma Talav", 22.2817, 73.228],
  ["Nandesari", 22.4081, 73.09],
  ["Vadsar", 22.267, 73.171],
  ["Lalbaug", 22.283, 73.196],
  ["Wadi", 22.2941, 73.213],
  ["Raopura", 22.305, 73.1996],
  ["Fatehgunj Flyover", 22.3211, 73.1881],
  ["SSG Hospital", 22.3046, 73.19, "sir sayajirao general"],
  ["Bhailal Amin General Hospital", 22.3317, 73.1661],
  ["Kashiba Children Hospital", 22.3166, 73.1953],
  ["Vadodara Bus Port", 22.3124, 73.1819],
  ["Maneja", 22.2448, 73.1909],
  ["Jambuva", 22.2389, 73.1973],
  ["Kapurai", 22.2726, 73.2445],
  ["Kalali", 22.2606, 73.1595],
  ["Bill", 22.25, 73.139],
  ["Undera", 22.358, 73.1278],
  ["Dashrath", 22.378, 73.151],
  ["Karachiya", 22.3752, 73.1108],
  ["Chhani Jakat Naka", 22.3396, 73.1752],
  ["Sama Savli Road", 22.36, 73.2025],
  ["Amit Nagar Circle", 22.326, 73.2085],
  ["Vrundavan Char Rasta", 22.302, 73.2327],
  ["Nyay Mandir", 22.3009, 73.2013],
  ["Surya Palace", 22.306, 73.1856],
  ["Genda Circle", 22.32, 73.1677],
  ["Natubhai Circle", 22.3126, 73.1539],
  ["Dumad", 22.378, 73.1842],
  ["L&T Knowledge City", 22.3643, 73.2099],
  ["Alembic City", 22.3253, 73.1676],
  ["Krishna Harmony, Gotri", 22.3231, 73.145],
  ["Koyali", 22.365, 73.112],
  ["Gotri Medical College", 22.3152, 73.136],
  ["Bapod", 22.301, 73.247],
  ["Fatehgunj Main Road", 22.323, 73.1887],
  ["Mandala", 22.3519, 73.2448],
  ["Sardar Estate", 22.316, 73.2391],
  ["Waghodia Chowkdi", 22.299, 73.2524],
  ["Vishwamitri Railway Station", 22.2817, 73.18],
  ["Sayajipura", 22.332, 73.25],
  ["Khodiyar Nagar", 22.3226, 73.2434],
  ["Manisha Chowkdi", 22.288, 73.1562],
  ["Bhayli Railway Station", 22.28, 73.119],
  ["Deep Chambers", 22.2763, 73.189],
  ["Iskcon Temple", 22.3112, 73.1551],
  ["Reliance Mega Mall", 22.2855, 73.1658],
];
export const places: Place[] = [
  ...local.map(([name, lat, lon, keys]) => ({
    name,
    lat,
    lon,
    keys,
    area: "Vadodara, Gujarat",
  })),
  ...highlights,
  {
    name: "Ajwa Garden",
    area: "Ajwa, Gujarat",
    lat: 22.372,
    lon: 73.389,
    trip: 24,
    keys: "nimeta dam water park",
  },
  {
    name: "Poicha",
    area: "Narmada, Gujarat",
    lat: 21.9667,
    lon: 73.458,
    trip: 62,
    keys: "nilkanth dham swaminarayan",
  },
  {
    name: "Jambughoda",
    area: "Panchmahal, Gujarat",
    lat: 22.36,
    lon: 73.725,
    trip: 75,
    keys: "wildlife sanctuary",
  },
  {
    name: "Dakor",
    area: "Kheda, Gujarat",
    lat: 22.7557,
    lon: 73.1493,
    trip: 68,
    keys: "ranchhodrai temple",
  },
];
export function match(p: Place, q: string) {
  const str = [p.name, p.keys, p.area, "baroda"].join(" ").toLowerCase();
  return q
    .trim()
    .toLowerCase()
    .split(/[ ,]+/)
    .every((w) => str.includes(w));
}
export const center = { lat: 22.3072, lon: 73.1812, name: "Vadodara" };
export function km(a: Place, b: Place) {
  const rad = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) *
            Math.cos(b.lat * rad) *
            Math.sin(((a.lon - b.lon) * rad) / 2) ** 2,
      ),
    )
  );
}
export function validPin(p: Place) {
  return km(center, p) <= 12 || places.some((l) => !l.trip && km(p, l) < 1.5);
}
export function canonical(p: Place): Place {
  const known = places.find((v) => v.name === p.name);
  if (known) return known;
  if (!validPin(p))
    throw Error("Choose a pin in Vadodara or a listed destination.");
  return { lat: p.lat, lon: p.lon, name: p.name, area: "Vadodara, Gujarat" };
}
export function lengthKm(a: Place, b: Place) {
  const far = a.trip ? a : b.trip ? b : null;
  if (far) {
    const near = a.trip ? b : a;
    return Math.max(
      1,
      Math.round(far.trip! + 1.14 * (km(near, far) - km(center, far))),
    );
  }
  return Math.max(1, Math.round(km(a, b) * 13.3) / 10);
}
export const price = (v: (typeof fleet)[number], distance: number) =>
  Math.round(v.base + v.rate * distance);
export const money = (f: number) => "₹" + f.toLocaleString("en-IN");
export const when = (n: number) =>
  new Date(n).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
export const ist = (n: number) =>
  new Date(n + 19800000).toISOString().slice(0, 16);
export const stamp = (s: string) => (s ? Date.parse(s + ":00+05:30") : 0);
export const active = (s: string) =>
  !["Completed", "Cancelled", "Expired"].includes(s);
export const point = (p: Place) => p.lat.toFixed(5) + "," + p.lon.toFixed(5);
export const directions = (a: Place, b: Place) =>
  "https://www.google.com/maps/dir/?api=1&origin=" +
  point(a) +
  "&destination=" +
  point(b) +
  "&travelmode=driving";
