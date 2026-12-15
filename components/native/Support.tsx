"use client";
import { useState } from "react";
export default function Support({ u }: { u: Record<string, string> }) {
  const [msg, set] = useState("");
  const busy = msg === u.bfSending;
  return (
    <form
      data-shipsite-contact=""
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget;
        set(u.bfSending);
        try {
          const res = await fetch("/api/_site/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form))),
          });
          if (!res.ok || !(await res.json()).ok) throw Error();
          set(u.bfSent);
          form.reset();
        } catch {
          set(u.bfFailed);
        }
      }}
    >
      <label>
        {u.bfEmail}
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        {u.bfMessage}
        <textarea rows={6} name="message" required maxLength={3000} />
      </label>
      <button type="submit" className="ss-primary" disabled={busy}>
        {busy ? u.bfSending : u.bfSend}
      </button>
      <p data-shipsite-status="" role="status" aria-live="polite">
        {msg}
      </p>
    </form>
  );
}
