import { db } from "../database";
import { iso, uid } from "../../shared/utils";

export const RulesService = {
  async create(data) {
    const r = { id: uid(), ...data, createdAt: iso() };
    await db.put("approval_rules", r);
    return r;
  },
  async getAll(companyId) {
    return db.find("approval_rules", (r) => r.companyId === companyId);
  },
  async delete(id) {
    await db.delete("approval_rules", id);
  },
  async getRequests(approverId) {
    return db.find("approval_requests", (r) => r.approverId === approverId);
  },
};
