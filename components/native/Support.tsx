"use client";
import { useRef, useState } from "react";
export default function Support({ u }: { u: Record<string, string> }) {
  const [msg, set] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const attempt = useRef<{ fields: string; id: string } | null>(null);
  return (
    <form
      data-shipsite-contact=""
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending.current) return;
        const form = e.currentTarget;
        pending.current = true;
        setBusy(true);
        set(u.bfSending);
        try {
          const fields = Object.fromEntries(new FormData(form));
          const key = JSON.stringify(fields);
          if (attempt.current?.fields !== key) {
            attempt.current = { fields: key, id: crypto.randomUUID() };
          }
          const res = await fetch("/api/_site/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...fields, submissionId: attempt.current.id }),
          });
          if (res.status === 429) {
            set(u.bfContactLimit);
            return;
          }
          const result = await res.json();
          if (!res.ok || !result.ok || !result.stored) throw Error();
          if (result.delivery === "accepted") {
            set(u.bfSent);
            form.reset();
            attempt.current = null;
          } else {
            set(result.delivery === "not_configured" ? u.bfMailUnavailable :
              result.delivery === "failed" ? u.bfMailFailed : u.bfMailUnconfirmed);
          }
        } catch {
          set(u.bfFailed);
        } finally {
          pending.current = false;
          setBusy(false);
        }
      }}
    >
      <label>
        {u.bfEmail}
        <input type="email" name="email" autoComplete="email" required readOnly={busy} maxLength={254} />
      </label>
      <label>
        {u.bfMessage}
        <textarea rows={6} name="message" required maxLength={3000} readOnly={busy} />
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
