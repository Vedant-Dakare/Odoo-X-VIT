import React from "react";

export function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&family=Outfit:wght@100..900&family=Playwrite+NZ+Basic:wght@100..400&family=Rubik:ital,wght@0,300..900;1,300..900&display=swap');
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      :root {
        --bg: #080B14;
        --surface: #0E1420;
        --surface2: #141A28;
        --surface3: #1A2233;
        --border: rgba(255,255,255,0.07);
        --border2: rgba(255,255,255,0.12);
        --topbar-bg: rgba(14,20,32,0.88);
        --chip-bg: rgba(255,255,255,0.06);
        --chip-border: rgba(255,255,255,0.09);
        --ghost-bg: rgba(255,255,255,0.06);
        --ghost-hover: rgba(255,255,255,0.12);
        --auth-glow-1: radial-gradient(circle, rgba(79,142,247,0.14) 0%, transparent 65%);
        --auth-glow-2: radial-gradient(circle, rgba(99,102,241,0.1) 0%, transparent 65%);
        --grid-stroke: rgba(255,255,255,0.8);
        --toggle-bg: linear-gradient(135deg, #1a2233, #111827);
        --toggle-border: rgba(255,255,255,0.16);
        --toggle-shadow: 0 8px 22px rgba(0,0,0,0.28);
        --accent: #4F8EF7;
        --accent2: #6366F1;
        --success: #10B981;
        --warn: #F59E0B;
        --danger: #EF4444;
        --text: #F1F5F9;
        --text2: #94A3B8;
        --text3: #4B5563;
        --radius: 14px;
        --font: 'Outfit', 'Open Sans', sans-serif;
        --font-display: 'Rubik', 'Outfit', sans-serif;
      }
      :root[data-theme='light'] {
        --bg: #F3F6FB;
        --surface: #FFFFFF;
        --surface2: #EFF3F9;
        --surface3: #E5EBF5;
        --border: rgba(15,23,42,0.12);
        --border2: rgba(15,23,42,0.22);
        --topbar-bg: rgba(255,255,255,0.88);
        --chip-bg: rgba(15,23,42,0.05);
        --chip-border: rgba(15,23,42,0.1);
        --ghost-bg: rgba(15,23,42,0.05);
        --ghost-hover: rgba(15,23,42,0.1);
        --auth-glow-1: radial-gradient(circle, rgba(46,108,230,0.12) 0%, transparent 65%);
        --auth-glow-2: radial-gradient(circle, rgba(36,87,189,0.08) 0%, transparent 65%);
        --grid-stroke: rgba(15,23,42,0.5);
        --toggle-bg: linear-gradient(135deg, #f8fbff, #e8eef8);
        --toggle-border: rgba(15,23,42,0.14);
        --toggle-shadow: 0 8px 20px rgba(15,23,42,0.12);
        --accent: #2E6CE6;
        --accent2: #2457BD;
        --success: #0E9F6E;
        --warn: #C27803;
        --danger: #D63939;
        --text: #0F172A;
        --text2: #475569;
        --text3: #64748B;
      }
      body { background: var(--bg); color: var(--text); font-family: var(--font); min-height: 100vh; }
      html, body, #root, .card, .input, .btn, button, nav, aside, header, section, div, span {
        transition: background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
      }
      input, select, textarea { font-family: var(--font); }
      ::-webkit-scrollbar { width: 4px; height: 4px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
      @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
      @keyframes slideRight { from { opacity:0; transform:translateX(-12px); } to { opacity:1; transform:translateX(0); } }
      @keyframes pulseGlow { 0%,100% { box-shadow:0 0 0 0 rgba(79,142,247,0.3); } 50% { box-shadow:0 0 0 8px rgba(79,142,247,0); } }
      @keyframes spin { to { transform:rotate(360deg); } }
      @keyframes shimmer { 0% { background-position:-200% 0; } 100% { background-position:200% 0; } }
      @keyframes scanSweep { 0% { transform: translateY(-110%); } 100% { transform: translateY(240%); } }
      .fade-up { animation: fadeUp 0.35s ease both; }
      .stagger-1 { animation-delay:0.05s; }
      .stagger-2 { animation-delay:0.1s; }
      .stagger-3 { animation-delay:0.15s; }
      .stagger-4 { animation-delay:0.2s; }
      .btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:10px 18px; border-radius:10px; border:none; cursor:pointer; font-family:var(--font); font-size:13px; font-weight:600; transition:all 0.2s; }
      .btn:disabled { opacity:0.45; cursor:not-allowed; }
      .btn-primary { background:var(--accent); color:#fff; }
      .btn-primary:hover:not(:disabled) { background:#3d7de8; transform:translateY(-1px); box-shadow:0 4px 16px rgba(79,142,247,0.35); }
      .btn-success { background:var(--success); color:#fff; }
      .btn-success:hover:not(:disabled) { background:#0da873; transform:translateY(-1px); }
      .btn-danger { background:var(--danger); color:#fff; }
      .btn-danger:hover:not(:disabled) { background:#dc2626; transform:translateY(-1px); }
      .btn-ghost { background:var(--ghost-bg); color:var(--text2); }
      .btn-ghost:hover:not(:disabled) { background:var(--ghost-hover); color:var(--text); }
      .btn-outline { background:transparent; color:var(--accent); border:1px solid rgba(79,142,247,0.4); }
      .btn-outline:hover:not(:disabled) { background:rgba(79,142,247,0.1); }
      .field { display:flex; flex-direction:column; gap:6px; }
      .label { font-size:11px; font-weight:700; color:var(--text2); text-transform:uppercase; letter-spacing:0.7px; }
      .input { padding:11px 14px; background:rgba(255,255,255,0.05); border:1px solid var(--border); border-radius:10px; color:var(--text); font-size:14px; outline:none; transition:border-color 0.2s,background 0.2s; width:100%; }
      .input:focus { border-color:rgba(79,142,247,0.5); background:rgba(79,142,247,0.06); }
      .input::placeholder { color:var(--text3); }
      select.input { cursor:pointer; }
      select.input option { background:var(--surface2); color:var(--text); }
      .card { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:20px; }
      .card:hover { border-color:var(--border2); }
      .badge { display:inline-flex; align-items:center; gap:4px; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; }
    `}</style>
  );
}

export function Toast({ msg, type }) {
  const bg =
    type === "error"
      ? "rgba(239,68,68,0.15)"
      : type === "warn"
      ? "rgba(245,158,11,0.15)"
      : "rgba(16,185,129,0.12)";
  const border =
    type === "error"
      ? "rgba(239,68,68,0.4)"
      : type === "warn"
      ? "rgba(245,158,11,0.4)"
      : "rgba(16,185,129,0.35)";
  const color = type === "error" ? "#FCA5A5" : type === "warn" ? "#FCD34D" : "#6EE7B7";
  const icon = type === "error" ? "✕" : type === "warn" ? "⚠" : "✓";
  return (
    <div style={{ position: "fixed", bottom: "24px", right: "24px", zIndex: 9999, background: bg, border: `1px solid ${border}`, borderRadius: "12px", padding: "14px 18px", color, fontSize: "14px", fontWeight: 600, display: "flex", alignItems: "center", gap: "10px", backdropFilter: "blur(12px)", animation: "slideRight 0.3s ease", maxWidth: "360px", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>
      <span style={{ width: "22px", height: "22px", borderRadius: "50%", background: `${border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", flexShrink: 0 }}>{icon}</span>
      {msg}
    </div>
  );
}

export function Loader() {
  return (
    <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", flexDirection: "column", gap: "16px" }}>
      <div style={{ width: "36px", height: "36px", border: "3px solid rgba(79,142,247,0.2)", borderTop: "3px solid var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      <span style={{ color: "var(--text2)", fontSize: "14px" }}>Loading ReimburseFlow...</span>
    </div>
  );
}

export function Spinner({ size = 14 }) {
  return <div style={{ width: `${size}px`, height: `${size}px`, border: `2px solid rgba(255,255,255,0.2)`, borderTop: "2px solid #fff", borderRadius: "50%", animation: "spin 0.7s linear infinite", flexShrink: 0 }} />;
}
