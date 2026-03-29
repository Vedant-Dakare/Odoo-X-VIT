import { db } from "../database";
import { bcryptLite, bcryptVerify, iso, sanitizeUser, uid } from "../../shared/utils";

export const AuthService = {
  _secret: "reimburse_jwt_secret_2024",
  sign(payload) {
    const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const body = btoa(JSON.stringify({ ...payload, iat: Date.now(), exp: Date.now() + 86400000 }));
    const sig = btoa(`${header}.${body}.${this._secret}`).slice(0, 32);
    return `${header}.${body}.${sig}`;
  },
  verify(token) {
    try {
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      const payload = JSON.parse(atob(parts[1]));
      if (payload.exp < Date.now()) return null;
      return payload;
    } catch {
      return null;
    }
  },
  async signup({ name, email, password, companyName, currency, currencySymbol }) {
    const existing = await db.findOne("users", (u) => u.email === email);
    if (existing) throw new Error("Email already registered");
    const hashedPw = await bcryptLite(password);
    const companyId = uid();
    const userId = uid();
    const company = { id: companyId, name: companyName, currency, currencySymbol, createdAt: iso() };
    const user = {
      id: userId,
      name,
      email,
      passwordHash: hashedPw,
      role: "admin",
      companyId,
      managerId: null,
      isManagerApprover: false,
      createdAt: iso(),
    };
    await db.put("companies", company);
    await db.put("users", user);
    const token = this.sign({ userId, companyId, role: "admin" });
    await db.put("sessions", { id: token, userId, companyId, createdAt: iso() });
    return { token, user: sanitizeUser(user), company };
  },
  async login({ email, password }) {
    const user = await db.findOne("users", (u) => u.email === email);
    if (!user) throw new Error("Invalid credentials");
    const match = await bcryptVerify(password, user.passwordHash);
    if (!match) throw new Error("Invalid credentials");
    const company = await db.get("companies", user.companyId);
    const token = this.sign({ userId: user.id, companyId: user.companyId, role: user.role });
    await db.put("sessions", { id: token, userId: user.id, companyId: user.companyId, createdAt: iso() });
    return { token, user: sanitizeUser(user), company };
  },
  async getMe(token) {
    const payload = this.verify(token);
    if (!payload) throw new Error("Unauthorized");
    const user = await db.get("users", payload.userId);
    if (!user) throw new Error("User not found");
    const company = await db.get("companies", user.companyId);
    return { user: sanitizeUser(user), company };
  },
};
