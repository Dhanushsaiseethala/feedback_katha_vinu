import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { ADMIN_COOKIE, verifyAdminToken, type AdminClaims } from "./session-token";

export interface AdminUser {
  id: string;
  email: string;
  role: "ADMIN" | "EDITOR";
}

/** The signed-in admin, re-checked against the database (deleted admins lose access at once). */
export async function getAdmin(): Promise<AdminUser | null> {
  const store = await cookies();
  const claims: AdminClaims | null = await verifyAdminToken(store.get(ADMIN_COOKIE)?.value);
  if (!claims) return null;
  const admin = await prisma.admin.findUnique({ where: { id: claims.sub }, select: { id: true, email: true, role: true } });
  return admin ?? null;
}

/** For admin pages: redirect to the login page when not signed in. */
export async function requireAdminPage(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
