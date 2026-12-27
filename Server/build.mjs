import { build } from "esbuild";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const target = process.argv[2] || "both";
if (!["both", "public", "server"].includes(target))
  throw Error("Choose public, server or both.");
const read = (f) => readFileSync(f, "utf8");
const names = [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "leaflet",
  "zod",
];
const credits = names.map((name) => {
  const f = ["LICENSE", "LICENSE.md", "LICENSE.txt"].find((n) =>
    existsSync("node_modules/" + name + "/" + n),
  );
  return (
    name +
    "\n" +
    (f ? read("node_modules/" + name + "/" + f) : "See package license.")
  );
});
writeFileSync("THIRD_PARTY.txt", credits.join("\n\n"));
async function ui(review) {
  const dir = review ? "../Public" : "web";
  const root = review ? "./" : "/";
  const html = read("Frontend/index.html").replaceAll("{{ROOT}}", root);
  const result = await build({
    entryPoints: ["Frontend/client.tsx"],
    bundle: true,
    write: false,
    outfile: "main.js",
    format: "iife",
    platform: "browser",
    target: "es2020",
    jsx: "automatic",
    minify: true,
    define: {
      __REVIEW__: String(review),
      "process.env.NODE_ENV": '"production"',
    },
    loader: { ".png": "dataurl", ".woff2": "dataurl" },
    external: ["./assets/fleet.png"],
    metafile: true,
  });
  const script = result.outputFiles.find((f) =>
    f.path.endsWith("main.js"),
  ).text;
  let style = result.outputFiles.find((f) => f.path.endsWith("main.css")).text;
  if (review) {
    style += "\n" + read("Frontend/tour.css");
    if (
      script.includes("/api/") ||
      Object.keys(result.metafile.inputs).some((p) => p.startsWith("Backend/"))
    )
      throw Error("Public output unexpectedly includes the server.");
  } else if (script.includes("Take a tour") || !script.includes("/api/taxi"))
    throw Error("Incorrect server output.");
  mkdirSync(dir, { recursive: true });
  cpSync("Frontend/assets", path.join(dir, "assets"), { recursive: true });
  writeFileSync(
    path.join(dir, "index.html"),
    review ? html.replace(/<link\s+rel="preload"[\s\S]*?\/>/, "") : html,
  );
  writeFileSync(path.join(dir, "main.css"), style);
  writeFileSync(path.join(dir, "main.js"), script);
  writeFileSync(path.join(dir, "THIRD_PARTY.txt"), credits.join("\n\n"));
  if (review)
    writeFileSync(
      path.join(dir, "READ-ME.txt"),
      read("Frontend/client-guide.txt"),
    );
  console.log(
    "Built " +
      (review
        ? "Public/index.html · standalone client tour"
        : "Server/web · connected frontend"),
  );
}
if (target !== "public") {
  await build({
    entryPoints: ["Backend/server.ts"],
    bundle: true,
    outfile: "run.cjs",
    platform: "node",
    target: "node24",
    format: "cjs",
  });
  await ui(false);
}
if (target !== "server") await ui(true);
