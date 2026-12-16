import { Router } from "express";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "./db.js";
import { makeSessionToken, sha256, safeUser, normalizePhone } from "./security.js";

const router = Router();
const SESSION_DAYS = 7;
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000
};

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[0-9+]{9,16}$/),
  password: z.string().min(10).max(128),
  pin: z.string().regex(/^[0-9]{6}$/)
});

const loginSchema = z.object({
  phone: z.string().trim().regex(/^[0-9+]{9,16}$/),
  password: z.string().min(1).max(128)
});

async function createSession(userId, res) {
  const token = makeSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await prisma.session.create({
    data: { userId, tokenHash: sha256(token), expiresAt }
  });
  res.cookie("tama_session", token, cookieOptions);
}

router.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Data pendaftaran tidak valid." });
    }

    const { name, password, pin } = parsed.data;
    const phone = normalizePhone(parsed.data.phone);
    const exists = await prisma.user.findUnique({ where: { phone } });
    if (exists) return res.status(409).json({ error: "Nomor HP sudah terdaftar." });

    const [passwordHash, pinHash] = await Promise.all([
      argon2.hash(password, { type: argon2.argon2id }),
      argon2.hash(pin, { type: argon2.argon2id })
    ]);

    const user = await prisma.user.create({
      data: { fullName: name, phone, passwordHash, pinHash, wallet: { create: {} } }
    });
    await createSession(user.id, res);
    return res.status(201).json({ user: safeUser(user) });
  } catch (error) {
    if (error.code === "P2002") return res.status(409).json({ error: "Nomor HP sudah terdaftar." });
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Nomor HP atau kata sandi tidak valid." });

    const { password } = parsed.data;
    const phone = normalizePhone(parsed.data.phone);
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) return res.status(401).json({ error: "Nomor HP atau kata sandi salah." });

    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) return res.status(401).json({ error: "Nomor HP atau kata sandi salah." });

    await createSession(user.id, res);
    return res.json({ user: safeUser(user) });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    const token = req.cookies.tama_session;
    if (token) {
      await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
    }
    res.clearCookie("tama_session", { ...cookieOptions, maxAge: undefined });
    return res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
