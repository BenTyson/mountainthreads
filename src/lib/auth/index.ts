import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { AUTH_COOKIE_NAME } from "@/lib/constants";
import { getJwtSecret } from "@/lib/auth/secret";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function createToken(adminId: string): string {
  return jwt.sign({ adminId }, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "7d",
  });
}

export function verifyToken(token: string): { adminId: string } | null {
  const secret = getJwtSecret();
  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (typeof payload === "string" || typeof payload.adminId !== "string") {
      return null;
    }
    return { adminId: payload.adminId };
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  });
}

export async function removeAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
}

export async function getAuthToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value || null;
}

export async function getCurrentAdmin(): Promise<{ adminId: string } | null> {
  const token = await getAuthToken();
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  // A valid token is not enough: the admin must still exist
  const admin = await prisma.admin.findUnique({
    where: { id: payload.adminId },
    select: { id: true },
  });
  return admin ? { adminId: admin.id } : null;
}

// For admin pages. Call in every page: layouts don't re-run on client navigation.
export async function requireAdminPage(): Promise<void> {
  if (!(await getCurrentAdmin())) redirect("/login");
}

// For API routes. Returns a 401 response to send back, or null if allowed.
export async function requireAdminApi(): Promise<NextResponse | null> {
  if (await getCurrentAdmin()) return null;
  return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
}
