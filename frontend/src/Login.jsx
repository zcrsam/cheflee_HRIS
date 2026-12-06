import React, { useState, useEffect, useRef } from "react";
import * as L from "lucide-react";
import logo from "./assets/Photos/chef-lee-logo.png"; 

/* Chef Lee HRIS - landing page = login.
   Style: light, friendly app-style login (white card on a soft page, organic corner blobs).
   Palette follows the logo: black, graphite and silver.
   Sign in / Sign up / Forgot / Reset share one card: the old form fades out, the card height eases to the
   new form, the new form fades in, and the corner blobs drift to a new pose.
   DEMO ONLY: accounts and passwords live in localStorage. For production, authenticate against
   the Laravel API (Sanctum), hash passwords server-side and send real reset e-mails. */

const VERSION = "v1.0";
const FROM_HASH = { "#/forgot-password": "forgot", "#/reset-password": "reset", "#/signup": "signup" };
const TO_HASH = { forgot: "#/forgot-password", reset: "#/reset-password", signup: "#/signup", signin: "" };
const viewFromHash = () => FROM_HASH[window.location.hash] || "signin";
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const FADE_MS = 220; /* must match the .lg-in transition in the CSS */

const TEXT = {
  signin: ["Hello!", "Sign into your account"],
  signup: ["Create Account", "An Admin must approve your account before you can sign in."],
  forgot: ["Forgot password?", "Enter your account email and we'll send you a reset link."],
  reset: ["Reset password", "Choose a new password for your account."],
};

function Logo() {
  const [bad, setBad] = useState(!logo);
  return bad ? <b className="lg-logo-fb">CHEF LEE</b> : <img className="lg-logo" src={logo} alt="Chef Lee Korean Restaurant" onError={() => setBad(true)} />;
}

/* password fields: no copy, cut, paste, drag-and-drop or right-click menu */
const stop = (e) => e.preventDefault();
const NO_CLIP = { onCopy: stop, onCut: stop, onPaste: stop, onDrop: stop, onDragStart: stop, onContextMenu: stop };

function Field({ label, type = "text", icon, value, onChange, ...rest }) {
  const [show, setShow] = useState(false);
  const pw = type === "password";
  return (
    <label className="lg-fld"><span className="lg-lb">{label}</span>
      <span className="lg-ip">
        <span className="lg-ico">{pw ? <L.Lock size={16} /> : icon}</span>
        <input {...rest} {...(pw ? NO_CLIP : {})} type={pw && show ? "text" : type} value={value} onChange={(e) => onChange(e.target.value)} required />
        {pw && <button type="button" className="lg-eye" onClick={() => setShow(!show)} tabIndex={-1} aria-label={show ? "Hide password" : "Show password"}>{show ? <L.EyeOff size={17} /> : <L.Eye size={17} />}</button>}
      </span>
    </label>
  );
}

export default function Login({ users, setUsers, onLogin }) {
  const saved = (() => { try { return localStorage.getItem("cl:remember-email") || ""; } catch { return ""; } })();
  const [view, setViewRaw] = useState(viewFromHash);       /* drives the blobs (instant) */
  const [content, setContent] = useState(viewFromHash);    /* drives the form shown (after fade-out) */
  const [leaving, setLeaving] = useState(false);
  const [h, setH] = useState();                            /* animated card height */
  const timer = useRef();
  const inner = useRef(null);
  useEffect(() => { const p = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = p; }; }, []); /* the login page never scrolls */
  const [msg, setMsg] = useState(null);
  const [sent, setSent] = useState(false);
  const [f, setF] = useState({ ident: saved, pw: "", remember: !!saved, name: "", email: "", pw2: "", agree: false, rEmail: "", rPw: "", rPw2: "" });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const bad = (t) => setMsg({ ok: false, t }), good = (t) => setMsg({ ok: true, t });

  const go = (v) => {
    clearTimeout(timer.current);
    setViewRaw(v); setLeaving(true);
    timer.current = setTimeout(() => { setContent(v); setLeaving(false); }, FADE_MS);
  };
  const setView = (v) => {
    setMsg(null); setSent(false); go(v);
    try { window.history.replaceState(null, "", window.location.pathname + window.location.search + TO_HASH[v]); } catch {}
  };
  useEffect(() => { const hc = () => { setMsg(null); go(viewFromHash()); }; window.addEventListener("hashchange", hc); return () => { window.removeEventListener("hashchange", hc); clearTimeout(timer.current); }; }, []);

  useEffect(() => {
    const el = inner.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const findUser = (id) => { const k = id.trim().toLowerCase(); return users.find((u) => u.ref.toLowerCase() === k || (u.username || u.ref.split("@")[0]).toLowerCase() === k); };

  const signIn = (e) => {
    e.preventDefault();
    const u = findUser(f.ident);
    if (!u || (u.pw || "chef123") !== f.pw) return bad("Username/email or password is incorrect.");
    if (u.status === "Pending") return bad("Your account is waiting for Admin approval.");
    if (u.status !== "Active") return bad("This account is inactive. Ask an Admin to reactivate it.");
    try { f.remember ? localStorage.setItem("cl:remember-email", f.ident.trim()) : localStorage.removeItem("cl:remember-email"); } catch {}
    onLogin(u, f.remember);
  };

  const signUp = (e) => {
    e.preventDefault();
    const name = f.name.trim(), email = f.email.trim().toLowerCase();
    if (name.length < 2) return bad("Please enter your full name.");
    if (!EMAIL_RE.test(email)) return bad("Enter a valid email address.");
    if (users.some((u) => u.ref.toLowerCase() === email)) return bad("That email is already registered. Try signing in.");
    if (f.pw.length < 8) return bad("Password must be at least 8 characters.");
    if (f.pw !== f.pw2) return bad("Passwords do not match.");
    if (!f.agree) return bad("Please accept the data privacy and usage policy.");
    setUsers([...users, { id: "u" + Date.now(), title: name, ref: email, owner: "Employee", status: "Pending", pw: f.pw }]);
    setF((x) => ({ ...x, ident: email, pw: "", name: "", email: "", pw2: "", agree: false }));
    setView("signin"); good("Account created. An Admin must approve it before you can sign in.");
  };

  const forgot = (e) => {
    e.preventDefault();
    if (!EMAIL_RE.test(f.rEmail.trim())) return bad("Enter a valid email address.");
    setSent(true); good("If that email is registered, a reset link has been sent.");
  };

  const reset = (e) => {
    e.preventDefault();
    const u = findUser(f.rEmail);
    if (!u) return bad("No account found for that email.");
    if (f.rPw.length < 8) return bad("Password must be at least 8 characters.");
    if (f.rPw !== f.rPw2) return bad("Passwords do not match.");
    setUsers(users.map((x) => (x.id === u.id ? { ...x, pw: f.rPw } : x)));
    setF((x) => ({ ...x, ident: u.ref, pw: "", rPw: "", rPw2: "" }));
    setView("signin"); good("Password updated. Sign in with your new password.");
  };

  const [title, sub] = TEXT[content];
  return (
    <div className={`lg ${view === "signup" ? "sg" : ""}`}>
      {/* organic corner blobs (top-right + bottom-left) */}
      <svg className="lg-blob tr" viewBox="0 0 400 400" aria-hidden="true">
        <defs><linearGradient id="clg-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E3E5E9" /><stop offset="1" stopColor="#8B9098" /></linearGradient></defs>
        <path className="b b1" fill="rgba(110,116,126,.14)" d="M400 0V340C350 380 290 350 262 296C236 246 168 238 142 178C118 122 150 40 220 0Z" />
        <path className="b b2" fill="url(#clg-red)" d="M400 0V270C360 300 310 276 286 232C262 190 196 182 176 132C160 92 182 36 230 0Z" />
        <path className="b b3" fill="#17171A" d="M400 0V170C372 190 340 176 322 146C304 116 262 106 252 70C246 46 256 18 274 0Z" />
      </svg>
      <svg className="lg-blob bl" viewBox="0 0 400 400" aria-hidden="true">
        <path className="b b1" fill="rgba(110,116,126,.10)" d="M0 400V110C64 80 128 124 166 188C206 254 290 250 326 312C352 358 312 400 262 400Z" />
        <path className="b b2" fill="rgba(110,116,126,.18)" d="M0 400V220C50 204 100 236 128 282C150 318 196 332 214 400Z" />
      </svg>

      <main className="lg-wrap">
        <Logo />
        <p className="lg-hris">Human Resource Information System</p>

        <div className="lg-hw" style={h ? { height: h } : undefined}>
          <div className={`lg-in ${leaving ? "out" : ""}`} ref={inner}>
            <div className="lg-box">
              {content !== "signin" && content !== "signup" && <button className="lg-back" onClick={() => setView("signin")}><L.ArrowLeft size={14} /> Back to sign in</button>}
              <h2>{title}</h2><p className="lg-sub">{sub}</p>

              {msg && <div className={`lg-msg ${msg.ok ? "ok" : "err"}`} role="alert">{msg.ok ? <L.CheckCircle2 size={15} /> : <L.AlertCircle size={15} />}<span>{msg.t}</span></div>}

              {content === "signin" && (
                <form className="lg-f" onSubmit={signIn}>
                  <Field label="Username or Email" icon={<L.User size={16} />} value={f.ident} onChange={set("ident")} autoComplete="username" autoFocus placeholder="Enter your username or email" />
                  <Field label="Password" type="password" value={f.pw} onChange={set("pw")} autoComplete="current-password" placeholder="Enter your password" />
                  <div className="lg-row">
                    <label className="lg-chk" title="Saves your email on this device"><input type="checkbox" checked={f.remember} onChange={(e) => set("remember")(e.target.checked)} /><span>Remember me</span></label>
                    <button type="button" className="lg-link muted" onClick={() => { set("rEmail")(f.ident.includes("@") ? f.ident : ""); setView("forgot"); }}>Forgot your password?</button>
                  </div>
                  <button className="lg-btn">Sign In</button>
                </form>)}

              {content === "signup" && (
                <form className="lg-f two" onSubmit={signUp}>
                  <Field label="Name" icon={<L.User size={16} />} value={f.name} onChange={set("name")} autoComplete="name" autoFocus placeholder="Enter your full name" />
                  <Field label="Email" type="email" icon={<L.Mail size={16} />} value={f.email} onChange={set("email")} autoComplete="email" placeholder="Enter your email" />
                  <Field label="Password" type="password" value={f.pw} onChange={set("pw")} autoComplete="new-password" placeholder="At least 8 characters" />
                  <Field label="Confirm password" type="password" value={f.pw2} onChange={set("pw2")} autoComplete="new-password" placeholder="Repeat your password" />
                  <label className="lg-chk wrap"><input type="checkbox" checked={f.agree} onChange={(e) => set("agree")(e.target.checked)} /><span>I agree to the company <b>data privacy and HRIS usage policy</b>.</span></label>
                  <button className="lg-btn">Register Now</button>
                </form>)}

              {content === "forgot" && (
                <form className="lg-f" onSubmit={forgot}>
                  <Field label="Email" type="email" icon={<L.Mail size={16} />} value={f.rEmail} onChange={set("rEmail")} autoComplete="email" autoFocus placeholder="Enter your email" />
                  <button className="lg-btn">Send reset link</button>
                  {sent && <button type="button" className="lg-btn alt" onClick={() => setView("reset")}>Open reset page (demo: no email server)</button>}
                </form>)}

              {content === "reset" && (
                <form className="lg-f" onSubmit={reset}>
                  <Field label="Email" type="email" icon={<L.Mail size={16} />} value={f.rEmail} onChange={set("rEmail")} autoComplete="email" placeholder="Enter your email" />
                  <Field label="New password" type="password" value={f.rPw} onChange={set("rPw")} autoComplete="new-password" autoFocus placeholder="At least 8 characters" />
                  <Field label="Confirm new password" type="password" value={f.rPw2} onChange={set("rPw2")} autoComplete="new-password" placeholder="Repeat your password" />
                  <button className="lg-btn">Update password</button>
                </form>)}
            </div>

            <p className="lg-switch">
              {content === "signin" && <>Don't have an account? <button type="button" className="lg-link" onClick={() => setView("signup")}>Register Now</button></>}
              {content === "signup" && <>Already have an account? <button type="button" className="lg-link" onClick={() => setView("signin")}>Sign In</button></>}
            </p>
            <p className="lg-note"><L.Lock size={12} /> Authorized personnel only. Activity is logged. · HRIS {VERSION}</p>
          </div>
        </div>

      </main>
    </div>
  );
}

/* every rule is prefixed with ".cl" so it beats the app-wide input/button/label styles. */
export const LOGIN_CSS = `
.cl .lg{--ink:#141416;--g:#2F3034;--mut:#6F7378;--line:#DADCE0;--bg:#F4F5F7;--ease:cubic-bezier(.65,.05,.25,1);
  position:fixed;inset:0;overflow:hidden;display:flex;padding:20px 18px;background:var(--bg);color:var(--ink)}
/* blobs */
.cl .lg-blob{position:absolute;pointer-events:none;z-index:0;width:clamp(220px,30vw,440px);height:auto}
.cl .lg-blob.tr{top:0;right:0}
.cl .lg-blob.bl{bottom:0;left:0}
.cl .lg-blob .b{transform-box:view-box;transition:transform 1s var(--ease)}
.cl .lg-blob.tr .b{transform-origin:100% 0}
.cl .lg-blob.bl .b{transform-origin:0 100%}
.cl .lg.sg .tr .b1{transform:rotate(-8deg) scale(1.08)}
.cl .lg.sg .tr .b2{transform:rotate(-15deg) scale(1.02)}
.cl .lg.sg .tr .b3{transform:rotate(14deg) scale(1.25)}
.cl .lg.sg .bl .b1{transform:rotate(8deg) scale(1.1)}
.cl .lg.sg .bl .b2{transform:rotate(-10deg) scale(1.2)}
/* column */
.cl .lg-wrap{position:relative;z-index:1;width:100%;max-width:410px;margin:auto;display:flex;flex-direction:column;align-items:center;transition:max-width .6s var(--ease)}
.cl .lg.sg .lg-wrap{max-width:560px}
.cl .lg-logo{display:block;width:170px;max-width:60%;height:auto;object-fit:contain;border:0;border-radius:0;background:none;box-shadow:none;mix-blend-mode:multiply}
.cl .lg-logo-fb{font-size:24px;font-weight:800;letter-spacing:.06em;color:var(--ink)}
.cl .lg-hris{margin:8px 0 14px;font-size:13px;font-weight:500;color:var(--mut)}
.cl .lg-hw{width:100%;transition:height .5s var(--ease)}
.cl .lg-in{width:100%;opacity:1;transform:none;transition:opacity ${220}ms ease,transform ${220}ms ease}
.cl .lg-in.out{opacity:0;transform:translateY(8px);pointer-events:none}
/* white card */
.cl .lg-box{background:#fff;border:1px solid rgba(20,20,22,.06);border-radius:20px;padding:28px 28px 24px;box-shadow:0 20px 50px rgba(20,20,22,.08),0 2px 6px rgba(20,20,22,.04)}
.cl .lg-box h2{margin:0;text-align:left;font-size:24px;line-height:1.15;font-weight:700;letter-spacing:-.02em;color:var(--ink)}
.cl .lg-sub{margin:6px 0 22px;text-align:left;font-size:13.5px;font-weight:400;line-height:1.5;color:var(--mut)}
.cl .lg-back{display:inline-flex;align-items:center;gap:6px;margin:0 0 10px;padding:0;background:none;border:0;font:inherit;font-size:13px;color:var(--mut);cursor:pointer}
.cl .lg-back:hover{color:var(--ink)}
.cl .lg-f{display:flex;flex-direction:column;gap:14px}
.cl .lg-f.two{display:grid;grid-template-columns:1fr 1fr;gap:12px 22px}
.cl .lg-f.two .lg-chk,.cl .lg-f.two .lg-btn{grid-column:1/-1}
.cl .lg-f.two .lg-btn{justify-self:stretch}
.cl .lg-fld{display:flex;flex-direction:column;gap:6px;margin:0;min-width:0}
.cl .lg-lb{font-size:12.5px;font-weight:600;color:var(--g)}
.cl .lg-ip{position:relative;display:flex;align-items:center}
.cl .lg .lg-ip input:not([type=checkbox]):not([type=radio]){width:100%;box-sizing:border-box;height:44px;padding:0 40px;border:1px solid var(--line);border-radius:12px;background:#F6F7F9;box-shadow:none;font:inherit;font-size:14.5px;font-weight:500;color:var(--ink);transition:border-color .2s,background .2s,box-shadow .2s}
.cl .lg .lg-ip input:not([type=checkbox]):not([type=radio]):focus{border-color:var(--ink);background:#fff;outline:none;box-shadow:0 0 0 4px rgba(20,20,22,.07)}
.cl .lg .lg-ip input:-webkit-autofill{-webkit-text-fill-color:#141416;-webkit-box-shadow:0 0 0 1000px #F6F7F9 inset;border-radius:12px}
.cl .lg .lg-ip input::-webkit-contacts-auto-fill-button,.cl .lg .lg-ip input::-webkit-credentials-auto-fill-button{visibility:hidden;display:none!important;pointer-events:none;position:absolute;right:0}
.cl .lg .lg-ip input::placeholder{color:#A4A8AE;font-weight:400;font-size:14px}
.cl .lg-ico{position:absolute;left:14px;display:grid;color:#7A7E85;pointer-events:none;transition:color .2s}
.cl .lg-ip:focus-within .lg-ico{color:var(--ink)}
.cl .lg-eye{position:absolute;right:6px;display:grid;place-items:center;width:34px;height:34px;padding:0;background:none;border:0;border-radius:8px;color:#7A7E85;cursor:pointer;transition:color .2s,background .2s}
.cl .lg-eye:hover{color:var(--ink);background:rgba(20,20,22,.05)}
.cl .lg-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px}
.cl .lg label.lg-chk{display:flex;flex-direction:row;align-items:center;gap:8px;width:auto;margin:0;font-size:12.5px;font-weight:400;color:var(--mut);cursor:pointer;white-space:nowrap}
.cl .lg label.lg-chk.wrap{align-items:flex-start;white-space:normal;line-height:1.45}
.cl .lg label.lg-chk b{color:var(--ink);font-weight:700}
.cl .lg label.lg-chk input{flex:none;appearance:none;-webkit-appearance:none;width:18px;height:18px;margin:1px 0 0;padding:0;border:1.5px solid #B9BCC2;border-radius:5px;background:#fff center/12px no-repeat;cursor:pointer;transition:background .2s,border-color .2s}
.cl .lg label.lg-chk input:checked{background-color:#141416;border-color:#141416;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E")}
.cl .lg label.lg-chk input:focus-visible{outline:2px solid #141416;outline-offset:2px}
.cl .lg .lg-link{display:inline;padding:0;background:none;border:0;font:inherit;font-size:inherit;font-weight:700;color:var(--ink);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.cl .lg .lg-link.muted{font-size:12.5px;font-weight:400;color:var(--mut);text-decoration:none;white-space:nowrap}
.cl .lg .lg-link.muted:hover{color:var(--ink)}
.cl .lg .lg-btn{align-self:stretch;width:100%;min-width:0;height:46px;margin-top:6px;padding:0 20px;border:0;border-radius:12px;background:linear-gradient(180deg,#2E2F33,#141416);color:#fff;font:inherit;font-size:14.5px;font-weight:600;letter-spacing:.01em;cursor:pointer;box-shadow:0 6px 16px rgba(20,20,22,.22);transition:transform .25s var(--ease),box-shadow .25s var(--ease)}
.cl .lg .lg-btn:hover{transform:translateY(-1px);box-shadow:0 10px 22px rgba(20,20,22,.28)}
.cl .lg .lg-btn:active{transform:translateY(0)}
.cl .lg .lg-btn.alt{width:100%;background:#fff;color:var(--ink);border:1.5px solid var(--line);box-shadow:none;font-size:13px;font-weight:600}
.cl .lg .lg-btn.alt:hover{border-color:var(--ink);box-shadow:none}
.cl .lg-msg{display:flex;align-items:flex-start;gap:8px;margin:0 0 14px;padding:9px 12px;border-radius:12px;font-size:13px;line-height:1.4}
.cl .lg-msg svg{flex:none;margin-top:1px}
.cl .lg-msg.err{background:#FDECEC;color:#B42318}
.cl .lg-msg.ok{background:#E8F7EE;color:#12724A}
.cl .lg-switch{margin:16px 0 0;text-align:center;font-size:13.5px;font-weight:500;color:var(--mut);min-height:1px}
.cl .lg-note{display:flex;align-items:center;justify-content:center;gap:6px;margin:8px 0 0;font-size:12px;color:var(--mut)}
/* narrow phones: one column */
@media (max-width:520px){
  .cl .lg{padding:14px 12px}
  .cl .lg-f.two{grid-template-columns:1fr;gap:10px}
  .cl .lg-box{padding:20px 18px 18px}
  .cl .lg-box h2{font-size:22px}
}
/* short screens: tighten everything so nothing scrolls */
@media (max-height:760px){
  .cl .lg-logo{width:140px}
  .cl .lg-hris{margin:6px 0 10px;font-size:12px}
  .cl .lg-box{padding:20px 24px 18px}
  .cl .lg-box h2{font-size:24px}
  .cl .lg-sub{margin:4px 0 14px;font-size:13px}
  .cl .lg-f{gap:10px}.cl .lg-f.two{gap:8px 22px}
  .cl .lg .lg-ip input:not([type=checkbox]):not([type=radio]){height:40px}
  .cl .lg .lg-btn{height:42px}
  .cl .lg-switch{margin-top:12px}
}
@media (max-height:620px){
  .cl .lg-hris,.cl .lg-note{display:none}
  .cl .lg-logo{width:120px}
}
/* safety net for very small phones: scroll only if the form truly cannot fit */
@media (max-width:520px) and (max-height:700px){ .cl .lg{overflow-y:auto} }
@media (prefers-reduced-motion:reduce){
  .cl .lg-in,.cl .lg-hw,.cl .lg-wrap,.cl .lg-blob .b,.cl .lg .lg-btn{transition-duration:.01ms!important}
}
`;