import { deliverContact } from "./contact-mail.mjs";
import { billing } from "./billing.mjs";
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
  let b = {};
  if (isPost && p !== "pay/webhook") {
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
      ["purchase", "checkout_started", "refund", "first_paid_use"].includes(b.name)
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
      !/^[^@\s,<>\x00-\x1f\x7f]+@[^@\s,<>\x00-\x1f\x7f]+\.[^@\s,<>\x00-\x1f\x7f]+$/.test(email) ||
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
    if (b.submissionId !== undefined && (
      typeof b.submissionId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(b.submissionId)
    )) return fail("invalid_submission_id");
    const id = b.submissionId ?? uid();
    const payload = JSON.stringify({ email, subject, message });
    const inserted = await sql(
      "INSERT INTO shipsite_contact_messages(id,path,payload,created_at) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING",
      id, "/contact/", payload, now,
    ).run();
    if (!inserted.meta.changes) {
      const saved = await sql("SELECT payload FROM shipsite_contact_messages WHERE id=?", id).first();
      if (saved?.payload !== payload) return fail("submission_conflict", 409);
    }
    const delivery = await deliverContact(env, sql, id, email, message);
    return json({ ok: true, id, stored: true, delivery });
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
    const plan = url.searchParams.get("plan");
    const state = uid() + (url.searchParams.get("return") === "portal" ? ".portal" : plan && plan !== "free" && Object.hasOwn(plans, plan) ? "." + plan : "");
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
        ? Response.redirect(url.origin + "/?auth=failed")
        : fail("invalid_state");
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
    if (!tokens.id_token) return fail("invalid_code");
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
      return fail("invalid_identity", 403);
    const token = uid() + uid();
    await sql(
      "INSERT INTO shipsite_sessions VALUES(?,?,?,?,?)",
      uid(),
      await hash(token),
      profile.sub,
      profile.email,
      new Date(Date.now() + 604800000).toISOString(),
    ).run();
    const plan = state.split(".")[1];
    if (plan === "portal") return redirect("/api/pay/portal", 302, token);
    return redirect(plan ? "/api/pay/checkout?plan=" + encodeURIComponent(plan) : "/", 302, token);
  }
  const digest = await hash(cookie("shipsite_session"));
  if (p === "auth/logout") {
    await sql("DELETE FROM shipsite_sessions WHERE token_hash=?", digest).run();
    return redirect("/", 303);
  }
  const user =
      cookie("shipsite_session") &&
      (await sql(
        "SELECT * FROM shipsite_sessions WHERE token_hash=? AND expires_at>?",
        digest,
        now,
      ).first()),
    guestToken = cookie('__Host-bf_guest'),
    guest = guestToken ? 'guest:' + await hash(guestToken) : null;
  let owner = user?.user_sub || guest;
  if (user?.user_email) {
    const restored = await sql(`SELECT o.owner FROM billing_guest_identity g
      JOIN billing_orders o ON o.id=g.order_id JOIN subscriptions s ON s.user_sub=o.owner
      WHERE g.email_hash=? AND o.state='active' AND o.project=? AND o.mode=? AND s.expires>?
        AND o.owner LIKE 'guest:%' AND o.subscription IS NOT NULL AND s.plan=o.tier
      AND NOT EXISTS (SELECT 1 FROM subscriptions WHERE user_sub=? AND expires>?)
      ORDER BY o.created DESC LIMIT 1`, await hash(user.user_email.trim().toLowerCase()),
      env.SHIPSITE_PROJECT_ID || '', env.SHIPSITE_ENVIRONMENT==='production'?'live':'test', now, owner, now).first();
    if (restored) owner = restored.owner;
  }
  if (p.startsWith("pay/") || p === "auth/me") {
    const result = await billing({req: request, env, url, p, owner, sql, hash, json, fail});
    if (result) return result;
  }
  const sub =
      owner &&
      (await sql(
        "SELECT * FROM subscriptions WHERE user_sub=? AND expires>?",
        owner,
        now,
      ).first()),
    tier = sub?.plan || "free",
    limits = plans[tier];
  if (p === "pay/plan") {
    const catalog=Object.fromEntries(Object.entries(plans).map(([id,limits])=>[id,{limits}]));
    if (!user && !sub) return json({ plans:catalog, plan: "free", tier: "free", limits: plans.free });
    return json({ plans:catalog, limits, plan: tier, tier, active: !!sub });
  }
  if (p === "batch/entitlement" && (!owner || (!user && !sub))) return json({ active:false, remaining:0, batch_limit:0 });
  if (!owner || (!user && (!sub || p === "auth/me"))) return fail("sign_in_required", 401);
  if (p === "auth/me")
    return json({
      email: user.user_email,
      user: { email: user.user_email },
      plan: tier,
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
    const expires = new Date(Math.min(Date.now() + 900000, Date.parse(resets_at), Date.parse(sub.expires))).toISOString();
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
      row.period !== period ||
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
    const consume = sql(
      `UPDATE batches SET charged=?,status=? WHERE id=? AND owner=? AND period=? AND status='held' AND reserved>=? AND expires>? RETURNING *`,
      count,
      count ? "complete" : "released",
      b.batch_id,
      owner,
      period,
      count,
      now,
    );
    const statements = [consume];
    if (count && sub && tier !== 'free') {
      statements.push(sql(
        `INSERT OR IGNORE INTO shipsite_events(id,name,path,props,occurred_at,sid)
         SELECT ?, 'first_paid_use', '/', ?, ?, '' WHERE changes() > 0`,
        await hash(`first_paid_use:${owner}:${sub.started}`), JSON.stringify({plan:tier}), now,
      ));
    }
    const [result] = await db.batch(statements);
    const row = result.results[0] ?? await sql("SELECT * FROM batches WHERE id=? AND owner=? AND status=? AND charged=?",b.batch_id,owner,count?'complete':'released',count).first();
    if (!row) return fail("batch_expired", 409);
    return json({
      charged: count,
      released: row.reserved - count,
      remaining: (await totals()).remaining,
    });
  }
  return fail("not_found", 404);
}
