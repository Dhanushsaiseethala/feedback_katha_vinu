/**
 * Create or update an admin account.
 *
 *   npm run admin:create -- someone@example.org "a-strong-password" [ADMIN|EDITOR]
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

async function main() {
  const [emailArg, password, roleArg = "ADMIN"] = process.argv.slice(2);
  const email = (emailArg || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !password) {
    console.error('Usage: npm run admin:create -- email@example.org "password" [ADMIN|EDITOR]');
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("The password must be at least 10 characters.");
    process.exit(1);
  }
  const role = roleArg.toUpperCase() === "EDITOR" ? "EDITOR" : "ADMIN";
  const prisma = new PrismaClient();
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.admin.upsert({
    where: { email },
    create: { email, passwordHash, role },
    update: { passwordHash, role },
  });
  await prisma.$disconnect();
  console.log(`Admin ${email} saved with role ${role}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
