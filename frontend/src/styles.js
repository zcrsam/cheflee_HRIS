export const CSS = `
.cl{--red:#c8102e;--bg:#fff;--bg2:#f4f4f5;--bd:#d4d4d8;--ink:#26272b;--mut:#71717a;--card:#fff;font:15px/1.5 "Pretendard","Segoe UI",system-ui,sans-serif;color:var(--ink);background:var(--bg);min-height:100vh}
.cl.dark{--bg:#18181b;--bg2:#222226;--bd:#3a3a40;--ink:#ececee;--mut:#a1a1aa;--card:#26262b}
.cl *{box-sizing:border-box}.cl h1,.cl h2,.cl h3{margin:0;font-family:Georgia,"Noto Serif KR",serif;font-weight:600}
.cl button{font:inherit;color:inherit;cursor:pointer}.muted{color:var(--mut)}.grow{flex:1}.pad{padding:16px}
.btn{background:var(--red);color:#fff!important;border:0;border-radius:8px;padding:8px 14px;display:inline-flex;gap:6px;align-items:center;text-decoration:none;font-weight:500}
.btn.ghost{background:transparent;color:var(--ink)!important;border:1px solid var(--bd)}.btn:focus-visible,.cl button:focus-visible,.cl input:focus-visible{outline:2px solid var(--red);outline-offset:2px}
.icon{background:none;border:0;padding:6px;border-radius:6px;position:relative;display:inline-flex}.icon:hover{background:var(--bg2)}.icon:disabled{opacity:.35}
.link{background:none;border:0;color:var(--mut);display:flex;gap:4px;align-items:center;padding:0;margin-bottom:12px}
.card{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:18px;box-shadow:0 1px 3px #0001}
input,select,textarea{font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:8px 10px;width:100%}
label{display:grid;gap:4px;font-size:13px;color:var(--mut)}.err{color:var(--red);font-size:13px}
.brand{font-family:Georgia,serif;font-size:20px}.brand span{color:var(--red);font-size:.7em;margin-left:4px}
.burger{display:none;background:none;border:0}
/* landing */
.lnav{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;padding:14px 5vw;background:var(--bg);border-bottom:1px solid var(--bd)}
.links{display:flex;gap:22px;align-items:center}.links a{color:var(--ink);text-decoration:none}.links a:hover{color:var(--red)}
.hero{display:grid;grid-template-columns:1.1fr 1fr;gap:40px;align-items:center;padding:8vh 5vw;background:var(--bg2);min-height:78vh}
.hero h1{font-size:clamp(36px,5.5vw,68px);line-height:1.05;margin-bottom:18px}.hero p{max-width:46ch;color:var(--mut);margin-bottom:24px}
.hero-g{display:flex;gap:10px;height:380px}.hero-g i{flex:1;border-radius:14px;background:linear-gradient(160deg,#c8102e,#5a0a17);transition:flex .5s}.hero-g i:nth-child(2){background:linear-gradient(160deg,#9ca3af,#3f3f46)}.hero-g i:nth-child(3){background:linear-gradient(160deg,#f1ece4,#b9b2a6)}.hero-g i:hover{flex:2.4}
.sec{padding:9vh 5vw}.sec.alt{background:var(--bg2)}.sec h2{font-size:34px;margin-bottom:22px}.two p{max-width:62ch;color:var(--mut);font-size:17px}
.grid4{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:20px}.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:16px}
.dish .ph{height:150px;border-radius:10px;margin-bottom:12px;background:linear-gradient(135deg,#c8102e,#e8a0a8)}.dish .p1{background:linear-gradient(135deg,#d6cfc2,#8a8478)}.dish .p2{background:linear-gradient(135deg,#8c1124,#3a3a40)}.dish .p3{background:linear-gradient(135deg,#e5484d,#f1ece4)}.dish p{color:var(--mut);margin:4px 0 0}
.foot{display:grid;gap:6px;padding:40px 5vw;background:#26272b;color:#d4d4d8}
.login{min-height:100vh;display:grid;place-items:center;background:var(--bg2);padding:16px}.lcard{width:min(400px,100%);display:grid;gap:14px}
/* shell */
.shell{display:grid;grid-template-columns:292px 1fr;min-height:100vh}
.side{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;background:var(--bg2);border-right:1px solid var(--bd)}
.side-h{padding:18px 18px 8px;display:flex;justify-content:space-between}.side nav{flex:1;overflow-y:auto;padding:4px 10px}
.grp{font-size:12px;color:var(--mut);margin:14px 8px 4px}
.nav{width:100%;display:flex;gap:10px;align-items:center;background:none;border:0;border-left:3px solid transparent;border-radius:6px;padding:8px 10px;text-align:left}.nav span{flex:1}.nav:hover{background:var(--bd)}.nav.on{border-left-color:var(--red);background:var(--card);color:var(--red);font-weight:600}.rot{transform:rotate(180deg)}
.subs{margin:2px 0 6px 22px;border-left:1px solid var(--bd)}.sub{display:block;width:100%;text-align:left;background:none;border:0;padding:6px 12px;font-size:14px;color:var(--mut)}.sub:hover{color:var(--ink)}.sub.on{color:var(--red);font-weight:600}
.me{display:flex;gap:10px;align-items:center;padding:12px 14px;border-top:1px solid var(--bd)}.me small{display:block;color:var(--mut);font-size:11px;word-break:break-all}.me>div:nth-child(2){flex:1;min-width:0}
.av{width:34px;height:34px;border-radius:50%;background:var(--red);color:#fff;display:grid;place-items:center;font-weight:700}
.dot{font-style:normal;background:var(--red);color:#fff;border-radius:9px;font-size:11px;padding:0 6px;min-width:18px;text-align:center}.icon .dot{position:absolute;top:0;right:0}
.main{min-width:0}.top{display:flex;align-items:center;gap:8px;padding:14px 24px;border-bottom:1px solid var(--bd);position:sticky;top:0;background:var(--bg);z-index:3}.top h1{font-size:22px}
.body{padding:24px;display:grid;gap:16px;align-content:start}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}.stat{display:grid;gap:2px}.stat svg{color:var(--red)}.stat b{font-size:28px;font-family:Georgia,serif}.stat span{color:var(--mut);font-size:13px}
.bars{display:grid;gap:8px;margin-top:10px}.bar{display:grid;grid-template-columns:110px 1fr 28px;gap:8px;align-items:center;font-size:13px}.bar div{background:var(--bg2);height:10px;border-radius:5px;overflow:hidden}.bar i{display:block;height:100%}
.al{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0;padding:8px 12px;border-radius:8px;background:var(--bg2);border-left:3px solid var(--bd)}.al.bad{border-color:var(--red)}.al.warn{border-color:#d97706}.al.rd{opacity:.5}
.bar-t{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.bar-t select,.bar-t .search{width:auto}.search{display:flex;align-items:center;gap:6px;border:1px solid var(--bd);border-radius:8px;padding:0 10px;background:var(--bg)}.search input{border:0;padding:8px 0;outline:0;background:none}
.tbl{padding:0;overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{padding:10px 14px;text-align:left;border-bottom:1px solid var(--bd);white-space:nowrap}th{font-size:13px;color:var(--mut);cursor:pointer;font-weight:600;text-transform:capitalize}tr:hover td{background:var(--bg2)}.act{display:flex;gap:2px}
.badge{padding:2px 10px;border-radius:99px;font-size:12px;background:var(--bg2);border:1px solid var(--bd)}.badge.Active,.badge.Approved,.badge.Completed{background:#16a34a22;border-color:#16a34a;color:#16a34a}.badge.Overdue{background:#c8102e22;border-color:var(--red);color:var(--red)}.badge.Pending{background:#d9770622;border-color:#d97706;color:#d97706}
.pager{display:flex;gap:10px;align-items:center;justify-content:flex-end}.pager .muted{margin-right:auto}
.scrim{position:fixed;inset:0;background:#0008;display:grid;place-items:center;z-index:20;padding:16px}.modal{width:min(440px,100%);max-height:90vh;overflow:auto}.modal.wide{width:min(760px,100%)}.mh{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.form{display:grid;gap:12px}.row{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}
.empty{text-align:center;display:grid;gap:8px;justify-items:center;padding:48px}.toast{position:fixed;bottom:20px;right:20px;background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:10px;display:flex;gap:8px;align-items:center;z-index:30}.toast.bad{background:var(--red);color:#fff}
.side-h .x{display:none}

/* ---- v3: soft dashboard look ---- */
.cl{--red:#e5483b;--bg:#f6f5f3;--bg2:#efeeeb;--bd:#e7e5e1;--card:#fff;--ink:#23222a;--mut:#8a8893;font-family:"Plus Jakarta Sans","Inter","Segoe UI",system-ui,sans-serif}
.cl.dark{--bg:#17171a;--bg2:#202024;--bd:#2f2f35;--card:#222227;--ink:#f0f0f2;--mut:#9a9aa5}
.cl h1,.cl h2,.cl h3{font-family:inherit;font-weight:700}
.card{border-radius:18px;border:1px solid var(--bd);box-shadow:0 1px 2px #0000000a,0 8px 24px #00000006}
.cl.dark .card{box-shadow:none}
.shell{background:var(--bg);transition:grid-template-columns .2s}.shell.col{grid-template-columns:0 1fr}.shell.col .side{display:none}
.side{background:var(--card);padding:6px 8px 8px;gap:2px}.side-h .brand{display:flex;align-items:center;gap:8px;font-family:inherit;font-weight:700;font-size:18px}.side-h .brand span:not(.logo){color:var(--mut);font-size:.75em;font-weight:500;margin:0}
.logo{width:30px;height:30px;border-radius:9px;background:var(--red);color:#fff;display:grid;place-items:center;font-size:15px}
.sq{display:flex;align-items:center;gap:8px;margin:6px 8px;padding:0 12px;border-radius:12px;background:var(--bg2);color:var(--mut)}.sq input{border:0;background:none;padding:10px 0;outline:0}
.grp{font-size:12px;font-weight:600;margin:16px 10px 6px}
.nav{border:0;border-radius:12px;padding:10px 12px;margin:2px 0}.cl .nav,.cl .nav.on{border-left:0}
.nav{font-size:14px}.nav:hover{background:var(--bg2)}.cl .nav.on,.cl .nav.on:hover{background:var(--red);color:#fff;font-weight:600;box-shadow:0 6px 16px #e5483b44}
.subs{border-left:0;margin:2px 0 6px 18px}.sub{border-radius:10px;padding:7px 12px}.sub:hover{background:var(--bg2)}.sub.on{background:#e5483b18;color:var(--red)}
.me{margin:8px 4px 0;border-radius:16px;padding:10px 12px;border:1px solid var(--bd);box-shadow:none}
.av{border-radius:12px;background:#e5483b22;color:var(--red)}.av.sm{display:inline-grid;width:26px;height:26px;border-radius:8px;font-size:11px;background:var(--bg2);color:var(--mut);margin-right:6px;vertical-align:middle}
.top{background:transparent;border:0;padding:20px 28px 0}.top h1{font-size:20px}.burger{display:inline-flex;border:1px solid var(--bd);border-radius:10px;padding:8px;background:var(--card)}.side-h .x{display:none}
.top .icon{border:1px solid var(--bd);border-radius:10px;padding:9px;background:var(--card)}
.body{padding:20px 28px 40px}
.btn{border-radius:12px;box-shadow:0 6px 14px #e5483b33}.btn.ghost{box-shadow:none;background:var(--card)}
.search,input,select,textarea{border-radius:12px}.search{background:var(--card)}
.greet{display:grid;gap:2px}.greet h2{font-size:26px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr) 1.3fr;gap:0;padding:22px 0;background:linear-gradient(135deg,var(--card),var(--bg2))}
.kpi{padding:0 24px;border-right:1px solid var(--bd);display:grid;gap:6px;align-content:start}.kl{display:flex;gap:8px;align-items:center;color:var(--mut);font-size:13px}
.chip{width:30px;height:30px;border-radius:9px;background:#e5483b18;color:var(--red);display:grid;place-items:center}
.kpi b{font-size:30px;font-weight:700;letter-spacing:-.02em}.pill{justify-self:start;font-size:12px;padding:2px 10px;border-radius:99px;background:#16a34a18;color:#15803d}
.gauge{display:grid;justify-items:center;position:relative;padding:0 16px}.gauge svg{width:170px}.gauge path{fill:none;stroke-width:16;stroke-linecap:round}.g0{stroke:var(--bd)}.g1{stroke:var(--red)}
.gauge b{position:absolute;top:52px;font-size:26px}.gauge small{margin-top:-4px;font-size:12px}
.dgrid{display:grid;grid-template-columns:1.8fr 1fr;gap:16px}.dgrid.b{grid-template-columns:1fr 1.6fr}.ch{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.ch h3{font-size:16px}
.area{width:100%;height:auto}.split{display:flex;gap:24px;border-top:1px solid var(--bd);margin-top:18px;padding-top:14px}.split div{display:grid}.split b{font-size:22px}
.bar div{height:8px;border-radius:4px}.bar i{border-radius:4px}
.li{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--bd)}.li:last-child{border:0}.li .av{width:36px;height:36px;margin:0;display:grid}.li div{flex:1}.li small{display:block}
.tbl2{overflow:hidden}.tbl2 .tbl{box-shadow:none;border:0}
th{text-transform:none;font-weight:500}.tbl{border-radius:18px}
.al{border-radius:12px}
@media(max-width:1100px){.kpis{grid-template-columns:repeat(2,1fr);row-gap:20px}.kpi{border:0}.gauge{grid-column:1/-1}.dgrid,.dgrid.b{grid-template-columns:1fr}}
@media(max-width:860px){.shell,.shell.col{grid-template-columns:1fr}.side-h .x{display:inline-flex}.shell.col .side{display:flex}.top,.body{padding-left:14px;padding-right:14px}.side{position:fixed;z-index:15;width:280px;transform:translateX(-100%);transition:transform .25s}.side.open{transform:none}.burger,.side-h .x{display:inline-flex}
.hero{grid-template-columns:1fr}.hero-g{height:200px}.links{display:none;position:absolute;top:100%;left:0;right:0;flex-direction:column;background:var(--bg);padding:16px;border-bottom:1px solid var(--bd)}.links.open{display:flex}}

/* resets for Vite starter styles (index.css / App.css) */
html,body,#root{margin:0;padding:0;max-width:none;width:100%;min-width:0;display:block;text-align:left;place-items:unset}
.cl{text-align:left;width:100%}
.cl h1,.cl h2,.cl h3{color:var(--ink)}
.cl .muted,.cl label,.cl th{color:var(--mut)}
.cl select{appearance:none;-webkit-appearance:none;padding-right:30px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%2371717a' stroke-width='2'%3E%3Cpath d='m2 4 4 4 4-4'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center}
.bar-t select{height:38px}
.cl button{border:1px solid transparent;background:none}
.cl .btn{background:var(--red);border:0}.cl .btn.ghost{background:transparent;border:1px solid var(--bd)}
.cl .nav{border:0}
.top{min-height:60px}.top h1{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.portal{min-height:100vh;display:grid;grid-template-columns:1fr 1fr}.portal-l{background:#26272b;color:#ececee;padding:48px 5vw;display:flex;flex-direction:column;justify-content:space-between;border-top:6px solid var(--red)}.portal-l h1{font-size:clamp(34px,4.5vw,56px);color:#fff!important;margin-bottom:12px}.portal-l p{max-width:42ch;color:#a1a1aa}.portal-l small{color:#a1a1aa}.portal-r{display:grid;place-items:center;padding:24px;background:var(--bg)}.portal .lcard{width:min(380px,100%);display:grid;gap:14px}.small{font-size:12px;margin:0}
@media(max-width:860px){.portal{grid-template-columns:1fr}.portal-l{gap:24px;padding:28px 6vw}}
.grp-r td{background:var(--bg2)!important;font-size:12px;font-weight:700;color:var(--red);letter-spacing:.06em;padding:6px 14px}
.pager .per{width:auto}.check td,.check th{padding:8px 10px}.check .dc{text-align:center;font-size:11px;white-space:normal;min-width:64px;line-height:1.2}
.check td:first-child,.check th:first-child{position:sticky;left:0;background:var(--card);z-index:1;min-width:200px}
.tick{width:22px;height:22px;border-radius:7px;border:1.5px solid var(--bd)!important;background:var(--bg)!important;display:inline-grid;place-items:center;padding:0;color:#fff}.tick.y{background:var(--red)!important;border-color:var(--red)!important}
@media(prefers-reduced-motion:reduce){.cl *{transition:none!important}}

/* ---- additions for revised modules ---- */
.link{display:inline-flex}
.kpis.three{grid-template-columns:repeat(3,1fr);row-gap:20px}
`;