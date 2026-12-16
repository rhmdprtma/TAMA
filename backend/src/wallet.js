import { Router } from "express";
import argon2 from "argon2";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./db.js";
import { requireAuth } from "./middleware.js";
import { normalizePhone } from "./security.js";

const router = Router();
const topupSchema = z.object({
  amount: z.number().int().refine((v) => [10000, 25000, 50000, 100000].includes(v), "Nominal tidak tersedia."),
  requestId: z.string().uuid()
});
const transferSchema = z.object({
  phone: z.string().trim().regex(/^[0-9+\s()-]{9,20}$/),
  pin: z.string().regex(/^[0-9]{6}$/),
  amount: z.number().int().min(1000).max(1000000),
  note: z.string().trim().max(80).optional().default("Transfer Sandbox"),
  requestId: z.string().uuid()
});

const rupiah = (value) => Number(value);
const serializeEntry = (entry) => ({
  id: entry.id,
  type: entry.kind,
  amount: rupiah(entry.amount),
  description: entry.description,
  reference: entry.reference,
  counterpartyPhone: entry.counterpartyPhone,
  createdAt: entry.createdAt
});

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const wallet = await prisma.wallet.upsert({
      where: { userId: req.userId },
      create: { userId: req.userId },
      update: {},
      include: { entries: { orderBy: { createdAt: "desc" }, take: 10 } }
    });
    res.set("Cache-Control", "no-store");
    res.json({ mode: "sandbox", balance: rupiah(wallet.balance), recent: wallet.entries.map(serializeEntry) });
  } catch (error) { next(error); }
});

// This endpoint is deliberately disabled in production. It creates test credits only.
router.post("/sandbox/topup", async (req, res, next) => {
  if (process.env.ENABLE_SANDBOX_TOPUP !== "true") {
    return res.status(403).json({ error: "Top up demo sedang dinonaktifkan oleh pengelola." });
  }
  const parsed = topupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Nominal atau request ID tidak valid." });
  const { amount, requestId } = parsed.data;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.ledgerEntry.findUnique({ where: { idempotencyKey: requestId } });
      if (existing) {
        const wallet = await tx.wallet.findUnique({ where: { userId: req.userId } });
        return { balance: rupiah(wallet?.balance ?? 0), duplicate: true };
      }
      const wallet = await tx.wallet.upsert({ where: { userId: req.userId }, create: { userId: req.userId }, update: {} });
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recentTopups = await tx.ledgerEntry.aggregate({
        where: { walletId: wallet.id, kind: "SANDBOX_TOPUP", createdAt: { gte: since } },
        _sum: { amount: true }
      });
      if ((recentTopups._sum.amount ?? 0n) + BigInt(amount) > 500000n) {
        throw Object.assign(new Error("Batas saldo demo Rp500.000 per 24 jam tercapai."), { statusCode: 429 });
      }
      await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: BigInt(amount) } } });
      await tx.ledgerEntry.create({ data: {
        walletId: wallet.id, kind: "SANDBOX_TOPUP", amount: BigInt(amount),
        description: "Penambahan saldo demo", reference: requestId, idempotencyKey: requestId
      } });
      const updated = await tx.wallet.findUnique({ where: { id: wallet.id } });
      return { balance: rupiah(updated.balance), duplicate: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    res.json({ mode: "sandbox", ...result, message: "Saldo demo berhasil ditambahkan. Tidak ada uang sungguhan." });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    if (error.code === "P2002") return res.status(409).json({ error: "Permintaan ini sudah diproses." });
    if (error.code === "P2034") return res.status(409).json({ error: "Transaksi bentrok. Silakan coba sekali lagi." });
    next(error);
  }
});

router.post("/sandbox/transfer", async (req, res, next) => {
  const parsed = transferSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Nomor tujuan, nominal, atau request ID tidak valid." });
  const { amount, note, requestId, pin } = parsed.data;
  const phone = normalizePhone(parsed.data.phone);
  const account = await prisma.user.findUnique({ where: { id: req.userId }, select: { pinHash: true } });
  if (!account || !(await argon2.verify(account.pinHash, pin))) return res.status(401).json({ error: "PIN transaksi salah." });
  if (phone === req.user.phone) return res.status(400).json({ error: "Tidak bisa transfer ke akun sendiri." });
  try {
    const result = await prisma.$transaction(async (tx) => {
      const prior = await tx.ledgerEntry.findUnique({ where: { idempotencyKey: requestId } });
      if (prior) {
        const wallet = await tx.wallet.findUnique({ where: { userId: req.userId } });
        return { balance: rupiah(wallet?.balance ?? 0), duplicate: true };
      }
      const recipient = await tx.user.findUnique({ where: { phone } });
      if (!recipient) throw Object.assign(new Error("Nomor tujuan belum terdaftar di TAMA Sandbox."), { statusCode: 404 });
      const recipientWallet = await tx.wallet.upsert({ where: { userId: recipient.id }, create: { userId: recipient.id }, update: {} });
      const senderWallet = await tx.wallet.upsert({ where: { userId: req.userId }, create: { userId: req.userId }, update: {} });
      const debit = await tx.wallet.updateMany({
        where: { id: senderWallet.id, balance: { gte: BigInt(amount) } },
        data: { balance: { decrement: BigInt(amount) } }
      });
      if (debit.count !== 1) throw Object.assign(new Error("Saldo Sandbox tidak mencukupi."), { statusCode: 400 });
      await tx.wallet.update({ where: { id: recipientWallet.id }, data: { balance: { increment: BigInt(amount) } } });
      await tx.ledgerEntry.createMany({ data: [
        { walletId: senderWallet.id, kind: "TRANSFER_OUT", amount: BigInt(amount), description: note || "Transfer Sandbox", reference: requestId, idempotencyKey: requestId, counterpartyPhone: phone },
        { walletId: recipientWallet.id, kind: "TRANSFER_IN", amount: BigInt(amount), description: note || "Transfer Sandbox", reference: requestId, idempotencyKey: null, counterpartyPhone: req.user.phone }
      ] });
      const updated = await tx.wallet.findUnique({ where: { id: senderWallet.id } });
      return { balance: rupiah(updated.balance), duplicate: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    res.json({ mode: "sandbox", ...result, message: "Transfer simulasi berhasil. Tidak ada uang sungguhan yang dipindahkan." });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    if (error.code === "P2002") return res.status(409).json({ error: "Permintaan ini sudah diproses." });
    if (error.code === "P2034") return res.status(409).json({ error: "Transaksi bentrok. Silakan coba lagi." });
    next(error);
  }
});

router.get("/history", async (req, res, next) => {
  try {
    const wallet = await prisma.wallet.findUnique({ where: { userId: req.userId } });
    if (!wallet) return res.json({ mode: "sandbox", transactions: [] });
    const entries = await prisma.ledgerEntry.findMany({ where: { walletId: wallet.id }, orderBy: { createdAt: "desc" }, take: 100 });
    res.set("Cache-Control", "no-store");
    res.json({ mode: "sandbox", transactions: entries.map(serializeEntry) });
  } catch (error) { next(error); }
});

export default router;
