const recipient = "support@blurface.org";
// Explicit rejections before acceptance; unexpected errors may have queued mail.
const retryable = new Set(["E_RATE_LIMIT_EXCEEDED", "E_DAILY_LIMIT_EXCEEDED", "E_SENDER_NOT_VERIFIED", "E_RECIPIENT_NOT_ALLOWED", "E_RECIPIENT_PLAN_RESTRICTED"]);

export async function deliverContact(env, sql, id, replyTo, text) {
  try {
    const prior = await sql("SELECT state FROM contact_mail_delivery WHERE id=?", id).first();
    if (prior && prior.state !== "failed") return prior.state;
    const from = env.CONTACT_EMAIL_FROM?.trim();
    if (!from || typeof env.CONTACT_EMAIL?.send !== "function") return "not_configured";
    // Claim before calling the provider. Do not reclaim an uncertain attempt.
    const claim = await sql(`INSERT INTO contact_mail_delivery(id,state) VALUES(?, 'unconfirmed')
      ON CONFLICT(id) DO UPDATE SET state='unconfirmed' WHERE state='failed' RETURNING id`, id).first();
    if (!claim) {
      const row = await sql("SELECT state FROM contact_mail_delivery WHERE id=?", id).first();
      return row?.state ?? "unconfirmed";
    }
    let result;
    try {
      result = await env.CONTACT_EMAIL.send({ from, to: recipient, replyTo,
        subject: `Blur Face support message (${id})`, text });
    } catch (error) {
      if (!retryable.has(error?.code)) return "unconfirmed";
      await sql("UPDATE contact_mail_delivery SET state='failed' WHERE id=?", id).run();
      return "failed";
    }
    if (!result?.messageId) return "unconfirmed";
    await sql("UPDATE contact_mail_delivery SET state='accepted', provider_id=? WHERE id=?", result.messageId, id).run();
    return "accepted";
  } catch {
    // The message has already been stored. Do not expose provider errors or PII.
    return "unconfirmed";
  }
}
