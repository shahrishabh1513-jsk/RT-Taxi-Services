import { useState } from "react";
import { useTaxi } from "./common";
import { CarFront } from "lucide-react";
export function LoginPrompt({ book = false }: { book?: boolean }) {
  const { action } = useTaxi();
  const [register, setRegister] = useState(
    location.pathname === "/register.html",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (__REVIEW__) return;
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-RT-Client": "1" },
        body: JSON.stringify({ ...values, register }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      location.replace(
        book
          ? "/book"
          : location.pathname === "/login" ||
              location.pathname.endsWith(".html")
            ? "/profile"
            : location.pathname,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in unavailable.");
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="panel stack signin">
      <div className="emblem">
        <CarFront size={28} />
      </div>
      <h2>
        {register
          ? "Create an account"
          : book
            ? "Log in to request a ride"
            : "Welcome to RT Taxi"}
      </h2>
      {__REVIEW__ && (
        <>
          <p>
            Use the guest profile to try the full journey with example details.
            No password is needed.
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => action({ action: "guest" })}
          >
            Continue as guest
          </button>
        </>
      )}
      {register && (
        <label>
          Full name
          <input
            disabled={__REVIEW__}
            autoComplete="name"
            name="name"
            required
            minLength={2}
            maxLength={70}
          />
        </label>
      )}
      <label>
        Email address
        <input
          disabled={__REVIEW__}
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={160}
        />
      </label>
      <label>
        Password
        <input
          disabled={__REVIEW__}
          name="password"
          required
          type="password"
          minLength={12}
          maxLength={128}
          autoComplete={register ? "new-password" : "current-password"}
        />
      </label>
      {register && (
        <small>Use a unique password with at least 12 characters.</small>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button className="primary" disabled={__REVIEW__ || busy} type="submit">
        {register ? "Create account" : "Log in"}
      </button>
      <button
        className="soft"
        type="button"
        onClick={() => {
          setRegister(!register);
          setError("");
        }}
      >
        {register
          ? "Already registered? Log in"
          : "New rider? Create an account"}
      </button>
    </form>
  );
}
