import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { Spinner } from "../components/common";
import { db, ExpenseService, OCRService, RulesService, UserService } from "../../server";
import { CAT_ICONS, CATEGORIES, STATUS_COLOR, STATUS_ICON } from "../../shared/constants";
import { fmtDate, fmtMoney, sanitizeUser } from "../../shared/utils";

export function DashboardPage() {
  const { user, company, setPage } = useApp();
  const [data, setData] = useState({ expenses: [], pending: 0, totalAmt: 0, approvedAmt: 0, byStatus: {}, byCategory: {}, recent: [] });

  useEffect(() => {
    (async () => {
      const expenses = await ExpenseService.getExpenses(company.id, user.id, user.role);
      const pendingReqs = await RulesService.getRequests(user.id);
      const pending = pendingReqs.filter((r) => r.status === "pending").length;
      const totalAmt = expenses.reduce((s, e) => s + (e.companyAmount || 0), 0);
      const approvedAmt = expenses.filter((e) => e.status === "approved").reduce((s, e) => s + (e.companyAmount || 0), 0);
      const byStatus = {};
      const byCategory = {};
      expenses.forEach((e) => {
        byStatus[e.status] = (byStatus[e.status] || 0) + 1;
        byCategory[e.category] = (byCategory[e.category] || 0) + 1;
      });
      const recent = [...expenses].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)).slice(0, 6);
      setData({ expenses, pending, totalAmt, approvedAmt, byStatus, byCategory, recent });
    })();
  }, [user, company]);

  const stats = [
    { label: "Total Expenses", value: data.expenses.length, icon: "🧾", color: "var(--accent)", sub: "submitted" },
    { label: "Pending Approvals", value: data.pending, icon: "⏳", color: "var(--warn)", sub: "waiting", action: () => setPage("approvals") },
    { label: "Total Claimed", value: fmtMoney(data.totalAmt, company.currencySymbol), icon: "💰", color: "var(--success)", sub: company.currency },
    { label: "Approved Amount", value: fmtMoney(data.approvedAmt, company.currencySymbol), icon: "✅", color: "#818CF8", sub: company.currency },
  ];

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "14px", marginBottom: "22px" }}>
        {stats.map((s, i) => (
          <div
            key={i}
            className={`card fade-up stagger-${i + 1}`}
            onClick={s.action}
            style={{ cursor: s.action ? "pointer" : "default", transition: "all 0.2s" }}
            onMouseEnter={(e) => s.action && ((e.currentTarget.style.borderColor = "var(--border2)"), (e.currentTarget.style.transform = "translateY(-2px)"))}
            onMouseLeave={(e) => s.action && ((e.currentTarget.style.borderColor = "var(--border)"), (e.currentTarget.style.transform = "translateY(0)"))}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: "22px", marginBottom: "10px" }}>{s.icon}</div>
                <div style={{ color: s.color, fontSize: "24px", fontWeight: 800, lineHeight: 1 }}>{s.value}</div>
                <div style={{ color: "var(--text2)", fontSize: "12px", marginTop: "6px" }}>{s.label}</div>
              </div>
              <span style={{ color: "var(--text3)", fontSize: "10px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginTop: "4px" }}>{s.sub}</span>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "14px" }}>
        <div className="card fade-up stagger-2">
          <h3 style={{ color: "var(--text)", fontSize: "14px", fontWeight: 700, marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--accent)", display: "inline-block" }} /> Status Breakdown
          </h3>
          {Object.entries(data.byStatus).map(([status, count]) => {
            const pct = data.expenses.length ? (count / data.expenses.length) * 100 : 0;
            return (
              <div key={status} style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                  <span style={{ color: "var(--text2)", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                    {STATUS_ICON[status]} <span style={{ textTransform: "capitalize" }}>{status.replace("_", " ")}</span>
                  </span>
                  <span style={{ color: STATUS_COLOR[status], fontWeight: 700, fontSize: "13px" }}>{count}</span>
                </div>
                <div style={{ height: "5px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: STATUS_COLOR[status], borderRadius: "3px", transition: "width 0.5s ease" }} />
                </div>
              </div>
            );
          })}
          {Object.keys(data.byStatus).length === 0 && <div style={{ color: "var(--text3)", fontSize: "13px", textAlign: "center", padding: "20px" }}>No expenses yet</div>}
        </div>

        <div className="card fade-up stagger-3">
          <h3 style={{ color: "var(--text)", fontSize: "14px", fontWeight: 700, marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--success)", display: "inline-block" }} /> Recent Expenses
          </h3>
          {data.recent.map((e, i) => (
            <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: i < data.recent.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "34px", height: "34px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", flexShrink: 0 }}>
                  {CAT_ICONS[e.category] || "📋"}
                </div>
                <div>
                  <div style={{ color: "var(--text)", fontSize: "13px", fontWeight: 600 }}>
                    {e.description?.slice(0, 28) || "Expense"}
                    {e.description?.length > 28 ? "..." : ""}
                  </div>
                  <div style={{ color: "var(--text2)", fontSize: "11px" }}>{fmtDate(e.date)}</div>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ color: "var(--text)", fontSize: "13px", fontWeight: 700 }}>{fmtMoney(e.companyAmount, company.currencySymbol)}</div>
                <span className="badge" style={{ background: `${STATUS_COLOR[e.status]}20`, color: STATUS_COLOR[e.status], fontSize: "10px" }}>
                  {STATUS_ICON[e.status]} {e.status.replace("_", " ")}
                </span>
              </div>
            </div>
          ))}
          {data.recent.length === 0 && <div style={{ color: "var(--text3)", fontSize: "13px", textAlign: "center", padding: "20px" }}>No activity yet</div>}
        </div>
      </div>

      {Object.keys(data.byCategory).length > 0 && (
        <div className="card fade-up" style={{ marginTop: "14px" }}>
          <h3 style={{ color: "var(--text)", fontSize: "14px", fontWeight: 700, marginBottom: "16px" }}>Expenses by Category</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {Object.entries(data.byCategory)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, cnt]) => (
                <div key={cat} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 14px", background: "rgba(255,255,255,0.04)", borderRadius: "20px", border: "1px solid var(--border)" }}>
                  <span>{CAT_ICONS[cat] || "📋"}</span>
                  <span style={{ color: "var(--text2)", fontSize: "12px" }}>{cat}</span>
                  <span style={{ color: "var(--accent)", fontWeight: 700, fontSize: "12px" }}>{cnt}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SubmitPage() {
  const { user, company, notify, convert, currencies, setPage } = useApp();
  const [form, setForm] = useState({ amount: "", currency: company.currency, category: "", description: "", date: new Date().toISOString().slice(0, 10), merchant: "", notes: "" });
  const [companyAmt, setCompanyAmt] = useState(null);
  const [converting, setConverting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ocr, setOcr] = useState({ loading: false, preview: null, rawData: null, error: null });
  const [rules, setRules] = useState([]);
  const [selectedRule, setSelectedRule] = useState("");
  const fileRef = useRef();
  const f = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    RulesService.getAll(company.id).then(setRules);
  }, [company.id]);

  useEffect(() => {
    if (!form.amount || isNaN(form.amount)) {
      setCompanyAmt(null);
      return;
    }
    setConverting(true);
    convert(parseFloat(form.amount), form.currency, company.currency).then((v) => {
      setCompanyAmt(v);
      setConverting(false);
    });
  }, [form.amount, form.currency, company.currency]);

  const handleOCR = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    fileRef.current.value = "";
    setOcr({ loading: true, preview: null, rawData: null, error: null });
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target.result;
      setOcr((p) => ({ ...p, preview: dataUrl }));
      try {
        const result = await OCRService.scanReceipt(file);
        setOcr((p) => ({ ...p, loading: false, rawData: result }));
        setForm((p) => ({
          ...p,
          amount: result.amount?.toString() || p.amount,
          currency: result.currency || p.currency,
          date: result.date || p.date,
          description: result.description || result.merchant || p.description,
          category: CATEGORIES.includes(result.category) ? result.category : p.category,
          merchant: result.merchant || p.merchant,
          notes: result.notes || p.notes,
        }));
        notify(`✨ OCR complete! ${result.merchant ? `Found: ${result.merchant}` : "Receipt scanned successfully"}`);
      } catch (err) {
        setOcr((p) => ({ ...p, loading: false, error: err.message }));
        notify("OCR failed: " + err.message, "error");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!form.amount || !form.category || !form.description || !form.date) {
      notify("Fill all required fields", "error");
      return;
    }
    setSubmitting(true);
    try {
      const finalCompanyAmt = await convert(parseFloat(form.amount), form.currency, company.currency);
      await ExpenseService.submit({
        submittedBy: user.id,
        companyId: company.id,
        amount: form.amount,
        currency: form.currency,
        companyAmount: finalCompanyAmt,
        category: form.category,
        description: form.description,
        date: form.date,
        merchant: form.merchant,
        notes: form.notes,
        receiptData: ocr.preview ? { preview: ocr.preview, ocr: ocr.rawData } : null,
        ruleId: selectedRule || null,
      });
      notify("Expense submitted for approval!");
      setPage("expenses");
    } catch (e) {
      notify(e.message, "error");
    }
    setSubmitting(false);
  };

  const currSym = currencies.find((c) => c.code === form.currency)?.symbol || form.currency;

  return (
    <div style={{ width: "90%" }} className="fade-up">
      <div style={{ background: "rgba(79,142,247,0.06)", border: "1px dashed rgba(79,142,247,0.35)", borderRadius: "var(--radius)", padding: "24px", marginBottom: "20px", textAlign: "center" }}>
        <div style={{ fontSize: "36px", marginBottom: "10px" }}>📸</div>
        <h3 style={{ color: "var(--accent)", fontSize: "16px", fontWeight: 700, marginBottom: "6px" }}>AI-Powered Receipt Scanner</h3>
        <p style={{ color: "var(--text2)", fontSize: "13px", marginBottom: "16px", lineHeight: "1.5" }}>
          Upload any receipt photo and OCR will automatically extract
          <br />
          amount, date, merchant, items and fill all expense fields instantly.
        </p>
        <input ref={fileRef} type="file" accept="image/*,image/heic,image/heif" onChange={handleOCR} style={{ display: "none" }} />
        <button className="btn btn-primary" onClick={() => fileRef.current.click()} disabled={ocr.loading} style={{ fontSize: "14px", padding: "11px 24px" }}>
          {ocr.loading ? <><Spinner /> Scanning with AI...</> : "📷 Scan Receipt"}
        </button>

        {ocr.loading && (
          <div style={{ marginTop: "16px", color: "var(--text2)", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
            <Spinner size={12} /> Analyzing receipt...
          </div>
        )}

        {ocr.error && <div style={{ marginTop: "12px", color: "var(--danger)", fontSize: "13px" }}>⚠️ {ocr.error}</div>}

        {ocr.preview && (
          <div style={{ marginTop: "16px", display: "flex", gap: "16px", alignItems: "flex-start", justifyContent: "center", flexWrap: "wrap" }}>
            <div>
              <div style={{ color: "var(--text2)", fontSize: "11px", marginBottom: "6px", fontWeight: 600 }}>UPLOADED RECEIPT</div>
              <div
                style={{
                  position: "relative",
                  display: "inline-block",
                  borderRadius: "10px",
                  overflow: "hidden",
                  boxShadow: ocr.loading ? "0 0 0 1px rgba(16,185,129,0.5), 0 0 20px rgba(16,185,129,0.25)" : "none",
                }}
              >
                <img
                  src={ocr.preview}
                  alt="Receipt"
                  style={{
                    maxHeight: "160px",
                    maxWidth: "200px",
                    borderRadius: "10px",
                    border: "1px solid var(--border2)",
                    objectFit: "contain",
                    background: "#fff",
                    filter: ocr.loading ? "saturate(1.06) contrast(1.04)" : "none",
                  }}
                />
                {ocr.loading && (
                  <>
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background: "rgba(16,185,129,0.08)",
                        pointerEvents: "none",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: 0,
                        height: "40%",
                        background: "linear-gradient(180deg, rgba(16,185,129,0) 0%, rgba(16,185,129,0.45) 52%, rgba(16,185,129,0) 100%)",
                        animation: "scanSweep 1s linear infinite",
                        pointerEvents: "none",
                      }}
                    />
                  </>
                )}
              </div>
            </div>
            {ocr.rawData && (
              <div style={{ textAlign: "left" }}>
                <div style={{ color: "var(--success)", fontSize: "11px", fontWeight: 700, marginBottom: "8px", textTransform: "uppercase" }}>✓ Extracted Data</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  {[["Merchant", ocr.rawData.merchant], ["Amount", ocr.rawData.amount ? `${ocr.rawData.currency || ""} ${ocr.rawData.amount}` : null], ["Date", ocr.rawData.date], ["Category", ocr.rawData.category]].map(([k, v]) =>
                    v ? (
                      <div key={k} style={{ display: "flex", gap: "8px", fontSize: "12px" }}>
                        <span style={{ color: "var(--text2)", minWidth: "70px" }}>{k}:</span>
                        <span style={{ color: "var(--text)", fontWeight: 600 }}>{v}</span>
                      </div>
                    ) : null,
                  )}
                  {ocr.rawData.confidence !== null && ocr.rawData.confidence !== undefined && (
                    <div style={{ marginTop: "8px", color: "var(--text2)", fontSize: "11px" }}>
                      Confidence: {ocr.rawData.confidence}%
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ color: "var(--text)", fontSize: "15px", fontWeight: 700, marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
          📋 Expense Details <span style={{ color: "var(--text3)", fontSize: "12px", fontWeight: 400 }}>(* required)</span>
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <div className="field">
            <label className="label">Amount *</label>
            <div style={{ display: "flex", gap: "8px" }}>
              <select className="input" value={form.currency} onChange={(e) => f("currency", e.target.value)} style={{ width: "90px", flexShrink: 0 }}>
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
              <input className="input" type="number" value={form.amount} onChange={(e) => f("amount", e.target.value)} placeholder="0.00" style={{ flex: 1 }} />
            </div>
            {form.currency !== company.currency && (
              <div style={{ fontSize: "12px", marginTop: "3px", color: "var(--accent)" }}>
                {converting ? "Converting..." : companyAmt !== null ? `≈ ${company.currencySymbol}${companyAmt} ${company.currency}` : ""}
              </div>
            )}
          </div>

          <div className="field">
            <label className="label">Category *</label>
            <select className="input" value={form.category} onChange={(e) => f("category", e.target.value)}>
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CAT_ICONS[c]} {c}
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Description *</label>
            <input className="input" value={form.description} onChange={(e) => f("description", e.target.value)} placeholder="e.g. Client dinner at Taj Hotel" />
          </div>

          <div className="field">
            <label className="label">Date *</label>
            <input className="input" type="date" value={form.date} onChange={(e) => f("date", e.target.value)} />
          </div>

          <div className="field">
            <label className="label">Merchant / Vendor</label>
            <input className="input" value={form.merchant} onChange={(e) => f("merchant", e.target.value)} placeholder="Restaurant, store, vendor name" />
          </div>

          {rules.length > 0 && (
            <div className="field">
              <label className="label">Approval Rule</label>
              <select className="input" value={selectedRule} onChange={(e) => setSelectedRule(e.target.value)}>
                <option value="">Default (Manager)</option>
                {rules.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="field" style={{ gridColumn: rules.length > 0 ? "" : "1/-1" }}>
            <label className="label">Notes</label>
            <input className="input" value={form.notes} onChange={(e) => f("notes", e.target.value)} placeholder="Additional context, purpose, etc." />
          </div>
        </div>

        {form.amount && form.category && (
          <div style={{ marginTop: "18px", padding: "14px 16px", background: "rgba(79,142,247,0.07)", borderRadius: "10px", border: "1px solid rgba(79,142,247,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ color: "var(--text2)", fontSize: "12px" }}>You're claiming</div>
              <div style={{ color: "var(--text)", fontWeight: 700, fontSize: "16px" }}>
                {currSym}
                {form.amount} {form.currency}
              </div>
            </div>
            {form.currency !== company.currency && companyAmt && (
              <div style={{ textAlign: "right" }}>
                <div style={{ color: "var(--text2)", fontSize: "12px" }}>In company currency</div>
                <div style={{ color: "var(--accent)", fontWeight: 800, fontSize: "16px" }}>
                  {company.currencySymbol}
                  {companyAmt}
                </div>
              </div>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting} style={{ padding: "12px 24px", fontSize: "14px" }}>
            {submitting ? <><Spinner /> Submitting...</> : "Submit Expense →"}
          </button>
          <button className="btn btn-ghost" onClick={() => setPage("expenses")}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export function ExpensesPage() {
  const { user, company, setPage, notify } = useApp();
  const [expenses, setExpenses] = useState([]);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(null);
  const [reqs, setReqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReceipt, setShowReceipt] = useState(null);

  const load = async () => {
    setLoading(true);
    const [exp, allUsers, allReqs] = await Promise.all([
      ExpenseService.getExpenses(company.id, user.id, user.role),
      UserService.getCompanyUsers(company.id),
      db.find("approval_requests", (r) => true),
    ]);
    setExpenses([...exp].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)));
    setUsers(allUsers);
    setReqs(allReqs);
    setLoading(false);
  };
  useEffect(() => {
    load();
  }, []);

  const filtered = filter === "all" ? expenses : expenses.filter((e) => e.status === filter);
  const statuses = ["all", "pending", "in_review", "approved", "rejected"];
  const getUser = (id) => users.find((u) => u.id === id);

  if (loading) return <div style={{ textAlign: "center", padding: "60px", color: "var(--text2)" }}><Spinner size={24} /></div>;

  return (
    <div>
      {user.role === "employee" && (
        <div style={{ marginBottom: "16px" }}>
          <button className="btn btn-primary" onClick={() => setPage("submit")}>➕ New Expense</button>
        </div>
      )}

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: "6px", marginBottom: "18px", flexWrap: "wrap" }}>
        {statuses.map((s) => {
          const cnt = s === "all" ? expenses.length : expenses.filter((e) => e.status === s).length;
          return (
            <button key={s} onClick={() => setFilter(s)} className="btn" style={{
              background: filter === s ? (STATUS_COLOR[s] || "var(--accent)") + "25" : "rgba(255,255,255,0.04)",
              color: filter === s ? (STATUS_COLOR[s] || "var(--accent)") : "var(--text2)",
              border: `1px solid ${filter === s ? (STATUS_COLOR[s] || "var(--accent)") + "50" : "var(--border)"}`,
              padding: "7px 14px", fontSize: "12px"
            }}>
              {s !== "all" && STATUS_ICON[s]} {s === "all" ? "All" : s.replace("_", " ")} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Expense List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {filtered.length === 0 && <div style={{ textAlign: "center", padding: "50px", color: "var(--text3)" }}>No expenses found</div>}
        {filtered.map((e) => {
          const submitter = getUser(e.submittedBy);
          const expReqs = reqs.filter((r) => r.expenseId === e.id);
          const isExpanded = expanded === e.id;
          return (
            <div key={e.id} className="card" style={{ cursor: "pointer", transition: "all 0.2s", borderColor: isExpanded ? "var(--border2)" : "var(--border)" }}
              onClick={() => setExpanded(isExpanded ? null : e.id)}
              onMouseEnter={(e2) => !isExpanded && (e2.currentTarget.style.borderColor = "var(--border2)")}
              onMouseLeave={(e2) => !isExpanded && (e2.currentTarget.style.borderColor = "var(--border)")}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
                  <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px", flexShrink: 0 }}>
                    {CAT_ICONS[e.category] || "📋"}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: "var(--text)", fontWeight: 600, fontSize: "14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.description}</div>
                    <div style={{ color: "var(--text2)", fontSize: "12px", marginTop: "2px" }}>
                      {e.category} · {fmtDate(e.date)} {e.merchant ? `· ${e.merchant}` : ""}
                    </div>
                    {user.role !== "employee" && <div style={{ color: "var(--text3)", fontSize: "11px", marginTop: "2px" }}>By: {submitter?.name}</div>}
                  </div>
                </div>

                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ color: "var(--text)", fontWeight: 800, fontSize: "16px" }}>{company.currencySymbol}{(e.companyAmount || 0).toFixed(2)}</div>
                  {e.currency !== company.currency && <div style={{ color: "var(--text2)", fontSize: "11px" }}>{e.amount} {e.currency}</div>}
                  <span className="badge" style={{ background: `${STATUS_COLOR[e.status]}20`, color: STATUS_COLOR[e.status] }}>
                    {STATUS_ICON[e.status]} {e.status.replace("_", " ")}
                  </span>
                </div>
              </div>

              {/* Expanded Detail */}
              {isExpanded && (
                <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "1px solid var(--border)" }} onClick={(e2) => e2.stopPropagation()}>
                  {e.notes && <div style={{ padding: "10px 14px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", color: "var(--text2)", fontSize: "13px", marginBottom: "14px" }}>📝 {e.notes}</div>}
                  <div style={{ color: "var(--text3)", fontSize: "12px", marginBottom: "12px" }}>Submitted: {fmtDate(e.submittedAt)}</div>

                  {/* Approval Trail */}
                  {expReqs.length > 0 && (
                    <div style={{ marginBottom: "14px" }}>
                      <div style={{ color: "var(--text3)", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "10px" }}>Approval Trail</div>
                      {expReqs.map((r) => {
                        const approver = getUser(r.approverId);
                        return (
                          <div key={r.id} style={{ display: "flex", gap: "12px", marginBottom: "10px", alignItems: "flex-start" }}>
                            <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: `${STATUS_COLOR[r.status] || "#64748B"}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", flexShrink: 0 }}>
                              {STATUS_ICON[r.status] || "⏳"}
                            </div>
                            <div>
                              <div style={{ color: "var(--text)", fontSize: "12px", fontWeight: 600 }}>Step {r.step + 1}: {approver?.name} <span style={{ color: "var(--text2)", fontWeight: 400 }}>({approver?.role})</span></div>
                              {r.comment && <div style={{ color: "var(--text2)", fontSize: "12px", marginTop: "2px", fontStyle: "italic" }}>&quot;{r.comment}&quot;</div>}
                              {r.actedAt && <div style={{ color: "var(--text3)", fontSize: "11px", marginTop: "2px" }}>{fmtDate(r.actedAt)}</div>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Receipt */}
                  {e.receiptData?.preview && (
                    <div>
                      <div style={{ color: "var(--text3)", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "8px" }}>Receipt</div>
                      <img src={e.receiptData.preview} alt="receipt" onClick={() => setShowReceipt(e.receiptData.preview)} style={{ maxHeight: "120px", borderRadius: "10px", border: "1px solid var(--border2)", cursor: "pointer", objectFit: "contain", background: "#fff" }} />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Receipt Modal */}
      {showReceipt && (
        <div onClick={() => setShowReceipt(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <img src={showReceipt} alt="Receipt" style={{ maxHeight: "90vh", maxWidth: "90vw", borderRadius: "12px", objectFit: "contain" }} onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

export function ApprovalsPage() {
  const { user, company, notify } = useApp();
  const [reqs, setReqs] = useState([]);
  const [expenses, setExpenses] = useState({});
  const [users, setUsers] = useState({});
  const [tab, setTab] = useState("pending");
  const [comments, setComments] = useState({});
  const [processing, setProcessing] = useState({});
  const [showReceipt, setShowReceipt] = useState(null);

  const load = async () => {
    const myReqs = await RulesService.getRequests(user.id);
    setReqs(myReqs);
    const expIds = [...new Set(myReqs.map((r) => r.expenseId))];
    const userIds = new Set();
    const expMap = {};
    for (const id of expIds) {
      const exp = await ExpenseService.getExpense(id);
      if (exp) {
        expMap[id] = exp;
        userIds.add(exp.submittedBy);
      }
    }
    setExpenses(expMap);
    const userMap = {};
    for (const id of userIds) {
      const u = await db.get("users", id);
      if (u) userMap[id] = sanitizeUser(u);
    }
    setUsers(userMap);
  };
  useEffect(() => {
    load();
  }, [user.id]);

  const displayed = reqs.filter((r) => r.status === tab);

  const handleAction = async (req, action) => {
    setProcessing((p) => ({ ...p, [req.id]: true }));
    try {
      await ExpenseService.processApproval(req.id, user.id, action, comments[req.id] || "");
      notify(`Expense ${action} successfully`);
      setComments((p) => {
        const n = { ...p };
        delete n[req.id];
        return n;
      });
      await load();
    } catch (e) {
      notify(e.message, "error");
    }
    setProcessing((p) => ({ ...p, [req.id]: false }));
  };

  const tabs = [
    { id: "pending", label: "Pending", color: "var(--warn)" },
    { id: "approved", label: "Approved", color: "var(--success)" },
    { id: "rejected", label: "Rejected", color: "var(--danger)" },
  ];

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: "flex", gap: "6px", marginBottom: "20px" }}>
        {tabs.map((t) => {
          const cnt = reqs.filter((r) => r.status === t.id).length;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className="btn" style={{
              background: tab === t.id ? t.color + "25" : "rgba(255,255,255,0.04)",
              color: tab === t.id ? t.color : "var(--text2)",
              border: `1px solid ${tab === t.id ? t.color + "50" : "var(--border)"}`,
              padding: "8px 16px"
            }}>{STATUS_ICON[t.id]} {t.label} ({cnt})</button>
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {displayed.length === 0 && <div style={{ textAlign: "center", padding: "50px", color: "var(--text3)" }}>No {tab} requests</div>}
        {displayed.map((req) => {
          const exp = expenses[req.expenseId];
          if (!exp) return null;
          const submitter = users[exp.submittedBy];
          return (
            <div key={req.id} className="card fade-up" style={{ borderLeft: `3px solid ${STATUS_COLOR[req.status] || "var(--border)"}` }}>
              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                    <span style={{ fontSize: "22px" }}>{CAT_ICONS[exp.category] || "📋"}</span>
                    <div>
                      <div style={{ color: "var(--text)", fontWeight: 700, fontSize: "15px" }}>{exp.description}</div>
                      <div style={{ color: "var(--text2)", fontSize: "12px" }}>{exp.category} · {fmtDate(exp.date)}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                    <span style={{ color: "var(--text2)", fontSize: "12px" }}>👤 <span style={{ color: "var(--text)" }}>{submitter?.name}</span></span>
                    {exp.merchant && <span style={{ color: "var(--text2)", fontSize: "12px" }}>🏪 <span style={{ color: "var(--text)" }}>{exp.merchant}</span></span>}
                    <span style={{ color: "var(--text2)", fontSize: "12px" }}>Step <span style={{ color: "var(--text)" }}>{req.step + 1}</span></span>
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ color: "var(--success)", fontWeight: 800, fontSize: "22px", lineHeight: 1 }}>{company.currencySymbol}{(exp.companyAmount || 0).toFixed(2)}</div>
                  {exp.currency !== company.currency && <div style={{ color: "var(--text2)", fontSize: "12px", marginTop: "3px" }}>{exp.amount} {exp.currency}</div>}
                  <span className="badge" style={{ marginTop: "6px", background: `${STATUS_COLOR[exp.status]}20`, color: STATUS_COLOR[exp.status] }}>Expense: {exp.status.replace("_", " ")}</span>
                </div>
              </div>

              {exp.notes && <div style={{ padding: "10px 14px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", color: "var(--text2)", fontSize: "13px", marginBottom: "14px" }}>📝 {exp.notes}</div>}

              {/* Receipt thumbnail */}
              {exp.receiptData?.preview && (
                <div style={{ marginBottom: "14px" }}>
                  <img src={exp.receiptData.preview} alt="receipt" onClick={() => setShowReceipt(exp.receiptData.preview)} style={{ height: "70px", borderRadius: "8px", border: "1px solid var(--border2)", cursor: "pointer", objectFit: "contain", background: "#fff" }} />
                  <span style={{ color: "var(--text3)", fontSize: "11px", marginLeft: "8px" }}>Click to enlarge</span>
                </div>
              )}

              {/* Action */}
              {tab === "pending" && (
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                  <input className="input" value={comments[req.id] || ""} onChange={(e) => setComments((p) => ({ ...p, [req.id]: e.target.value }))}
                    placeholder="Add comment (optional)..." style={{ flex: 1, minWidth: "200px", fontSize: "13px" }} />
                  <button className="btn btn-success" onClick={() => handleAction(req, "approved")} disabled={!!processing[req.id]} style={{ flexShrink: 0 }}>
                    {processing[req.id] ? <Spinner /> : "✅ Approve"}
                  </button>
                  <button className="btn btn-danger" onClick={() => handleAction(req, "rejected")} disabled={!!processing[req.id]} style={{ flexShrink: 0 }}>
                    {processing[req.id] ? <Spinner /> : "❌ Reject"}
                  </button>
                </div>
              )}
              {tab !== "pending" && req.comment && (
                <div style={{ color: "var(--text2)", fontSize: "13px", fontStyle: "italic" }}>💬 &quot;{req.comment}&quot;</div>
              )}
            </div>
          );
        })}
      </div>

      {showReceipt && (
        <div onClick={() => setShowReceipt(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <img src={showReceipt} alt="Receipt" style={{ maxHeight: "90vh", maxWidth: "90vw", borderRadius: "12px", objectFit: "contain" }} onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

export function UsersPage() {
  const { user: currentUser, company, notify } = useApp();
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "employee", managerId: "", isManagerApprover: false });
  const [saving, setSaving] = useState(false);
  const f = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const load = () => UserService.getCompanyUsers(company.id).then(setUsers);
  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditTarget(null);
    setForm({ name: "", email: "", password: "", role: "employee", managerId: "", isManagerApprover: false });
    setShowForm(true);
  };

  const openEdit = (u) => {
    setEditTarget(u);
    setForm({ name: u.name, email: u.email, password: "", role: u.role, managerId: u.managerId || "", isManagerApprover: u.isManagerApprover || false });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.email || (!editTarget && !form.password)) {
      notify("Fill required fields", "error");
      return;
    }
    setSaving(true);
    try {
      if (editTarget) {
        await UserService.updateUser(editTarget.id, { name: form.name, role: form.role, managerId: form.managerId || null, isManagerApprover: form.isManagerApprover, ...(form.password ? { password: form.password } : {}) });
        notify("User updated");
      } else {
        await UserService.createUser({ name: form.name, email: form.email, password: form.password, role: form.role, managerId: form.managerId || null, isManagerApprover: form.isManagerApprover, companyId: company.id });
        notify("User created");
      }
      setShowForm(false);
      await load();
    } catch (e) {
      notify(e.message, "error");
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this user?")) return;
    await UserService.deleteUser(id);
    notify("User deleted");
    await load();
  };

  const managers = users.filter((u) => u.role === "manager" || u.role === "admin");
  const roleColor = { admin: "var(--accent)", manager: "var(--warn)", employee: "var(--success)" };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
        <div style={{ color: "var(--text2)", fontSize: "14px" }}>{users.length} team member{users.length !== 1 ? "s" : ""}</div>
        <button className="btn btn-primary" onClick={openNew}>+ Add Team Member</button>
      </div>

      {showForm && (
        <div className="card fade-up" style={{ marginBottom: "18px", border: "1px solid rgba(79,142,247,0.25)" }}>
          <h3 style={{ color: "var(--text)", fontSize: "15px", fontWeight: 700, marginBottom: "18px" }}>{editTarget ? "Edit" : "New"} Team Member</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
            <div className="field"><label className="label">Full Name *</label><input className="input" value={form.name} onChange={(e) => f("name", e.target.value)} placeholder="Jane Smith" /></div>
            <div className="field"><label className="label">Email *</label><input className="input" type="email" value={form.email} onChange={(e) => f("email", e.target.value)} placeholder="jane@company.com" disabled={!!editTarget} /></div>
            <div className="field"><label className="label">{editTarget ? "New Password (leave blank to keep)" : "Password *"}</label><input className="input" type="password" value={form.password} onChange={(e) => f("password", e.target.value)} placeholder="••••••••" /></div>
            <div className="field"><label className="label">Role</label><select className="input" value={form.role} onChange={(e) => f("role", e.target.value)}><option value="employee">Employee</option><option value="manager">Manager</option><option value="admin">Admin</option></select></div>
            <div className="field"><label className="label">Reports To (Manager)</label><select className="input" value={form.managerId} onChange={(e) => f("managerId", e.target.value)}><option value="">No Manager</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.role})</option>)}</select></div>
            <div className="field" style={{ justifyContent: "flex-end" }}>
              <label className="label">Manager is First Approver</label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", paddingTop: "4px" }}>
                <button onClick={() => f("isManagerApprover", !form.isManagerApprover)} style={{ width: "44px", height: "24px", borderRadius: "12px", border: "none", cursor: "pointer", transition: "all 0.2s", background: form.isManagerApprover ? "var(--success)" : "rgba(255,255,255,0.1)", position: "relative" }}><div style={{ width: "18px", height: "18px", borderRadius: "50%", background: "#fff", position: "absolute", top: "3px", transition: "left 0.2s", left: form.isManagerApprover ? "23px" : "3px" }} /></button>
                <span style={{ color: "var(--text2)", fontSize: "13px" }}>{form.isManagerApprover ? "Yes" : "No"}</span>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? <><Spinner /> Saving...</> : editTarget ? "Update" : "Create"}</button><button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button></div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {users.filter((u) => u.id !== currentUser.id).map((u) => {
          const mgr = users.find((m) => m.id === u.managerId);
          return (
            <div key={u.id} className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <div style={{ width: "42px", height: "42px", borderRadius: "50%", background: "linear-gradient(135deg, #4F8EF7, #6366F1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: "16px", flexShrink: 0 }}>{u.name[0].toUpperCase()}</div>
                <div><div style={{ color: "var(--text)", fontWeight: 600, fontSize: "14px" }}>{u.name}</div><div style={{ color: "var(--text2)", fontSize: "12px" }}>{u.email}{mgr ? ` · Reports to ${mgr.name}` : ""}</div>{u.isManagerApprover && <div style={{ color: "var(--warn)", fontSize: "11px" }}>⭐ Manager is first approver</div>}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}><span className="badge" style={{ background: `${roleColor[u.role]}20`, color: roleColor[u.role] }}>{u.role}</span><button className="btn btn-ghost" onClick={() => openEdit(u)} style={{ padding: "6px 12px", fontSize: "12px" }}>Edit</button><button className="btn btn-ghost" onClick={() => handleDelete(u.id)} style={{ padding: "6px 12px", fontSize: "12px", color: "var(--danger)" }}>Delete</button></div>
            </div>
          );
        })}
        {users.filter((u) => u.id !== currentUser.id).length === 0 && <div style={{ textAlign: "center", padding: "40px", color: "var(--text3)" }}>No team members yet. Add your first employee!</div>}
      </div>
    </div>
  );
}

export function RulesPage() {
  const { company, notify } = useApp();
  const [rules, setRules] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [steps, setSteps] = useState([{ approvers: [] }]);
  const [cond, setCond] = useState({ type: "none", percentage: 60, specificApproverId: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [r, u] = await Promise.all([RulesService.getAll(company.id), UserService.getCompanyUsers(company.id)]);
    setRules(r);
    setUsers(u);
  };
  useEffect(() => {
    load();
  }, []);

  const eligibleApprovers = users.filter((u) => u.role === "manager" || u.role === "admin");
  const addStep = () => setSteps((p) => [...p, { approvers: [] }]);
  const removeStep = (i) => setSteps((p) => p.filter((_, idx) => idx !== i));
  const toggleApprover = (stepIdx, userId) => {
    setSteps((p) => p.map((s, i) => (i !== stepIdx ? s : { ...s, approvers: s.approvers.includes(userId) ? s.approvers.filter((a) => a !== userId) : [...s.approvers, userId] })));
  };

  const handleSave = async () => {
    if (!name) {
      notify("Rule name required", "error");
      return;
    }
    setSaving(true);
    try {
      await RulesService.create({ companyId: company.id, name, steps, conditionalRule: cond.type === "none" ? null : cond });
      notify("Approval rule created!");
      setShowForm(false);
      setName("");
      setSteps([{ approvers: [] }]);
      setCond({ type: "none", percentage: 60, specificApproverId: "" });
      await load();
    } catch (e) {
      notify(e.message, "error");
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this rule?")) return;
    await RulesService.delete(id);
    notify("Rule deleted");
    await load();
  };

  const getUser = (id) => users.find((u) => u.id === id);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "18px" }}>
        <div style={{ color: "var(--text2)", fontSize: "14px" }}>{rules.length} approval rule{rules.length !== 1 ? "s" : ""}</div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Create Rule</button>
      </div>

      {showForm && (
        <div className="card fade-up" style={{ marginBottom: "18px", border: "1px solid rgba(79,142,247,0.25)" }}>
          <h3 style={{ color: "var(--text)", fontSize: "15px", fontWeight: 700, marginBottom: "18px" }}>New Approval Rule</h3>
          <div className="field" style={{ marginBottom: "18px" }}>
            <label className="label">Rule Name *</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Standard 3-Level Approval" />
          </div>

          {/* Steps */}
          <div style={{ marginBottom: "18px" }}>
            <div style={{ color: "var(--text2)", fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "12px" }}>Approval Steps</div>
            {steps.map((step, i) => (
              <div key={i} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border)", borderRadius: "12px", padding: "16px", marginBottom: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span style={{ color: "var(--accent)", fontWeight: 700, fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "rgba(79,142,247,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px" }}>{i + 1}</span>
                    Step {i + 1}
                  </span>
                  {steps.length > 1 && <button onClick={() => removeStep(i)} style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: "12px" }}>Remove</button>}
                </div>
                <div style={{ color: "var(--text3)", fontSize: "11px", marginBottom: "8px" }}>Select approvers for this step:</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>
                  {eligibleApprovers.map((u) => (
                    <button key={u.id} onClick={() => toggleApprover(i, u.id)} className="btn" style={{
                      background: step.approvers.includes(u.id) ? "rgba(79,142,247,0.2)" : "rgba(255,255,255,0.05)",
                      color: step.approvers.includes(u.id) ? "var(--accent)" : "var(--text2)",
                      border: `1px solid ${step.approvers.includes(u.id) ? "rgba(79,142,247,0.4)" : "var(--border)"}`,
                      fontSize: "12px", padding: "6px 12px"
                    }}>
                      {step.approvers.includes(u.id) ? "✓ " : ""}{u.name} <span style={{ opacity: 0.6 }}>({u.role})</span>
                    </button>
                  ))}
                  {eligibleApprovers.length === 0 && <span style={{ color: "var(--text3)", fontSize: "12px" }}>No managers/admins. Create users first.</span>}
                </div>
              </div>
            ))}
            <button onClick={addStep} style={{ width: "100%", padding: "12px", background: "transparent", border: "1px dashed var(--border)", borderRadius: "10px", color: "var(--text2)", cursor: "pointer", fontSize: "13px", fontFamily: "var(--font)" }}>
              + Add Step
            </button>
          </div>

          {/* Conditional Rules */}
          <div>
            <div style={{ color: "var(--text2)", fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "12px" }}>⚡ Conditional Rule (Optional)</div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "14px" }}>
              {[["none", "None"], ["percentage", "% Based"], ["specific", "Specific Approver"], ["hybrid", "Hybrid (Both)"]].map(([t, label]) => (
                <button key={t} onClick={() => setCond((p) => ({ ...p, type: t }))} className="btn" style={{
                  background: cond.type === t ? "rgba(79,142,247,0.2)" : "rgba(255,255,255,0.05)",
                  color: cond.type === t ? "var(--accent)" : "var(--text2)",
                  border: `1px solid ${cond.type === t ? "rgba(79,142,247,0.4)" : "var(--border)"}`,
                  fontSize: "12px", padding: "7px 14px"
                }}>{label}</button>
              ))}
            </div>

            {(cond.type === "percentage" || cond.type === "hybrid") && (
              <div className="field" style={{ marginBottom: "12px" }}>
                <label className="label">Auto-approve when % approve</label>
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <input type="range" min={1} max={100} value={cond.percentage} onChange={(e) => setCond((p) => ({ ...p, percentage: +e.target.value }))} style={{ flex: 1, accentColor: "var(--accent)" }} />
                  <span style={{ color: "var(--accent)", fontWeight: 800, minWidth: "40px", fontSize: "15px" }}>{cond.percentage}%</span>
                </div>
              </div>
            )}
            {(cond.type === "specific" || cond.type === "hybrid") && (
              <div className="field">
                <label className="label">Auto-approve if this person approves</label>
                <select className="input" value={cond.specificApproverId} onChange={(e) => setCond((p) => ({ ...p, specificApproverId: e.target.value }))}>
                  <option value="">Select person</option>
                  {eligibleApprovers.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                </select>
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
            <button className="btn btn-success" onClick={handleSave} disabled={saving}>
              {saving ? <><Spinner /> Saving...</> : "Save Rule"}
            </button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Rules List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {rules.map((rule) => (
          <div key={rule.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
              <div>
                <div style={{ color: "var(--text)", fontWeight: 700, fontSize: "15px" }}>{rule.name}</div>
                <div style={{ color: "var(--text3)", fontSize: "12px" }}>Created {fmtDate(rule.createdAt)}</div>
              </div>
              <button className="btn btn-ghost" onClick={() => handleDelete(rule.id)} style={{ color: "var(--danger)", fontSize: "12px" }}>Delete</button>
            </div>

            {/* Steps visualization */}
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
              {rule.steps?.map((step, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <div style={{ background: "rgba(79,142,247,0.12)", border: "1px solid rgba(79,142,247,0.25)", borderRadius: "8px", padding: "6px 12px" }}>
                    <div style={{ color: "var(--accent)", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", marginBottom: "3px" }}>Step {i + 1}</div>
                    <div style={{ color: "var(--text)", fontSize: "12px" }}>{step.approvers.map((id) => getUser(id)?.name || "?").join(" + ") || "None"}</div>
                  </div>
                  {i < rule.steps.length - 1 && <span style={{ color: "var(--text3)", fontSize: "18px" }}>→</span>}
                </div>
              ))}
            </div>

            {rule.conditionalRule && (
              <div style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)", borderRadius: "8px", padding: "10px 14px" }}>
                <div style={{ color: "#818CF8", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>⚡ Conditional: {rule.conditionalRule.type.toUpperCase()}</div>
                <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                  {rule.conditionalRule.percentage && <span style={{ color: "var(--text2)", fontSize: "12px" }}>Auto-approve at {rule.conditionalRule.percentage}% consensus</span>}
                  {rule.conditionalRule.specificApproverId && <span style={{ color: "var(--text2)", fontSize: "12px" }}>Auto-approve if <strong style={{ color: "var(--text)" }}>{getUser(rule.conditionalRule.specificApproverId)?.name}</strong> approves</span>}
                </div>
              </div>
            )}
          </div>
        ))}
        {rules.length === 0 && <div style={{ textAlign: "center", padding: "40px", color: "var(--text3)" }}>No approval rules. Create one to define custom flows!</div>}
      </div>
    </div>
  );
}
