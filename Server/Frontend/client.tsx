import React from "react";
import { createRoot } from "react-dom/client";
import App from "./taxi-app";
import "leaflet/dist/leaflet.css";
import "./globals.css";
const alias: Record<string, string> = {
  "index.html": "home",
  "book-ride.html": "book",
  "account.html": "profile",
  "register.html": "login",
  "fleet.html": "vehicles",
  "about.html": "about",
  "pricing.html": "vehicles",
  "login.html": "login",
  "contact.html": "help",
};
const slug =
  (__REVIEW__ ? location.hash.slice(2) : location.pathname.slice(1)) || "home";
createRoot(document.getElementById("root")!).render(
  <App
    initial={Object.hasOwn(alias, slug) ? alias[slug] : slug}
    signIn="/login"
    signBook="/login"
    signOut="/signout"
  />,
);
