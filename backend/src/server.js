import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import authRouter from "./auth.js";
import walletRouter from "./wallet.js";
import { requireAuth } from "./middleware.js";
import { prisma } from "./db.js";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1)
});
const envCheck = envSchema.safeParse(process.env);
if (!envCheck.success) {
  console.error("Konfigurasi wajib belum lengkap. Periksa file .env.");
  process.exit(1);
}

const app = express();
const port = Number(process.env.PORT || 3000);

app.disable("x-powered-by");
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host) {
        return res.status(403).json({ error: "Permintaan lintas situs ditolak." });
      }
    } catch {
      return res.status(403).json({ error: "Origin permintaan tidak valid." });
    }
  }
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Terlalu banyak percobaan. Coba lagi nanti." }
});

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected", service: "TAMA API", mode: "sandbox" });
  } catch {
    res.status(503).json({ status: "degraded", database: "unavailable", service: "TAMA API" });
  }
});

const walletLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Terlalu banyak aktivitas. Coba lagi sebentar." }
});
const transferPinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Terlalu banyak percobaan PIN. Coba lagi 15 menit." }
});

app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api/auth", authLimiter, authRouter);
app.use("/api/wallet/sandbox/transfer", transferPinLimiter);
app.use("/api/wallet", walletLimiter, walletRouter);

app.get("/api/me", requireAuth, (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ user: req.user });
});

app.use("/api", (_req, res) => res.status(404).json({ error: "Endpoint API tidak ditemukan." }));

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
// Do not expose backend source, package metadata, or deployment files as static assets.
app.use("/backend", (_req, res) => res.status(404).send("Not found"));
app.use((req, res, next) => {
  const pathname = req.path;
  if (pathname.startsWith("/backend") || /\.(?:md|json|ya?ml|toml|env|sql|prisma)$/i.test(pathname) || pathname.includes(".git")) {
    return res.status(404).send("Not found");
  }
  next();
});
app.use(express.static(projectRoot, {
  index: "index.html",
  extensions: ["html"],
  dotfiles: "ignore",
  setHeaders(res, filePath) {
    if (/\.(?:html|js|css)$/i.test(filePath)) res.setHeader("Cache-Control", "no-cache");
    else res.setHeader("Cache-Control", "public, max-age=86400");
  }
}));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Terjadi kesalahan server." });
});

const server = app.listen(port, () => {
  console.log(`TAMA API berjalan di http://localhost:${port}`);
});

let isShuttingDown = false;
async function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
