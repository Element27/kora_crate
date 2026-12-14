export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Sends transactional email via Resend REST API when `RESEND_API_KEY` is configured.
 * Falls back to structured server logging in local development when unconfigured.
 */
export async function sendEmail(payload: EmailPayload): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "KoraCrate <noreply@koracrate.dev>";

  if (!apiKey) {
    console.info("[email:dev-fallback]", {
      from,
      to: payload.to,
      subject: payload.subject,
    });
    return { sent: false };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Failed to send email (${response.status}): ${body}`);
  }

  return { sent: true };
}

export async function sendModerationApprovedEmail(params: {
  to: string;
  assetTitle: string;
  assetUrl: string;
}) {
  return sendEmail({
    to: params.to,
    subject: `Approved: "${params.assetTitle}" is now live on KoraCrate`,
    text: `Great news! Your asset pack "${params.assetTitle}" passed moderation and is now published at ${params.assetUrl}.`,
    html: `<p>Great news!</p><p>Your asset pack <strong>${params.assetTitle}</strong> passed moderation and is now live on KoraCrate.</p><p><a href="${params.assetUrl}">View your asset page</a></p>`,
  });
}

export async function sendModerationRejectedEmail(params: {
  to: string;
  assetTitle: string;
  reason: string;
  editUrl: string;
}) {
  return sendEmail({
    to: params.to,
    subject: `Action needed: "${params.assetTitle}" was not approved`,
    text: `Your asset pack "${params.assetTitle}" was declined during review.\n\nReason: ${params.reason}\n\nYou can update and resubmit at: ${params.editUrl}`,
    html: `<p>Your asset pack <strong>${params.assetTitle}</strong> was declined during review.</p><p><strong>Reason:</strong> ${params.reason}</p><p><a href="${params.editUrl}">Edit &amp; resubmit your pack</a></p>`,
  });
}

export async function sendAssetSuspendedEmail(params: {
  to: string;
  assetTitle: string;
  reason: string;
}) {
  return sendEmail({
    to: params.to,
    subject: `Policy takedown: "${params.assetTitle}" has been suspended`,
    text: `Your asset pack "${params.assetTitle}" was suspended for a policy or copyright violation.\n\nDetails: ${params.reason}`,
    html: `<p>Your asset pack <strong>${params.assetTitle}</strong> was suspended for a policy or copyright violation.</p><p><strong>Details:</strong> ${params.reason}</p>`,
  });
}
