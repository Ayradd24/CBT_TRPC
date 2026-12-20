import { ensureDbReady } from "./bootstrap";

try {
  process.loadEnvFile?.(".env.local");
} catch {
  // ignore if .env.local does not exist
}

async function main() {
  await ensureDbReady();
  console.log("Database schema & seed verified cleanly.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
