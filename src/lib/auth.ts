import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./prisma";
import { UserRole, UserStatus } from "@prisma/client";

const SESSION_COOKIE_NAME = "tutorlink_session";

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET is not configured");
    }
    return new TextEncoder().encode("tutorlink-dev-secret-change-in-production-9f4e2a8c1b7d");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  role: UserRole;
  tv?: number;
  exp?: number;
}

/** Owner sessions are shorter: 12 hours. Other users: 3 days. */
export function sessionMaxAge(role: UserRole) {
  return role === UserRole.OWNER ? 60 * 60 * 12 : 60 * 60 * 24 * 3;
}

export async function createSessionToken(userId: string, role: UserRole, tokenVersion = 0) {
  return new SignJWT({ userId, role, tv: tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(role === UserRole.OWNER ? "12h" : "3d")
    .sign(getSecretKey());
}

export async function setSessionCookie(token: string, role: UserRole = UserRole.NORMAL_USER) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAge(role),
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecretKey());
    const userId = payload.userId as string | undefined;
    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
        status: true,
        canReview: true,
        tokenVersion: true,
        preferredLang: true,
        createdAt: true,
        teacherProfile: {
          select: {
            id: true,
            fullName: true,
            isSearchVisible: true,
            subscriptions: {
              orderBy: { endDate: "desc" },
              take: 1,
              select: {
                id: true,
                planType: true,
                status: true,
                startDate: true,
                endDate: true,
                price: true,
              },
            },
          },
        },
      },
    });

    if (!user || user.status === UserStatus.SUSPENDED) {
      return null;
    }

    // Reject tokens issued before a password change (tokenVersion mismatch).
    if ((payload.tv ?? 0) !== user.tokenVersion) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError("UNAUTHORIZED", 401);
  }
  return user;
}

export async function requireOwner() {
  const user = await requireAuth();
  if (user.role !== UserRole.OWNER) {
    throw new AuthError("FORBIDDEN_OWNER_ONLY", 403);
  }
  return user;
}

export async function requireTeacher() {
  const user = await requireAuth();
  if (user.role !== UserRole.TEACHER && user.role !== UserRole.OWNER) {
    throw new AuthError("FORBIDDEN_TEACHER_ONLY", 403);
  }
  if (!user.teacherProfile) {
    throw new AuthError("TEACHER_PROFILE_NOT_FOUND", 404);
  }
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}
