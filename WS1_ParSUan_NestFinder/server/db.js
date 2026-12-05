// db.js: the ONE place that connects to PostgreSQL (Supabase).
// The connection string comes from the DATABASE_URL environment variable (SR2).
// It is never written in the code and never sent to the browser.
import pg from "pg";
import "dotenv/config";

if (!process.env.DATABASE_URL) {
  // Say what is missing, but never print the value.
  console.error("DATABASE_URL is not set. Copy server/.env.example to server/.env and fill it in.");
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // Supabase requires an encrypted connection
  max: 3, // keep it small on serverless (Vercel)
});

// An idle connection can fail (for example when Supabase restarts). Log it instead of crashing.
pool.on("error", (err) => {
  console.error("Unexpected database pool error:", err.message);
});
