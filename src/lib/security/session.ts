import { cookies } from "next/headers";

export const ADMIN_ACTIVITY_COOKIE = "urtrip_admin_last_active";
export const ADMIN_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

export function isAdminSessionIdleExpired(
  lastActiveRaw: string | undefined,
  nowMs = Date.now()
): boolean {
  if (!lastActiveRaw) return false;
  const parsed = Number(lastActiveRaw);
  if (!Number.isFinite(parsed) || parsed <= 0) return true;
  return nowMs - parsed > ADMIN_IDLE_TIMEOUT_MS;
}

export async function touchAdminActivityCookie(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_ACTIVITY_COOKIE, String(Date.now()), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(ADMIN_IDLE_TIMEOUT_MS / 1000),
    });
  } catch {
    // Ignored in read-only Server Component contexts
  }
}

export async function clearAdminActivityCookie(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_ACTIVITY_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  } catch {
    // Ignored outside Route Handler / Server Action
  }
}
