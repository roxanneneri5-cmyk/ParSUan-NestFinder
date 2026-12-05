// index.js: creates the Express app (middleware + routes) and starts it.
import "dotenv/config";
import express from "express";
import cors from "cors";
import routes from "./routes.js";

const app = express();

// CORS: only the React site may call this API from a browser.
// A trailing "/" is removed because the browser's Origin never has one.
const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
app.use(cors({ origin: clientUrl }));

app.use(express.json({ limit: "100kb" })); // read JSON request bodies

app.use("/api", routes);

// Any other URL
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Last-resort error handler (the 4 parameters are what mark it as an error handler).
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(400).json({ error: "The request body is not valid" });
  }
  console.error("Unhandled error:", err); // details stay in the server log (SR5)
  return res.status(500).json({ error: "Something went wrong. Please try again later." });
});

// On your laptop: run a normal server. On Vercel: do not listen, just export the app.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
}

export default app;
