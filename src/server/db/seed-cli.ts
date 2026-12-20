import { ensureDbReady } from "./bootstrap";

async function main() {
  await ensureDbReady();
  console.log("Database schema & seed verified cleanly.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
