import { db } from "../database";
import { iso, uid } from "../../shared/utils";

export const ExpenseService = {
  async submit({
    submittedBy,
    companyId,
    amount,
    currency,
    companyAmount,
    category,
    description,
    date,
    merchant,
    notes,
    receiptData,
    ruleId,
  }) {
    const expense = {
      id: uid(),
      submittedBy,
      companyId,
      amount: parseFloat(amount),
      currency,
      companyAmount: parseFloat(companyAmount || amount),
      category,
      description,
      date,
      merchant: merchant || "",
      notes: notes || "",
      receiptData: receiptData || null,
      ruleId: ruleId || null,
      status: "pending",
      currentStep: 0,
      approvalHistory: [],
      submittedAt: iso(),
    };

    const requests = await this._buildApprovalRequests(expense);
    if (requests.length === 0) {
      expense.status = "approved";
    }

    await db.put("expenses", expense);
    for (const r of requests) {
      await db.put("approval_requests", r);
    }

    return { expense, requests };
  },

  async _buildApprovalRequests(expense) {
    const requests = [];
    const rule = expense.ruleId ? await db.get("approval_rules", expense.ruleId) : null;

    if (rule && rule.steps?.length > 0) {
      const step = rule.steps[0];
      for (const approverId of step.approvers) {
        requests.push({
          id: uid(),
          expenseId: expense.id,
          approverId,
          step: 0,
          status: "pending",
          comment: "",
          actedAt: null,
          createdAt: iso(),
        });
      }
    } else {
      const submitter = await db.get("users", expense.submittedBy);
      if (submitter?.managerId) {
        requests.push({
          id: uid(),
          expenseId: expense.id,
          approverId: submitter.managerId,
          step: 0,
          status: "pending",
          comment: "",
          actedAt: null,
          createdAt: iso(),
        });
      }
    }

    return requests;
  },

  async getExpenses(companyId, userId, role) {
    if (role === "admin") {
      return db.find("expenses", (e) => e.companyId === companyId);
    }
    if (role === "employee") {
      return db.find("expenses", (e) => e.submittedBy === userId);
    }

    const team = await db.find("users", (u) => u.managerId === userId && u.companyId === companyId);
    const teamIds = new Set([userId, ...team.map((u) => u.id)]);
    return db.find("expenses", (e) => e.companyId === companyId && teamIds.has(e.submittedBy));
  },

  async getExpense(id) {
    return db.get("expenses", id);
  },

  async processApproval(requestId, approverId, action, comment) {
    const request = await db.get("approval_requests", requestId);
    if (!request) throw new Error("Request not found");
    if (request.approverId !== approverId) throw new Error("Not authorized");
    if (request.status !== "pending") throw new Error("Already processed");

    const updated = { ...request, status: action, comment: comment || "", actedAt: iso() };
    await db.put("approval_requests", updated);

    const expense = await db.get("expenses", request.expenseId);
    if (!expense) throw new Error("Expense not found");

    expense.approvalHistory = [
      ...(expense.approvalHistory || []),
      { by: approverId, action, comment, at: iso(), step: request.step },
    ];

    if (action === "rejected") {
      expense.status = "rejected";
      await db.put("expenses", expense);
      return { expense, nextAction: "rejected" };
    }

    const rule = expense.ruleId ? await db.get("approval_rules", expense.ruleId) : null;
    const stepReqs = await db.find(
      "approval_requests",
      (r) => r.expenseId === expense.id && r.step === request.step,
    );
    const approvedCount = stepReqs.filter((r) => r.status === "approved").length;
    const totalCount = stepReqs.length;

    let shouldAdvance = approvedCount === totalCount;
    if (rule?.conditionalRule) {
      const cr = rule.conditionalRule;
      const pct = (approvedCount / totalCount) * 100;
      if (cr.type === "percentage" && pct >= cr.percentage) shouldAdvance = true;
      if (cr.type === "specific" && cr.specificApproverId === approverId) shouldAdvance = true;
      if (cr.type === "hybrid" && (pct >= cr.percentage || cr.specificApproverId === approverId)) {
        shouldAdvance = true;
      }
    }

    if (shouldAdvance) {
      const nextStepIdx = request.step + 1;
      const nextStep = rule?.steps?.[nextStepIdx];
      if (nextStep) {
        expense.status = "in_review";
        expense.currentStep = nextStepIdx;
        const newReqs = [];
        for (const aid of nextStep.approvers) {
          const r = {
            id: uid(),
            expenseId: expense.id,
            approverId: aid,
            step: nextStepIdx,
            status: "pending",
            comment: "",
            actedAt: null,
            createdAt: iso(),
          };
          await db.put("approval_requests", r);
          newReqs.push(r);
        }
        await db.put("expenses", expense);
        return { expense, nextAction: "advanced", newRequests: newReqs };
      }

      expense.status = "approved";
      await db.put("expenses", expense);
      return { expense, nextAction: "approved" };
    }

    expense.status = "in_review";
    await db.put("expenses", expense);
    return { expense, nextAction: "partial" };
  },
};
