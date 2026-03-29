import { db } from "../database";
import { bcryptLite, iso, sanitizeUser, uid } from "../../shared/utils";

export const UserService = {
  async createUser({ name, email, password, role, managerId, companyId, isManagerApprover }) {
    const existing = await db.findOne("users", (u) => u.email === email);
    if (existing) throw new Error("Email already registered");
    const hashedPw = await bcryptLite(password);
    const user = {
      id: uid(),
      name,
      email,
      passwordHash: hashedPw,
      role,
      managerId: managerId || null,
      isManagerApprover: !!isManagerApprover,
      companyId,
      createdAt: iso(),
    };
    await db.put("users", user);
    return sanitizeUser(user);
  },
  async updateUser(id, updates) {
    const user = await db.get("users", id);
    if (!user) throw new Error("User not found");
    if (updates.password) {
      updates.passwordHash = await bcryptLite(updates.password);
      delete updates.password;
    }
    const updated = { ...user, ...updates };
    await db.put("users", updated);
    return sanitizeUser(updated);
  },
  async deleteUser(id) {
    await db.delete("users", id);
  },
  async getCompanyUsers(companyId) {
    const users = await db.find("users", (u) => u.companyId === companyId);
    return users.map(sanitizeUser);
  },
};
