const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error, status = 400) => json({ error }, status);
const uid = () => crypto.randomUUID();
const hash = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
const plans = {
  free: { batch_limit: 1, monthly_limit: 0 },
  pro: { batch_limit: 50, monthly_limit: 500 },
  studio: { batch_limit: 200, monthly_limit: 2000 },
};
plans["pro-year"] = plans.pro;
plans["studio-year"] = plans.studio;
export async function api(request, env) {
  const url = new URL(request.url),
    p = url.pathname.slice(5),
    now = new Date().toISOString(),
    db = env.DB;
  const sql = (q, ...args) => db.prepare(q).bind(...args);
  const isPost = request.method === "POST",
    html = request.headers.get("Accept")?.includes("text/html");
  if (
    isPost &&
    request.headers.get("Origin") &&
    request.headers.get("Origin") !== url.origin
  )
    return fail("origin", 403);
  if (
    isPost !==
      [
        "auth/logout",
        "batch/authorize",
        "batch/complete",
        "batch/release",
        "_site/contact",
        "_site/events",
        "pay/webhook",
      ].includes(p) ||
    (!isPost && request.method !== "GET")
  )
    return fail("method", 405);
  if (p === "pay/webhook") {
    const secret = env.SHIPSITE_ENVIRONMENT === "production"
      ? env.PAYMENT_WEBHOOK_SECRET : env.PAYMENT_TEST_WEBHOOK_SECRET;
    const fields = (request.headers.get("stripe-signature") || "").split(",").map(v => v.trim());
    const timestamp = fields.find(v => /^t=\d+$/.test(v))?.slice(2);
    const signatures = fields.filter(v => /^v1=[0-9a-f]{64}$/i.test(v));
    if (!secret || !timestamp || !signatures.length || Math.abs(Date.now()/1000 - Number(timestamp)) > 300)
      return fail("invalid_signature");
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const raw = await request.arrayBuffer();
    const prefix = encoder.encode(timestamp + ".");
    const signed = new Uint8Array(prefix.length + raw.byteLength);
    signed.set(prefix);
    signed.set(new Uint8Array(raw), prefix.length);
    for (const field of signatures) {
      const mac = Uint8Array.from(field.slice(3).match(/../g), byte => parseInt(byte, 16));
      if (await crypto.subtle.verify("HMAC", key, mac, signed)) {
        try {
          const event = JSON.parse(new TextDecoder().decode(raw));
          if (!event?.type || !event.data?.object) return fail("invalid_event");
        } catch { return fail("invalid_json"); }
        // Never acknowledge delivery until a provider is connected for fulfillment.
        return fail("payments_not_configured", 503);
      }
    }
    return fail("invalid_signature");
  }
  let b = {};
  if (isPost) {
    if (Number(request.headers.get("content-length")) > 20000)
      return fail("too_large", 413);
    try {
      b = await request.json();
    } catch {
      if (p !== "auth/logout") return fail("invalid_json");
    }
    if (!b || typeof b !== "object") return fail("invalid_body");
  }
  if (p === "_site/events") {
    if (
      !/^[a-z][a-z_0-9]{1,55}$/.test(b.name) ||
      ["purchase", "checkout_started", "refund"].includes(b.name)
    )
      return fail("invalid_event");
    const props = Object.fromEntries(
      Object.entries(b.props || {}).filter(
        ([k, v]) =>
          /^(entrance|probe|retry|moment|where|reason|tier|tier_id|plan|product|offer|offer_id|experiment|variant|operation|capability|tool|error|duration_ms|amount_usd|value|count|format|source|device|referrer_host)$/.test(
            k,
          ) &&
          ["boolean", "number", "string"].includes(typeof v) &&
          String(v).length < 128,
      ),
    );
    await sql(
      "INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)",
      "evt_" + uid().replaceAll("-", "").slice(0, 16),
      b.name,
      String(b.path || "/")
        .split(/[?#]/)[0]
        .slice(0, 128),
      JSON.stringify(props),
      now,
      "",
    ).run();
    return json({ ok: true });
  }
  if (p === "_site/contact") {
    const { email, message, subject = "Blur Face" } = b;
    if (
      ![email, message, subject].every(
        (v) => typeof v === "string" && v.trim(),
      ) ||
      email.length > 254 ||
      !/^\S+@[^@\s]+\.\S+$/.test(email) ||
      subject.length > 150 ||
      message.length > 4000
    )
      return fail("invalid_input");
    const win = Math.floor(Date.now() / 600000),
      bucket = await hash(win + ":" + request.headers.get("cf-connecting-ip"));
    await sql("DELETE FROM rate_windows WHERE expires<?", Date.now()).run();
    if (
      (
        await sql(
          "INSERT INTO rate_windows VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits",
          bucket,
          (win + 1) * 600000,
        ).first()
      ).hits > 10
    )
      return fail("rate_limited", 429);
    const id = uid();
    await sql(
      "INSERT INTO shipsite_contact_messages(id,path,payload,created_at) VALUES(?,?,?,?)",
      id,
      "/contact/",
      JSON.stringify({ email, subject, message }),
      now,
    ).run();
    return json({ ok: true, id, stored: true });
  }
  const ready = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    cookie = (name) =>
      (request.headers.get("Cookie") || "")
        .split(";")
        .map((s) => s.trim())
        .find((s) => s.startsWith(name + "="))
        ?.slice(name.length + 1) || "";
  const redirect = (location, status = 302, token = "") => {
    const headers = new Headers({ location, "Cache-Control": "no-store" });
    for (const [key, val, extra] of [
      ["shipsite_session", token, "; HttpOnly"],
      ["shipsite_session_hint", token ? "1" : "", ""],
    ])
      headers.append(
        "Set-Cookie",
        `${key}=${val}; Path=/; Secure; SameSite=Lax; Max-Age=${token ? 604800 : 0}${extra}`,
      );
    return html || token
      ? new Response(null, { status, headers })
      : Response.json({ ok: true }, { headers });
  };
  if (p === "auth/config") return json({ sign_in_ready: ready, google: ready });
  const callback = url.origin + "/api/auth/google/callback";
  if (p === "auth/google/start") {
    if (!ready)
      return html
        ? Response.redirect(url.origin + "/?auth=not_configured", 302)
        : fail("google_not_configured", 409);
    const state = uid();
    await sql(
      "INSERT INTO oauth_states VALUES(?,?)",
      state,
      Date.now() + 600000,
    ).run();
    const location =
      "https://accounts.google.com/o/oauth2/v2/auth?" +
      new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        redirect_uri: callback,
        state,
        scope: "openid email",
        response_type: "code",
      });
    return new Response(null, {
      status: 302,
      headers: {
        location,
        "Set-Cookie": `oauth_state=${state}; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=600`,
      },
    });
  }
  if (p === "auth/google/callback") {
    const state = url.searchParams.get("state"),
      code = url.searchParams.get("code");
    if (
      !ready ||
      !state ||
      state !== cookie("oauth_state") ||
      !code ||
      !(await sql(
        "DELETE FROM oauth_states WHERE state=? AND expires>? RETURNING state",
        state,
        Date.now(),
      ).first())
    )
      return html
        ? Response.redirect(url.origin + "/login/?auth=failed")
        : fail("invalid_state");
    try {
    const tokens = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        grant_type: "authorization_code",
        code,
        redirect_uri: callback,
      }),
    }).then((r) => r.json());
    if (!tokens.id_token) return html ? Response.redirect(url.origin + "/login/?auth=failed") : fail("invalid_code");
    const profile = await fetch(
      "https://oauth2.googleapis.com/tokeninfo?id_token=" +
        encodeURIComponent(tokens.id_token),
    ).then((r) => r.json());
    if (
      profile.aud !== env.GOOGLE_CLIENT_ID ||
      !["accounts.google.com", "https://accounts.google.com"].includes(
        profile.iss,
      ) ||
      !(Number(profile.exp) > Date.now() / 1000) ||
      String(profile.email_verified) !== "true" ||
      !profile.sub ||
      !profile.email
    )
      return html ? Response.redirect(url.origin + "/login/?auth=failed") : fail("invalid_identity", 403);
    const token = uid() + uid();
    await sql(
      "INSERT INTO shipsite_sessions VALUES(?,?,?,?,?)",
      uid(),
      await hash(token),
      profile.sub,
      profile.email,
      new Date(Date.now() + 604800000).toISOString(),
    ).run();
    return redirect("/", 302, token);
    } catch {
      return html ? Response.redirect(url.origin + "/login/?auth=failed") : fail("sign_in_unavailable",503);
    }
  }
  const digest = await hash(cookie("shipsite_session"));
  if (p === "auth/logout") {
    await sql("DELETE FROM shipsite_sessions WHERE token_hash=?", digest).run();
    return redirect("/", 303);
  }
  if (p === "pay/status")
    return json({
      keysBound: false,
      ready: false,
      mode: env.SHIPSITE_ENVIRONMENT === "production" ? "live" : "test",
      project: env.SHIPSITE_PROJECT_ID,
      products: {},
    });
  if (p.startsWith("pay/") && p !== "pay/plan" && p !== "pay/portal")
    return (html || request.headers.get("Sec-Fetch-Mode") === "navigate")
      ? new Response(null, { status: 303, headers: {
          Location: "/pricing/",
          "Cache-Control": "no-store",
        } })
      : fail("payments_not_configured", 503);
  const user =
      cookie("shipsite_session") &&
      (await sql(
        "SELECT * FROM shipsite_sessions WHERE token_hash=? AND expires_at>?",
        digest,
        now,
      ).first()),
    owner = user?.user_sub;
  const sub =
      owner &&
      (await sql(
        "SELECT * FROM subscriptions WHERE user_sub=? AND expires>?",
        owner,
        now,
      ).first()),
    tier = sub?.plan || "free",
    limits = plans[tier];
  if (p === "pay/portal") {
    const state = !owner ? "signin" : !sub ? "none" : "support";
    return new Response(null, { status: 303, headers: {
      Location: `/pricing/?billing=${state}#subscription`, "Cache-Control": "no-store",
    } });
  }
  if (p === "pay/plan") return json({ plans, plan: tier, tier, active: !!sub, limits });
  if (!owner) return fail("sign_in_required", 401);
  if (p === "auth/me")
    return json({
      email: user.user_email,
      user: { email: user.user_email },
      plan: tier,
      subscription: !!sub,
    });
  let period = "",
    resets_at = null;
  if (sub) {
    const start = new Date(sub.started),
      anniversary = (n) => {
        const d = new Date(start);
        d.setUTCDate(1);
        d.setUTCMonth(n + 1);
        d.setUTCDate(0);
        d.setUTCDate(Math.min(d.getUTCDate(), start.getUTCDate()));
        return d.toISOString();
      };
    let n =
      (new Date().getUTCFullYear() - start.getUTCFullYear()) * 12 +
      new Date().getUTCMonth();
    if (anniversary(n) > now) n--;
    period = anniversary(n);
    resets_at = anniversary(n + 1);
  }
  const usage = `SELECT COALESCE(SUM(charged),0) used,COALESCE(SUM(CASE WHEN status='held' AND expires>? THEN reserved ELSE 0 END),0) reserved FROM batches WHERE owner=? AND period=?`;
  const totals = async () => {
    const { used, reserved } = await sql(usage, now, owner, period).first();
    return {
      tier,
      active: !!sub,
      ...limits,
      used,
      reserved,
      remaining: Math.max(0, limits.monthly_limit - used - reserved),
      resets_at,
    };
  };
  if (p === "batch/entitlement") return json(await totals());
  if (!sub) return fail("subscription_required", 403);
  if (p === "batch/authorize") {
    if (
      !Number.isInteger(b.count) ||
      b.count < 1 ||
      b.count > limits.batch_limit ||
      !/^[-\da-f]{36}$/i.test(b.request_id)
    )
      return fail("invalid_input");
    const expires = new Date(Date.now() + 900000).toISOString();
    await sql(
      `INSERT OR IGNORE INTO batches SELECT ?,?,?,?,?,?,'held',0 FROM (${usage}) WHERE used+reserved+?<=?`,
      uid(),
      owner,
      b.request_id,
      period,
      b.count,
      expires,
      now,
      owner,
      period,
      b.count,
      limits.monthly_limit,
    ).run();
    const row = await sql(
      "SELECT * FROM batches WHERE owner=? AND request_id=?",
      owner,
      b.request_id,
    ).first();
    if (
      !row ||
      row.status !== "held" ||
      row.expires <= now ||
      row.reserved !== b.count
    )
      return fail("quota_exceeded", 409);
    return json({
      batch_id: row.id,
      reserved: row.reserved,
      expires_at: row.expires,
      remaining: (await totals()).remaining,
    });
  }
  if (
    ["batch/complete", "batch/release"].includes(p) &&
    typeof b.batch_id === "string"
  ) {
    const count = p === "batch/complete" ? b.successful : 0;
    if (!Number.isInteger(count) || count < (p === "batch/complete" ? 1 : 0))
      return fail("invalid_input");
    const row = await sql(
      `UPDATE batches SET charged=?,status=? WHERE id=? AND owner=? AND status='held' AND reserved>=? AND expires>? RETURNING *`,
      count,
      count ? "complete" : "released",
      b.batch_id,
      owner,
      count,
      now,
    ).first();
    if (!row) return fail("batch_expired", 409);
    return json({
      charged: count,
      released: row.reserved - count,
      remaining: (await totals()).remaining,
    });
  }
  return fail("not_found", 404);
}
