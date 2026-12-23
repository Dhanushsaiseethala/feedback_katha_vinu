/**
 * Starts everything the end-to-end tests need:
 *   1. a PostgreSQL database — E2E_DATABASE_URL if set, otherwise a throwaway
 *      embedded PostgreSQL in .test-db/ (no installation needed)
 *   2. migrations + seed (all 10 temples + a test admin)
 *   3. the built app (`next start`) on port 3100
 * Playwright runs this automatically (see playwright.config.ts). Run `npm run build` first.
 */
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import fs from "node:fs";

const PORT = Number(process.env.E2E_PORT || 3100);
const root = path.resolve(__dirname, "..");

async function startDatabase(): Promise<{ url: string; stop: () => Promise<void> }> {
  if (process.env.E2E_DATABASE_URL) return { url: process.env.E2E_DATABASE_URL, stop: async () => {} };
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const dir = path.join(root, ".test-db", "data");
  fs.rmSync(dir, { recursive: true, force: true });
  const pg = new EmbeddedPostgres({
    databaseDir: dir,
    user: "postgres",
    password: "postgres",
    port: 54329,
    persistent: false,
    // Telugu text needs UTF-8 (Windows would otherwise default to WIN1252).
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
  });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("temple_e2e");
  return { url: "postgresql://postgres:postgres@localhost:54329/temple_e2e", stop: () => pg.stop() };
}

function run(cmd: string, args: string[], env: NodeJS.ProcessEnv) {
  const r = spawnSync(cmd, args, { cwd: root, env, stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
}

async function main() {
  const db = await startDatabase();
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    DATABASE_URL: db.url,
    DIRECT_URL: db.url,
    ADMIN_JWT_SECRET: process.env.ADMIN_JWT_SECRET || "e2e-secret-e2e-secret-e2e-secret-e2e-secret",
    ADMIN_EMAIL: "admin@test.local",
    ADMIN_PASSWORD: "test-password-123",
    PUBLIC_BASE_URL: `http://localhost:${PORT}`,
    NEXT_TELEMETRY_DISABLED: "1",
  };
  run("npx", ["prisma", "migrate", "deploy"], env);
  run("npx", ["tsx", "prisma/seed.ts", "--reset"], env);

  const next = spawn("npx", ["next", "start", "-p", String(PORT)], { cwd: root, env, stdio: "inherit", shell: process.platform === "win32" });
  const shutdown = async () => {
    next.kill();
    await db.stop().catch(() => undefined);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  next.on("exit", async (code) => {
    await db.stop().catch(() => undefined);
    process.exit(code ?? 0);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
