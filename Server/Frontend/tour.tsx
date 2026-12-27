import { useState } from "react";
import {
  CarFront,
  MapPinned,
  CircleHelp,
  Star,
  PanelsTopLeft,
  RotateCcw,
  UserRound,
} from "lucide-react";
import { Modal, useTaxi } from "./common";
import { active, places, startTrip } from "../Shared/taxi";

export function TourBar() {
  const [open, setOpen] = useState(false);
  const { feed, action, go, update, reset, page } = useTaxi();
  const trip = feed.rides.find((r) => active(r.status));
  async function visit(next: string) {
    if (!feed.account) await action({ action: "guest" });
    if (next === "example") {
      if (trip) {
        next = "rides";
      } else {
        update({
          ...startTrip,
          origin: places[0],
          destination: places[1],
          vehicle: "sedan",
        });
        next = "book";
      }
    }
    setOpen(false);
    go(next);
  }
  const choice = (
    route: string,
    Icon: typeof UserRound,
    title: string,
    detail: string,
  ) => (
    <button key={route} className="tourChoice" onClick={() => visit(route)}>
      <Icon size={21} />
      <span>
        <b>{title}</b>
        <small>{detail}</small>
      </span>
    </button>
  );
  return (
    <>
      <div className="tourStrip">
        <div className="wrap">
          <span>
            Client preview
            <span className="tourHint"> · Example trips only</span>
          </span>
          <div className="tourActions">
            {trip && (
              <button
                onClick={() => visit(page === "driver" ? "rides" : "driver")}
              >
                {page === "driver" ? "Rider view" : "Driver view"}
              </button>
            )}
            <button className="tourStart" onClick={() => setOpen(true)}>
              <CircleHelp size={16} />
              Take a tour
            </button>
          </div>
        </div>
      </div>
      {open && (
        <Modal title="Explore RT Taxi Services" close={() => setOpen(false)}>
          <p>
            Try each part of a trip in this tab. No booking, call or payment is
            sent. Use example details only.
          </p>
          <div className="tourChoices">
            {choice(
              "example",
              MapPinned,
              trip ? "Open your current trip" : "Try a station pickup",
              trip
                ? "Check the selected route, fare and ride status."
                : "Compare fares from Vadodara Junction to the airport, then try a ride.",
            )}
            {choice(
              "driver",
              CarFront,
              "Driver centre",
              trip
                ? "Accept the request, mark arrival, enter the example PIN and finish the ride."
                : "Create a trip first to try the driver controls.",
            )}
            {choice(
              "dispatch",
              PanelsTopLeft,
              "Operations",
              "View the request queue, approve an example driver or reply to support messages.",
            )}
            {choice(
              "review",
              Star,
              "Review a ride",
              "Rate a previous trip to Pavagadh or a trip you finish here.",
            )}
            {choice(
              "profile",
              UserRound,
              "Rider profile",
              "Browse saved places and ride history with a guest account.",
            )}
          </div>
          <button
            className="soft full"
            onClick={async () => {
              await action({ action: "logout" });
              reset();
              go("home");
              setOpen(false);
            }}
          >
            <RotateCcw size={16} />
            Reset preview
          </button>
        </Modal>
      )}
    </>
  );
}
