import { useEffect, useMemo, useState } from "react";
import { GlobalStyles, Loader, Toast } from "./components/common";
import { AppCtx } from "./context/AppContext";
import { useCurrencies } from "./hooks/useCurrencies";
import { Shell } from "./layout/Shell";
import { AuthScreen } from "./screens/AuthScreen";
import { AuthService } from "../server";
import { TOKEN_KEY } from "../shared/constants";

const THEME_KEY = "rf_theme";

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [toast, setToast] = useState(null);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  });
  const { currencies, convert } = useCurrencies();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        if (alive) setBooting(false);
        return;
      }
      try {
        const me = await AuthService.getMe(token);
        if (!alive) return;
        setUser(me.user);
        setCompany(me.company);
      } catch {
        localStorage.removeItem(TOKEN_KEY);
      } finally {
        if (alive) setBooting(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const notify = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2400);
  };

  const login = async (payload) => {
    const result = await AuthService.login(payload);
    localStorage.setItem(TOKEN_KEY, result.token);
    setUser(result.user);
    setCompany(result.company);
    setPage("dashboard");
    return result;
  };

  const signup = async (payload) => {
    const result = await AuthService.signup(payload);
    localStorage.setItem(TOKEN_KEY, result.token);
    setUser(result.user);
    setCompany(result.company);
    setPage("dashboard");
    return result;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setCompany(null);
    setPage("dashboard");
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const value = useMemo(
    () => ({
      user,
      company,
      page,
      setPage,
      login,
      signup,
      logout,
      notify,
      currencies,
      convert,
      theme,
      toggleTheme,
    }),
    [user, company, page, currencies, convert, theme],
  );

  return (
    <AppCtx.Provider value={value}>
      <GlobalStyles />
      {booting ? <Loader /> : user ? <Shell /> : <AuthScreen />}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
      {!user && (
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          style={{
            position: "fixed",
            top: "14px",
            right: "14px",
            zIndex: 10000,
            border: "1px solid var(--toggle-border)",
            background: "var(--toggle-bg)",
            color: "var(--text)",
            borderRadius: "999px",
            height: "42px",
            padding: "0 14px",
            minWidth: "94px",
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
      )}
    </AppCtx.Provider>
  );
}