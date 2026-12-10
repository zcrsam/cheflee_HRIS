import React, { useState } from "react";
import * as L from "lucide-react";

/* Sidebar — logo + burger, menu search, grouped navigation with sub-pages, and the signed-in user card.
   It owns only its search text and the flyout state. Everything else comes in as props, so App.jsx stays in charge of navigation.

   Desktop: the burger shrinks the sidebar to an icon-only rail (and expands it again).
            In the rail, clicking an icon that has sub-pages opens a small flyout menu beside it
            (the rail stays collapsed). Clicking outside or the same icon again closes it.
   Mobile : the sidebar is a drawer; a round burger button (rendered here, top-left) opens it,
            the burger inside the drawer closes it. App.jsx has no burger of its own.

   Props
     modules      modules the current role may see (already permission-filtered)
     active       { mod, sub }  the page that is open now
     expanded     id of the module whose sub-menu is open (or null)   + setExpanded
     collapsed    icon-only rail on desktop?
     drawer       mobile drawer open?                                  + setDrawer
     onToggle     burger click (collapse/expand on desktop, open/close the drawer on mobile)
     onOpen       (moduleId, subId?, subLabel?) => open a page
     session      signed-in user     unread  number of unread notifications     out  log-out handler

   Logo: src/assets/Photos/chef-lee-logo.png (any folder directly inside src/assets works; .png .jpg .jpeg .svg .webp).
   If no file is found the text brand is shown instead.
*/

const LOGOS = import.meta.glob("./assets/*/chef-lee-logo.{png,jpg,jpeg,svg,webp,PNG,JPG,JPEG}", { eager: true, query: "?url", import: "default" });
// (Vite 4 or older: replace  query: "?url", import: "default"  with  as: "url".)
const LOGO = Object.values(LOGOS)[0] || "";

export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const Icon = ({ n, ...p }) => { const C = L[n] || L.Circle; return <C size={18} {...p} />; };

const SB_CSS = `
/* black + gold to match the logo */
.side{--gold:#C9A24A;--gold-d:#9A7621;--red:#C9A24A}
.side .nav,.side .sub,.side .me b{color:#111}
.side .nav svg{color:#111}
.side .grp{color:var(--gold-d);letter-spacing:.06em}
.side .nav:hover,.side .sub:hover{background:rgba(201,162,74,.14)}
.side .nav.on{background:linear-gradient(135deg,#E3C363,#C29B3C)!important;color:#111!important;box-shadow:0 6px 16px rgba(194,155,60,.35)!important}
.side .nav.on svg,.side .nav.on span{color:#111!important}
.side .sub.on{color:var(--gold-d)!important;font-weight:600;background:rgba(201,162,74,.14)}
.side .dot{background:#111!important;color:var(--gold)!important}
.side .sq{border-color:transparent}
.side .sq:focus-within{box-shadow:0 0 0 2px rgba(201,162,74,.55)}
.side .me{border-color:rgba(201,162,74,.55)}
.side .av{background:rgba(201,162,74,.22)!important;color:#111!important}
.side .icon{color:#111}
.cl.dark .side .nav,.cl.dark .side .sub,.cl.dark .side .me b,.cl.dark .side .nav svg,.cl.dark .side .icon{color:#f4f4f5}
.cl.dark .side .grp{color:var(--gold)}
.cl.dark .side .sub.on{color:var(--gold)!important}
.cl.dark .side .av{color:#f4f4f5!important}
.cl.dark .sb-logo{background:#fff;border-radius:8px;padding:4px 8px}

/* header + logo */
.side-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 16px 10px!important;margin:0 0 6px}
.sb-logo{display:block;width:176px;max-width:calc(100% - 52px);height:auto;max-height:64px;object-fit:contain;object-position:left center;margin:0}

/* flyout menu shown beside an icon when the rail is collapsed */
.fly-bg{position:fixed;inset:0;z-index:49}
.fly{position:fixed;left:84px;z-index:50;min-width:200px;padding:6px;background:#fff;color:#111;border:1px solid rgba(201,162,74,.55);border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.18);display:flex;flex-direction:column;gap:2px}
.fly-t{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9A7621;padding:6px 10px 4px}
.fly button{font:inherit;font-size:13px;text-align:left;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:inherit;cursor:pointer}
.fly button:hover{background:rgba(201,162,74,.14)}
.fly button.on{color:#9A7621;font-weight:600;background:rgba(201,162,74,.14)}
.cl.dark .fly{background:#1c1c1f;color:#f4f4f5}
.cl.dark .fly-t,.cl.dark .fly button.on{color:#C9A24A}

/* hide the scrollbar but keep the menu scrollable */
.cl .side nav{scrollbar-width:none;-ms-overflow-style:none}
.cl .side nav::-webkit-scrollbar{display:none}

/* round burger that opens the drawer on mobile (not in the top bar) */
.sb-mobile{display:none}
.sb-scrim{display:none}

@media (min-width:861px){
  /* layout: sidebar on the left, page on the right */
  .cl .shell{display:flex!important;align-items:flex-start}
  .cl .shell .side{position:sticky!important;top:0;height:100vh;flex:none;width:272px!important;min-width:272px!important;max-width:272px!important;transform:none!important;visibility:visible!important;opacity:1!important;display:flex!important;flex-direction:column;overflow:hidden;transition:width .2s,min-width .2s,max-width .2s}
  .cl .shell .side nav{flex:1;overflow-y:auto;overflow-x:hidden}
  .cl .shell .main{flex:1;min-width:0;margin-left:0!important}

  /* icon-only rail */
  .cl .shell.col .side{width:76px!important;min-width:76px!important;max-width:76px!important}
  .cl .shell.col .side-h{justify-content:center;padding:18px 0 10px!important}
  .cl .shell.col .sb-logo,.cl .shell.col .side .sq,.cl .shell.col .side .grp,.cl .shell.col .side .subs,.cl .shell.col .side .sb-lbl,.cl .shell.col .side .sb-chev,.cl .shell.col .side .me>div:not(.av){display:none!important}
  .cl .shell.col .side .nav{justify-content:center;gap:0;width:48px;height:44px;margin:4px auto;padding:0!important;position:relative}
  .cl .shell.col .side .nav .dot{position:absolute;top:3px;right:3px}
  .cl .shell.col .side .me{flex-direction:column;align-items:center;gap:8px;margin:8px;padding:10px 0;border:0;background:transparent}
}

@media (max-width:860px){
  .sb-mobile{display:inline-grid;place-items:center;position:fixed;top:14px;left:14px;z-index:60;width:40px;height:40px;padding:0}
  .sb-mobile.hide{display:none}
  .cl .top{padding-left:64px!important}
  .fly,.fly-bg{display:none}
  /* drawer must sit above the sticky top bar (z-index:30) and the floating burger, otherwise the logo/header is covered */
  .cl .side{z-index:70}
  .cl .side nav{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden}
  .cl .side .side-h{padding-top:calc(18px + env(safe-area-inset-top,0px))}
  .sb-scrim{display:block;position:fixed;inset:0;z-index:65;background:rgba(10,10,10,.45);backdrop-filter:blur(2px)}
}
`;

export default function Sidebar({ modules, active, expanded, setExpanded, collapsed, drawer, setDrawer, onToggle, onOpen, session, unread, out }) {
  const [nq, setNq] = useState("");
  const [fly, setFly] = useState(null); // { id, top } flyout for the icon-only rail
  const visible = modules.filter((m) => m.label.toLowerCase().includes(nq.toLowerCase()));
  const groups = [...new Set(visible.map((m) => m.group))];

  const rail = () => collapsed && window.innerWidth > 860;
  const flyMod = rail() && fly ? modules.find((m) => m.id === fly.id) : null;

  const click = (m, e) => {
    if (m.subs.length) {
      if (rail()) {
        // stay collapsed: show a flyout menu beside the icon (click again to close)
        const r = e.currentTarget.getBoundingClientRect();
        setFly(fly && fly.id === m.id ? null : { id: m.id, top: r.top });
      } else setExpanded(expanded === m.id ? null : m.id);
    } else { setFly(null); onOpen(m.id); setDrawer(false); }
  };

  return (<>
    <style>{SB_CSS}</style>
    <button className={`icon sb-mobile ${drawer ? "hide" : ""}`} title="Show menu" onClick={onToggle}><L.Menu size={20} /></button>
    {drawer && <div className="sb-scrim" onClick={() => setDrawer(false)} />}
    <aside className={`side ${drawer ? "open" : ""}`}>
      <div className="side-h">
        {LOGO ? <img className="sb-logo" src={LOGO} alt="Chef Lee" /> : <b className="brand sb-logo-t"><span className="logo">C</span><span className="sb-lbl">Chef Lee <span>HRIS</span></span></b>}
        <button className="icon" title="Show or hide menu" onClick={() => { setFly(null); onToggle(); }}>{drawer && window.innerWidth <= 860 ? <L.X size={20} /> : <L.Menu size={20} />}</button>
      </div>
      <div className="sq"><L.Search size={14} /><input placeholder="Search menu" value={nq} onChange={(e) => setNq(e.target.value)} /></div>
      <nav>{groups.map((g) => (
        <div key={g}>
          <div className="grp">{g}</div>
          {visible.filter((m) => m.group === g).map((m) => (
            <div key={m.id}>
              <button className={`nav ${active.mod === m.id ? "on" : ""}`} title={m.label} onClick={(e) => click(m, e)}>
                <Icon n={m.icon} /><span className="sb-lbl">{m.label}</span>
                {m.id === "notifications" && unread > 0 && <em className="dot">{unread}</em>}
                {m.subs.length > 0 && <L.ChevronDown size={14} className={`sb-chev ${expanded === m.id ? "rot" : ""}`} />}
              </button>
              {expanded === m.id && (
                <div className="subs">{m.subs.map((s) => (
                  <button key={s} className={`sub ${active.mod === m.id && active.sub === slug(s) ? "on" : ""}`}
                    onClick={() => { onOpen(m.id, slug(s), s); setDrawer(false); }}>{s}</button>))}
                </div>)}
            </div>))}
        </div>))}
      </nav>
      <div className="me card">
        <div className="av" title={session.title}>{session.title[0]}</div>
        <div><b>{session.title}</b><small>{session.owner} · {session.ref}</small></div>
        <button className="icon" title="Log out" onClick={out}><L.LogOut size={16} /></button>
      </div>
    </aside>

    {/* flyout sub-menu for the collapsed rail (outside <aside> so overflow:hidden doesn't clip it) */}
    {flyMod && (<>
      <div className="fly-bg" onClick={() => setFly(null)} />
      <div className="fly" style={{ top: Math.max(8, Math.min(fly.top, window.innerHeight - (flyMod.subs.length * 38 + 56))) }}>
        <div className="fly-t">{flyMod.label}</div>
        {flyMod.subs.map((s) => (
          <button key={s} className={active.mod === flyMod.id && active.sub === slug(s) ? "on" : ""}
            onClick={() => { onOpen(flyMod.id, slug(s), s); setFly(null); }}>{s}</button>))}
      </div>
    </>)}
  </>);
}