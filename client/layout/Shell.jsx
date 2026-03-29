import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext";
import { RulesService } from "../../server";
import { ApprovalsPage, DashboardPage, ExpensesPage, RulesPage, SubmitPage, UsersPage } from "../pages/pages";

export function Shell() {
  const { user, company, logout, page, setPage, theme, toggleTheme } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    RulesService.getRequests(user.id).then((reqs) => setPendingCount(reqs.filter((r) => r.status === "pending").length));
  }, [user.id, page]);

  const nav = [
    { id: "dashboard", icon: "⬛", label: "Dashboard" },
    ...(user.role === "employee" ? [{ id: "submit", icon: "➕", label: "New Expense" }] : []),
    { id: "expenses", icon: "🧾", label: user.role === "employee" ? "My Expenses" : "All Expenses" },
    ...(user.role !== "employee" ? [{ id: "approvals", icon: "✅", label: "Approvals", badge: pendingCount }] : []),
    ...(user.role === "admin"
      ? [
          { id: "users", icon: "👥", label: "Team" },
          { id: "rules", icon: "⚙️", label: "Approval Rules" },
        ]
      : []),
  ];

  const roleColor = user.role === "admin" ? "var(--accent)" : user.role === "manager" ? "var(--warn)" : "var(--success)";

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <div style={{ width: collapsed ? "64px" : "230px", background: "var(--surface)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", transition: "width 0.25s ease", overflow: "hidden", flexShrink: 0, zIndex: 10 }}>
        <div style={{ padding: "18px 14px", display: "flex", alignItems: "center", gap: "10px", borderBottom: "1px solid var(--border)", minHeight: "60px" }}>
          <div style={{ width: "34px", height: "34px", borderRadius: "10px", overflow: "hidden", flexShrink: 0, border: "1px solid var(--border2)", background: "#fff" }}>
            <img src="/logo1.jpeg" alt="ReimburseFlow" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </div>
          {!collapsed && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: "var(--text)", fontWeight: 700, fontSize: "14px", fontFamily: "var(--font-display)", whiteSpace: "nowrap" }}>ReimburseFlow</div>
              <div style={{ color: "var(--accent)", fontSize: "10px", fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{company?.name}</div>
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} style={{ background: "none", border: "none", color: "var(--text2)", cursor: "pointer", fontSize: "14px", padding: "4px", flexShrink: 0, marginLeft: "auto" }}>
            {collapsed ? "▶" : "◀"}
          </button>
        </div>

        <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto" }}>
          {nav.map((item) => (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                width: "100%",
                padding: "11px 10px",
                borderRadius: "10px",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontFamily: "var(--font)",
                marginBottom: "2px",
                transition: "all 0.15s",
                position: "relative",
                background: page === item.id ? "rgba(79,142,247,0.14)" : "transparent",
                color: page === item.id ? "var(--accent)" : "var(--text2)",
              }}
            >
              <span style={{ fontSize: "17px", flexShrink: 0, lineHeight: 1 }}>{item.icon === "⬛" ? <span style={{ fontSize: "15px" }}>📊</span> : item.icon}</span>
              {!collapsed && <span style={{ fontSize: "13px", fontWeight: page === item.id ? 700 : 500, whiteSpace: "nowrap" }}>{item.label}</span>}
              {item.badge > 0 && <span style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", background: "var(--danger)", color: "#fff", borderRadius: "8px", padding: "1px 7px", fontSize: "11px", fontWeight: 800, minWidth: "20px", textAlign: "center" }}>{item.badge}</span>}
              {page === item.id && <div style={{ position: "absolute", left: 0, top: "50%", transform: "translateY(-50%)", width: "3px", height: "20px", background: "var(--accent)", borderRadius: "0 3px 3px 0" }} />}
            </button>
          ))}
        </nav>

        <div style={{ padding: "10px 8px", borderTop: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px", marginBottom: "4px" }}>
            <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "linear-gradient(135deg, #4F8EF7, #6366F1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: "13px", flexShrink: 0 }}>{user.name[0].toUpperCase()}</div>
            {!collapsed && (
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: "var(--text)", fontSize: "13px", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
                <div style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: roleColor }}>{user.role}</div>
              </div>
            )}
          </div>
          <button onClick={logout} className="btn btn-ghost" style={{ width: "100%", justifyContent: collapsed ? "center" : "flex-start", gap: "8px", padding: "9px 10px" }}>
            <span>🚪</span>
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ padding: "0 24px", height: "60px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--topbar-bg)", backdropFilter: "blur(10px)", flexShrink: 0 }}>
          <h2 style={{ color: "var(--text)", fontSize: "17px", fontWeight: 700 }}>{nav.find((n) => n.id === page)?.label || "Dashboard"}</h2>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              style={{
                border: "1px solid var(--toggle-border)",
                background: "var(--toggle-bg)",
                color: "var(--text)",
                borderRadius: "999px",
                height: "38px",
                padding: "0 12px",
                minWidth: "88px",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                boxShadow: "var(--toggle-shadow)",
              }}
            >
              <span style={{ fontSize: "15px", lineHeight: 1 }}>{theme === "dark" ? "☀" : "🌙"}</span>
              <span>{theme === "dark" ? "Light" : "Dark"}</span>
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "var(--chip-bg)", border: "1px solid var(--chip-border)", padding: "6px 12px", borderRadius: "8px" }}>
              <span style={{ color: "var(--success)", fontSize: "18px" }}>{company?.currencySymbol}</span>
              <span style={{ color: "var(--text2)", fontSize: "12px", fontWeight: 600 }}>{company?.currency}</span>
            </div>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          {page === "dashboard" && <DashboardPage />}
          {page === "submit" && <SubmitPage />}
          {page === "expenses" && <ExpensesPage />}
          {page === "approvals" && <ApprovalsPage />}
          {page === "users" && <UsersPage />}
          {page === "rules" && <RulesPage />}
        </div>
      </div>
    </div>
  );
}
