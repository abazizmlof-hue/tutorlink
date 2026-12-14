interface ResetEmailInput {
  to: string;
  name: string;
  resetUrl: string;
}

/**
 * Sends the password reset link through Resend (https://resend.com).
 * If RESEND_API_KEY is not set, the link is written to the server log instead,
 * so the owner can still deliver it manually.
 */
export async function sendPasswordResetEmail({ to, name, resetUrl }: ResetEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "TutorLink <onboarding@resend.dev>";

  if (!apiKey) {
    console.warn(`[email] RESEND_API_KEY is not set. Reset link for ${to}: ${resetUrl}`);
    return { sent: false as const };
  }

  const html = `
    <div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8;color:#0f172a">
      <h2>إعادة تعيين كلمة المرور</h2>
      <p>مرحباً ${name || ""}،</p>
      <p>وصلنا طلب لإعادة تعيين كلمة المرور في حسابك على TutorLink.</p>
      <p>
        <a href="${resetUrl}" style="display:inline-block;background:#0f766e;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">
          تعيين كلمة مرور جديدة
        </a>
      </p>
      <p style="font-size:13px;color:#475569">الرابط صالح لمدة ساعة واحدة. إذا لم تطلب هذا، تجاهل الرسالة.</p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "إعادة تعيين كلمة المرور - TutorLink",
        html,
      }),
    });

    if (!res.ok) {
      console.error("[email] Resend error:", res.status, await res.text());
      return { sent: false as const };
    }

    return { sent: true as const };
  } catch (err) {
    console.error("[email] Failed to send reset email:", err);
    return { sent: false as const };
  }
}
