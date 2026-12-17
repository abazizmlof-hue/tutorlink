import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { notifyOwners } from "@/lib/notifications";
import { getActiveBlock } from "@/lib/security";
import { UserRole, UserStatus } from "@prisma/client";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const cookieStore = await cookies();
  const savedState = cookieStore.get("tutorlink_oauth_state")?.value;
  cookieStore.delete("tutorlink_oauth_state");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/auth/signin?error=oauth_state_invalid", appUrl));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/auth/signin?error=google_not_configured", appUrl));
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(new URL("/auth/signin?error=oauth_token_failed", appUrl));
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await userInfoRes.json();

    if (!userInfoRes.ok || !profile.email || !profile.email_verified) {
      return NextResponse.redirect(new URL("/auth/signin?error=google_email_unverified", appUrl));
    }

    const email = String(profile.email).toLowerCase();
    const googleId = String(profile.sub);
    const name = String(profile.name || email.split("@")[0]);
    const avatarUrl = profile.picture ? String(profile.picture) : null;

    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // Never grant OWNER role from public Google signup unless user already exists in DB as OWNER
      user = await prisma.user.create({
        data: {
          name,
          email,
          googleId,
          avatarUrl,
          role: UserRole.NORMAL_USER,
          emailVerifiedAt: new Date(),
        },
      });

      const settings = await prisma.platformSetting.findUnique({ where: { id: "default" } });
      if (settings?.notifyOnNewUser ?? true) {
        await notifyOwners({
          type: "NEW_USER_REGISTERED",
          titleAr: "تسجيل مستخدم جديد عبر Google",
          titleFr: "Nouvel utilisateur (Google)",
          titleEn: "New user registered via Google",
          bodyAr: `انضم المستخدم ${user.name} (${user.email}) عبر حساب Google.`,
          bodyFr: `${user.name} (${user.email}) s'est inscrit via Google.`,
          bodyEn: `${user.name} (${user.email}) signed up with Google.`,
          link: "/owner/users",
        });
      }
    } else {
      if (user.status === UserStatus.SUSPENDED) {
        return NextResponse.redirect(new URL("/auth/signin?error=account_suspended", appUrl));
      }
      if (await getActiveBlock("", email)) {
        return NextResponse.redirect(new URL("/auth/signin?error=account_blocked", appUrl));
      }
      if (!user.googleId || (avatarUrl && !user.avatarUrl) || !user.emailVerifiedAt) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            googleId: user.googleId || googleId,
            avatarUrl: user.avatarUrl || avatarUrl,
            emailVerifiedAt: user.emailVerifiedAt || new Date(),
          },
        });
      }
    }

    const sessionToken = await createSessionToken(user.id, user.role, user.tokenVersion);
    await setSessionCookie(sessionToken, user.role);

    // Owner goes straight to Owner Dashboard; normal user returns to homepage
    const destination = user.role === UserRole.OWNER ? "/owner" : "/";
    return NextResponse.redirect(new URL(destination, appUrl));
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(new URL("/auth/signin?error=oauth_error", appUrl));
  }
}
