import { defineConfig } from "drizzle-kit";

const rawUrl = process.env.DATABASE_URL ?? "sqlite://.data/quiz.db";
const sqliteFile = rawUrl.startsWith("sqlite://")
  ? `./${rawUrl.slice("sqlite://".length).replace(/^\.[\\/]/, "")}`
  : rawUrl;

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: sqliteFile,
  },
});
