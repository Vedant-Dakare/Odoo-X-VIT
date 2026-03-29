import { useState } from "react";
import { useApp } from "../context/AppContext";
import { Spinner } from "../components/common";

export function AuthScreen() {
  const { login, signup, notify, currencies } = useApp();
  const [tab, setTab] = useState("login");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", companyName: "", currencyCode: "INR" });
  const [currSearch, setCurrSearch] = useState("");
  const [showCurr, setShowCurr] = useState(false);
  const f = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const selectedCurr = currencies.find((c) => c.code === form.currencyCode) || { code: "INR", symbol: "₹", name: "Indian Rupee" };
  const filteredCurr = currencies
    .filter((c) => c.code.includes(currSearch.toUpperCase()) || c.name.toLowerCase().includes(currSearch.toLowerCase()))
    .slice(0, 60);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (tab === "login") {
        if (!form.email || !form.password) throw new Error("Fill all fields");
        await login({ email: form.email, password: form.password });
        notify("Welcome back!");
      } else {
        if (!form.name || !form.email || !form.password || !form.companyName) {
          throw new Error("Fill all required fields");
        }
        await signup({
          name: form.name,
          email: form.email,
          password: form.password,
          companyName: form.companyName,
          currency: selectedCurr.code,
          currencySymbol: selectedCurr.symbol,
        });
        notify(`Company "${form.companyName}" created! You're the Admin.`);
      }
    } catch (e) {
      notify(e.message, "error");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
        <div style={{ position: "absolute", top: "-15%", left: "5%", width: "500px", height: "500px", background: "var(--auth-glow-1)", borderRadius: "50%" }} />
        <div style={{ position: "absolute", bottom: "-10%", right: "0%", width: "600px", height: "600px", background: "var(--auth-glow-2)", borderRadius: "50%" }} />
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.025 }}>
          <defs>
            <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--grid-stroke)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#g)" />
        </svg>
      </div>

      <div style={{ width: "100%", maxWidth: "420px", position: "relative", zIndex: 1 }} className="fade-up">
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "16px", overflow: "hidden", margin: "0 auto 14px", boxShadow: "0 8px 32px rgba(79,142,247,0.3)", border: "1px solid var(--border2)", background: "#fff" }}>
            <img src="/logo1.jpeg" alt="ReimburseFlow" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: "30px", fontWeight: 500, color: "var(--text)", letterSpacing: "-0.5px" }}>Receiptify</h1>
          <p style={{ color: "var(--text2)", fontSize: "14px", marginTop: "6px" }}>Intelligent Expense Management Platform</p>
        </div>

        <div className="card" style={{ padding: "28px" }}>
          <div style={{ display: "flex", background: "var(--chip-bg)", border: "1px solid var(--chip-border)", borderRadius: "10px", padding: "3px", marginBottom: "24px", gap: "3px" }}>
            {["login", "signup"].map((t) => (
              <button key={t} onClick={() => setTab(t)} className="btn" style={{ flex: 1, background: tab === t ? "rgba(79,142,247,0.2)" : "transparent", color: tab === t ? "var(--accent)" : "var(--text2)", borderRadius: "8px", padding: "9px" }}>
                {t === "login" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {tab === "signup" && (
              <>
                <div className="field">
                  <label className="label">Full Name</label>
                  <input className="input" value={form.name} onChange={(e) => f("name", e.target.value)} placeholder="Rahul Sharma" />
                </div>
                <div className="field">
                  <label className="label">Company Name</label>
                  <input className="input" value={form.companyName} onChange={(e) => f("companyName", e.target.value)} placeholder="Acme Technologies Pvt Ltd" />
                </div>
                <div className="field" style={{ position: "relative" }}>
                  <label className="label">Company Default Currency</label>
                  <button onClick={() => setShowCurr(!showCurr)} style={{ padding: "11px 14px", background: "var(--chip-bg)", border: "1px solid var(--border)", borderRadius: "10px", color: "var(--text)", fontSize: "14px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: "var(--font)", width: "100%" }}>
                    <span>
                      {selectedCurr.code} — {selectedCurr.name} ({selectedCurr.symbol})
                    </span>
                    <span style={{ color: "var(--text2)" }}>▾</span>
                  </button>
                  {showCurr && (
                    <div style={{ position: "absolute", top: "100%", left: 0, right: 0, marginTop: "4px", background: "var(--surface)", border: "1px solid var(--border2)", borderRadius: "12px", zIndex: 50, overflow: "hidden", boxShadow: "var(--toggle-shadow)" }}>
                      <div style={{ padding: "8px" }}>
                        <input className="input" value={currSearch} onChange={(e) => setCurrSearch(e.target.value)} placeholder="Search currency..." autoFocus style={{ fontSize: "13px" }} />
                      </div>
                      <div style={{ maxHeight: "200px", overflowY: "auto" }}>
                        {filteredCurr.map((c) => (
                          <div
                            key={c.code}
                            onClick={() => {
                              f("currencyCode", c.code);
                              setShowCurr(false);
                              setCurrSearch("");
                            }}
                            style={{ padding: "10px 16px", cursor: "pointer", display: "flex", justifyContent: "space-between", transition: "background 0.1s" }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(79,142,247,0.15)")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                          >
                            <span style={{ color: "var(--text)", fontSize: "13px" }}>
                              <strong style={{ color: "var(--accent)" }}>{c.code}</strong> — {c.name}
                            </span>
                            <span style={{ color: "var(--text2)", fontSize: "12px" }}>{c.symbol}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="field">
              <label className="label">Email Address</label>
              <input className="input" type="email" value={form.email} onChange={(e) => f("email", e.target.value)} placeholder="you@company.com" />
            </div>
            <div className="field">
              <label className="label">Password</label>
              <input className="input" type="password" value={form.password} onChange={(e) => f("password", e.target.value)} placeholder="Min. 6 characters" onKeyDown={(e) => e.key === "Enter" && handleSubmit()} />
            </div>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={loading} style={{ width: "100%", padding: "13px", fontSize: "14px", marginTop: "4px", borderRadius: "10px" }}>
              {loading ? <><Spinner size={16} /> Processing...</> : tab === "login" ? "Sign In →" : "Create Company & Account →"}
            </button>
          </div>
        </div>
        <p style={{ textAlign: "center", color: "var(--text3)", fontSize: "12px", marginTop: "16px" }}>
          
        </p>
      </div>
    </div>
  );
}
