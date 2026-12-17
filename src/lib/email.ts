interface MailInput {
  to: string;
  subject: string;
  html: string;
}

/** Sends one email through Brevo, or Resend when Brevo is not configured. Returns false on failure. */
async function sendEmail({ to, subject, html }: MailInput) {
  const brevoKey = process.env.BREVO_API_KEY;
  const resendKey = process.env.RESEND_API_KEY;

  if (!brevoKey && !resendKey) {
    console.warn(`[email] No email provider configured. Skipped: ${subject} -> ${to}`);
    return false;
  }

  try {
    const res = brevoKey
      ? await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "api-key": brevoKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sender: { name: "TutorLink", email: "abazizmlof@gmail.com" },
            to: [{ email: to }],
            subject,
            htmlContent: html,
          }),
        })
      : await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || "TutorLink <onboarding@resend.dev>",
            to: [to],
            subject,
            html,
          }),
        });

    if (!res.ok) {
      console.error("[email] Provider error:", brevoKey ? "brevo" : "resend", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] Failed to send email:", err);
    return false;
  }
}

const wrapHtml = (body: string) => `
  <div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8;color:#0f172a">
    ${body}
  </div>
`;

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: {
  to: string;
  name: string;
  resetUrl: string;
}) {
  const html = wrapHtml(`
    <h2>إعادة تعيين كلمة المرور</h2>
    <p>مرحباً ${name || ""}،</p>
    <p>وصلنا طلب لإعادة تعيين كلمة المرور في حسابك على TutorLink.</p>
    <p>
      <a href="${resetUrl}" style="display:inline-block;background:#0f766e;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">
        تعيين كلمة مرور جديدة
      </a>
    </p>
    <p style="font-size:13px;color:#475569">الرابط صالح لمدة ساعة واحدة. إذا لم تطلب هذا، تجاهل الرسالة.</p>
  `);
  return { sent: await sendEmail({ to, subject: "إعادة تعيين كلمة المرور - TutorLink", html }) };
}

export async function sendVerificationEmail({
  to,
  name,
  code,
}: {
  to: string;
  name: string;
  code: string;
}) {
  const html = wrapHtml(`
    <h2>تفعيل حسابك في TutorLink</h2>
    <p>مرحباً ${name || ""}،</p>
    <p>أدخل هذا الكود لتفعيل بريدك الإلكتروني:</p>
    <p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#0f766e">${code}</p>
    <p style="font-size:13px;color:#475569">الكود صالح لمدة 10 دقائق. إذا لم تطلب التسجيل، تجاهل الرسالة.</p>
  `);
  return { sent: await sendEmail({ to, subject: `كود التحقق ${code} - TutorLink`, html }) };
}
