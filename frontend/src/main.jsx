import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const COL = { Low: "#3a9d6e", Medium: "#e0a526", High: "#e5603f" };
const LABEL = { tenure_months: "Tenure (months)", monthly_charges: "Monthly charges", support_calls: "Support calls",
  late_payments: "Late payments", yearly_contract: "Yearly contract" };
const SHORT = { tenure_months: "Tenure", monthly_charges: "Charges", support_calls: "Calls", late_payments: "Late pay", yearly_contract: "Yearly plan" };
const AVATARS = ["#5b7cfa", "#12a594", "#c2579d", "#e58a2b", "#7a5af8", "#2f8fd1"];

async function api(url, opts) {
  const r = await fetch(url, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Please check the values you entered.");
  return j;
}

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>);
const ICONS = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  users: "M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3M15.5 4.2a3.5 3.5 0 0 1 0 6.6",
  plus: "M12 5v14M5 12h14",
  upload: "M12 16V4M7 9l5-5 5 5M5 20h14",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  search: "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14M20 20l-4-4",
};

function Ring({ data, pie, center }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const r = pie ? 35 : 55, w = pie ? 70 : 20, C = 2 * Math.PI * r;
  let off = 0;
  return (
    <svg viewBox="0 0 150 150" width="168" height="168" role="img" aria-label="Chart">
      <g transform="rotate(-90 75 75)">
        <circle cx="75" cy="75" r={r} fill="none" stroke="#eef0f4" strokeWidth={w} />
        {data.map(d => {
          const len = (d.value / total) * C, el = (
            <circle key={d.label} className="slice" cx="75" cy="75" r={r} fill="none" stroke={d.color} strokeWidth={w}
              strokeDasharray={`${Math.max(len - (data.length > 1 ? 1.2 : 0), 0)} ${C}`} strokeDashoffset={-off}>
              <title>{d.label}: {d.value} ({Math.round((d.value / total) * 100)}%)</title>
            </circle>);
          off += len;
          return el;
        })}
      </g>
      {center !== undefined && <>
        <text x="75" y="79" textAnchor="middle" fontSize="26" fontWeight="700" fill="#172033">{center}</text>
        <text x="75" y="95" textAnchor="middle" fontSize="9" fill="#7b8499">customers</text></>}
    </svg>
  );
}

function Legend({ data }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  return <ul className="legend">{data.map(d => (
    <li key={d.label}><i style={{ background: d.color }} /><span>{d.label}</span>
      <b>{d.value}</b><em>{Math.round((d.value / total) * 100)}%</em></li>))}</ul>;
}

function Bars({ data, suffix = "" }) {
  const max = Math.max(...data.map(d => Math.abs(d.value)), 1), H = 120, bw = 44;
  return (
    <svg viewBox="0 0 400 180" width="100%" role="img" aria-label="Bar chart">
      {[0, 0.5, 1].map(t => (
        <g key={t}>
          <line x1="34" x2="400" y1={150 - H * t} y2={150 - H * t} stroke="#e9ecf2" strokeDasharray={t ? "3 4" : ""} />
          <text x="28" y={154 - H * t} textAnchor="end" fontSize="10" fill="#8a93a6">{max >= 10 ? Math.round(max * t) : (max * t).toFixed(1)}</text>
        </g>))}
      {data.map((d, i) => {
        const h = (Math.abs(d.value) / max) * H, x = 34 + (366 / data.length) * (i + 0.5) - bw / 2;
        return (
          <g key={d.label} className="bar">
            <rect x={x} y={150 - h} width={bw} height={h} rx="5" fill={d.color}><title>{d.label}: {d.value}{suffix}</title></rect>
            <text x={x + bw / 2} y={144 - h} textAnchor="middle" fontSize="11" fontWeight="600" fill="#3b4459">{d.value}{suffix}</text>
            <text x={x + bw / 2} y="170" textAnchor="middle" fontSize="11" fill="#5b647a">{d.label}</text>
          </g>);
      })}
    </svg>
  );
}

const Card = ({ title, sub, children }) => (
  <section className="card"><h3>{title}</h3>{sub && <p className="sub">{sub}</p>}{children}</section>);

function Progress({ label, value }) {
  return (
    <div className="prog"><span>{label}</span><b>{value}%</b><div><i style={{ width: `${Math.min(value, 100)}%` }} /></div></div>);
}

function Avatar({ name }) {
  const initials = name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  const colour = AVATARS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATARS.length];
  return <span className="avatar" style={{ background: colour }}>{initials}</span>;
}

const Risk = ({ c }) => (
  <div className="risk"><div><i style={{ width: `${c.risk}%`, background: COL[c.level] }} /></div>
    <span>{c.risk}%</span><em style={{ color: COL[c.level] }}>{c.level}</em></div>);

function Dashboard() {
  const [s, setS] = useState(null);
  const [top, setTop] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api("/api/summary"), api("/api/customers?risk=High")])
      .then(([a, b]) => { setS(a); setTop(b.slice(0, 5)); }).catch(e => setError(e.message));
  }, []);
  if (error) return <p role="alert" className="pad">{error}</p>;
  if (!s) return <p className="pad sub">Loading…</p>;

  const risk = ["Low", "Medium", "High"].map(l => ({ label: l, value: s.by_risk[l] || 0, color: COL[l] }));
  const planCol = { Basic: "#8fa3f5", Standard: "#4f6fe0", Premium: "#243a9c" };
  const plans = ["Basic", "Standard", "Premium"].map(k => ({ label: k, value: s.by_plan[k] || 0, color: planCol[k] }));
  const contract = Object.entries(s.avg_risk_by_contract).map(([k, v]) => ({ label: k, value: v, color: "#2f8fd1" }));
  const factors = Object.entries(s.factors).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .map(([k, v]) => ({ label: SHORT[k], value: v, color: v > 0 ? COL.High : COL.Low }));
  const kpis = [
    ["Total customers", s.total, "#2f8fd1"], ["High churn risk", s.by_risk.High || 0, COL.High],
    ["Average risk", `${s.avg_risk}%`, COL.Medium], ["Monthly revenue at risk", Math.round(s.revenue_at_risk).toLocaleString(), "#7a5af8"]];

  return (
    <div className="pad">
      <div className="kpis">{kpis.map(([t, v, c]) => (
        <div className="kpi" key={t} style={{ borderTopColor: c }}><span>{t}</span><b>{v}</b></div>))}</div>
      <div className="grid">
        <Card title="Customers by churn risk" sub="Low under 30%, high from 60%"><div className="row"><Ring data={risk} pie /><Legend data={risk} /></div></Card>
        <Card title="Average churn risk by contract" sub="Percent"><Bars data={contract} suffix="%" /></Card>
        <Card title="Customers by plan"><div className="row"><Ring data={plans} center={s.total} /><Legend data={plans} /></div></Card>
        <Card title="Model performance" sub="Measured on held-out test data">
          <Progress label="Accuracy" value={s.metrics.accuracy} />
          <Progress label="Recall (churners caught)" value={s.metrics.recall} />
          <Progress label="AUC score" value={Math.round(s.metrics.auc * 100)} />
          {s.metrics.synthetic && <p className="note">Trained on synthetic data.</p>}
        </Card>
        <Card title="What drives churn" sub="Model weights. Orange raises risk, green lowers it."><Bars data={factors} /></Card>
        <Card title="Most at-risk customers" sub="Highest predicted churn">
          {top.length === 0 ? <p className="note">No high-risk customers.</p> : top.map(c => (
            <div className="top" key={c.id}><Avatar name={c.name} /><div><b>{c.name}</b><span>{c.plan} · {c.tenure_months} months</span></div>
              <Risk c={c} /></div>))}
        </Card>
      </div>
    </div>
  );
}

const EMPTY = { name: "", tenure_months: 12, monthly_charges: 60, support_calls: 0, late_payments: 0, yearly_contract: 0 };

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const f = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <h2>{title}</h2>{children}</div></div>);
}

function Customers() {
  const [rows, setRows] = useState([]);
  const [risk, setRisk] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    api(`/api/customers?risk=${risk}&search=${encodeURIComponent(search)}`).then(setRows).catch(e => setMsg(e.message));
  }, [risk, search, tick]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 3500); return () => clearTimeout(t); }, [msg]);

  async function run(promise, ok) {
    try { await promise(); setMsg(ok); setTick(t => t + 1); return true; } catch (e) { setMsg(e.message); return false; }
  }
  async function add(e) {
    e.preventDefault(); setErr("");
    try {
      await api("/api/customers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      setOpen(false); setForm(EMPTY); setMsg("Customer added and scored."); setTick(t => t + 1);
    } catch (e2) { setErr(e2.message); }
  }
  function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    e.target.value = "";
    run(() => api("/api/upload", { method: "POST", body }), "CSV uploaded and scored.");
  }
  const set = k => e => setForm({ ...form, [k]: k === "name" ? e.target.value : Number(e.target.value) });

  return (
    <div className="pad">
      <div className="toolbar">
        <label className="search"><Icon d={ICONS.search} /><input placeholder="Search customers" value={search}
          onChange={e => setSearch(e.target.value)} aria-label="Search customers" /></label>
        <select value={risk} onChange={e => setRisk(e.target.value)} aria-label="Filter by risk">
          <option value="">All risk levels</option><option>High</option><option>Medium</option><option>Low</option></select>
        <span className="grow" />
        <label className="btn ghost"><Icon d={ICONS.upload} /> Upload CSV<input type="file" accept=".csv" onChange={upload} hidden /></label>
        <button className="btn" onClick={() => setOpen(true)}><Icon d={ICONS.plus} /> Add customer</button>
      </div>
      <div className="card flush"><div className="scroll"><table>
        <thead><tr><th>Customer</th><th>Plan</th><th>Tenure</th><th>Charges</th><th>Calls</th><th>Late</th><th>Contract</th><th>Churn risk</th><th /></tr></thead>
        <tbody>{rows.map(c => (
          <tr key={c.id}>
            <td><div className="who"><Avatar name={c.name} />{c.name}</div></td><td>{c.plan}</td><td>{c.tenure_months} mo</td>
            <td>{c.monthly_charges}</td><td>{c.support_calls}</td><td>{c.late_payments}</td>
            <td>{c.yearly_contract ? "Yearly" : "Monthly"}</td><td><Risk c={c} /></td>
            <td><button className="icon" aria-label={`Delete ${c.name}`}
              onClick={() => run(() => api(`/api/customers/${c.id}`, { method: "DELETE" }), "Customer deleted.")}><Icon d={ICONS.trash} /></button></td>
          </tr>))}</tbody>
      </table></div>
        {rows.length === 0 && <p className="empty">No customers match. Try another search or add one.</p>}
      </div>
      {open && (
        <Modal title="Add customer" onClose={() => setOpen(false)}>
          <form onSubmit={add} className="form">
            <label className="wide">Name<input required autoFocus value={form.name} onChange={set("name")} /></label>
            {["tenure_months", "monthly_charges", "support_calls", "late_payments"].map(k => (
              <label key={k}>{LABEL[k]}<input type="number" min="0" required value={form[k]} onChange={set(k)} /></label>))}
            <label className="wide">Contract<select value={form.yearly_contract} onChange={set("yearly_contract")}>
              <option value={0}>Monthly</option><option value={1}>Yearly</option></select></label>
            {err && <p role="alert" className="wide err">{err}</p>}
            <div className="wide actions"><button type="button" className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn">Add and predict</button></div>
          </form>
        </Modal>)}
      {msg && <div className="toast" role="status">{msg}</div>}
    </div>
  );
}

function App() {
  const [page, setPage] = useState("Dashboard");
  const pages = { Dashboard: ["Churn overview", "How likely your customers are to leave", "grid"],
    Customers: ["Customers", "Every customer with a predicted churn risk", "users"] };
  return (
    <div className="app">
      <aside>
        <div className="brand"><span>C</span> Churn Guard</div>
        <p className="group">Workspace</p>
        {Object.keys(pages).map(p => (
          <button key={p} className={page === p ? "nav on" : "nav"} onClick={() => setPage(p)}>
            <Icon d={ICONS[pages[p][2]]} /> {p}</button>))}
        <div className="foot">Logistic Regression<br />scikit-learn · SQLite</div>
      </aside>
      <main>
        <header><h1>{pages[page][0]}</h1><p>{pages[page][1]}</p></header>
        {page === "Dashboard" ? <Dashboard /> : <Customers />}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);