import { prisma } from "./db.js";
import { sha256, safeUser } from "./security.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies.tama_session;
    if (!token) return res.status(401).json({ error: "Silakan masuk terlebih dahulu." });

    const session = await prisma.session.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: true }
    });

    if (!session || session.expiresAt <= new Date()) {
      if (session) await prisma.session.delete({ where: { id: session.id } });
      res.clearCookie("tama_session", { path: "/" });
      return res.status(401).json({ error: "Sesi berakhir. Silakan masuk kembali." });
    }

    req.user = safeUser(session.user);
    req.userId = session.userId;
    next();
  } catch (error) {
    next(error);
  }
}
