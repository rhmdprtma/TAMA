import crypto from "node:crypto";

export function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function makeSessionToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export function safeUser(user) {
  return {
    id: user.id,
    name: user.fullName,
    phone: user.phone,
    createdAt: user.createdAt
  };
}

// Store Indonesian mobile numbers in one canonical format (+62...).
export function normalizePhone(value) {
  let digits = String(value || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('0062')) digits = digits.slice(2);
  if (digits.startsWith('62')) return `+${digits}`;
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  return `+${digits}`;
}
