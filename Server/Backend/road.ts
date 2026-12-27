import { z } from "zod";
import { canonical, km } from "../Shared/taxi";
import type { Place } from "../Shared/taxi";
export type Line = {
  distance: number;
  minutes: number;
  points: [number, number][];
};
const stop = z.object({
  name: z.string().min(1).max(100),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});
export async function road(
  base: string | undefined,
  origin: unknown,
  destination: unknown,
): Promise<Line | null> {
  if (!base?.startsWith("https://")) return null;
  try {
    const a = canonical(stop.parse(origin)),
      b = canonical(stop.parse(destination));
    if (a.trip && b.trip) return null;
    const coord = (p: Place) => p.lon.toFixed(5) + "," + p.lat.toFixed(5);
    const url =
      base.replace(/\/+$/, "") +
      "/route/v1/driving/" +
      coord(a) +
      ";" +
      coord(b) +
      "?overview=simplified&geometries=geojson";
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4500),
      redirect: "error",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { routes?: unknown[] };
    const r = z
      .object({
        distance: z.number().min(50).max(250000),
        duration: z.number().positive(),
        geometry: z.object({
          coordinates: z
            .array(z.tuple([z.number(), z.number()]))
            .min(2)
            .max(12000),
        }),
      })
      .parse(data.routes?.[0]);
    if (r.distance < km(a, b) * 750) return null;
    return {
      distance: Math.round(r.distance / 100) / 10,
      minutes: Math.ceil(r.duration / 60),
      points: r.geometry.coordinates.map(([x, y]) => [y, x]),
    };
  } catch {
    return null;
  }
}
