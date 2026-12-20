/* BHW 매크로 설치 페이지 — 대표 기능 5개 시연 (2026-12-19 P9F)
   가상 화면 1920×1080 위에 PowerPoint 창과 매크로 창을 HTML 로 재현하고, 커서·클릭·입력을 시간 순서로 재생한다.
   창 제목·안내 문구는 2.2.9 소스 문구를 따른다(근거는 장면마다 주석). 슬라이드 내용과 숫자는 예시다.
   여는 방법은 장면 1만 [매크로 메뉴] 검색이고, 나머지는 별칭 입력(별칭.bas Al_Curated: ft·ss·im·tpl·pb)으로 연다. */
(() => {
"use strict";
const SLOTS = window.BHW_SLOTS || {};
const MAC = window.BHW_MACROS || [];
const CATS = window.BHW_MENU_CATS || [];
const RM = window.matchMedia("(prefers-reduced-motion: reduce)");
const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
class Cancel extends Error {}

const CURSOR = '<svg width="26" height="34" viewBox="0 0 26 34"><path d="M2 2 L2 27 L8.5 21 L12.8 31.5 L17 29.7 L12.8 19.6 L21.5 19.6 Z" fill="#fff" stroke="#1b1b1d" stroke-width="1.6" stroke-linejoin="round"/></svg>';

/* ---------- 무대 ---------- */
/* 실제 캡처 크기(px). 재현 크기와 다른 창은 캡처 크기를 따른다. */
const SLOT_SIZE = {alias: [496, 280], dimResult: [384, 130], similarResult: [386, 166], imageConfirm: [410, 210], imageDone: [284, 158], partsResult: [386, 132]};
/* 캡처 위에서 실제로 움직이거나 누르는 자리(캡처 px: x, y, 폭, 높이). 재현 요소를 그 자리에 올려 커서·입력이 캡처와 맞게 한다. */
const SLOT_HOT = {
  dim: {".sc": [182, 148, 118, 26], ".mk": [709, 905, 112, 38]},
  dimResult: {".un": [16, 97, 112, 32], ".cl": [291, 97, 85, 32]},
  similarResult: {".cl": [292, 132, 85, 32]},
  imageConfirm: {".k0": [238, 178, 73, 21]},
  imageDone: {".k0": [195, 126, 73, 21]},
  partsResult: {".un": [17, 98, 112, 32], ".cl": [292, 98, 85, 32]}
};
class Stage {
  constructor(el) {
    this.el = el;
    this.screen = h('<div class="screen"><div class="cam"></div></div>');
    el.appendChild(this.screen);
    this.camEl = this.screen.firstElementChild;
    this.token = 0; this.paused = false; this.fast = false;
    this.cs = { x: 960, y: 540, z: 1 };
    new ResizeObserver(() => this.fit()).observe(el);
    this.fit();
  }
  fit() {
    const w = this.el.clientWidth || 1;
    this.k = w / 1920;
    this.boost = w < 560 ? 1.7 : w < 760 ? 1.3 : 1;
    this.screen.style.transform = `scale(${this.k})`;
    this.applyCam();
  }
  applyCam() {
    const { x, y, z } = this.cs;
    const Z = z === 1 ? 1 : Math.min(z * this.boost, 3.2);
    let tx = 960 - x * Z, ty = 540 - y * Z;
    tx = Math.min(0, Math.max(1920 - 1920 * Z, tx));
    ty = Math.min(0, Math.max(1080 - 1080 * Z, ty));
    this.camEl.style.transform = `translate(${tx}px,${ty}px) scale(${Z})`;
  }
  cam(x = 960, y = 540, z = 1) { this.cs = { x, y, z }; this.applyCam(); return this.wait(z === 1 ? 500 : 700); }
  reset() {
    this.camEl.innerHTML = "";
    this.cs = { x: 960, y: 540, z: 1 };
    const keep = this.fast; this.screen.classList.add("fast"); this.applyCam();
    this.mouse = h(`<div class="mouse">${CURSOR}</div>`);
    this.camEl.appendChild(this.mouse);
    this.mx = 1560; this.my = 860; this.mouse.style.transform = `translate(${this.mx}px,${this.my}px)`;
    void this.screen.offsetWidth; if (!keep) this.screen.classList.remove("fast");
  }
  add(el, parent) { (parent || this.camEl).insertBefore(el, parent ? null : this.mouse); return el; }
  check(tok) { if (tok !== this.token) throw new Cancel(); }
  wait(ms) {
    const tok = this.token;
    if (this.fast || ms <= 0) { this.check(tok); return Promise.resolve(); }
    return new Promise((res, rej) => {
      let left = ms, last = performance.now();
      const tick = (now) => {
        if (tok !== this.token) return rej(new Cancel());
        if (!this.paused) left -= now - last;
        last = now;
        if (left <= 0) res(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  pos(el) {
    let x = 0, y = 0, e = el;
    while (e && e !== this.camEl) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return [x + el.offsetWidth / 2, y + el.offsetHeight / 2];
  }
  async move(x, y, ms) {
    const d = Math.hypot(x - this.mx, y - this.my);
    const t = ms || Math.max(380, Math.min(900, 300 + d * 0.55));
    this.mouse.style.transitionDuration = `${t}ms`;
    this.mouse.style.transform = `translate(${x}px,${y}px)`;
    this.mx = x; this.my = y;
    await this.wait(t + 60);
  }
  async click(el) {
    this.mouse.classList.add("dn");
    if (el && el.classList) el.classList.add("press");
    if (!this.fast) { const r = h('<i class="rip"></i>'); r.style.left = this.mx + "px"; r.style.top = this.my + "px"; this.add(r); setTimeout(() => r.remove(), 700); }
    await this.wait(150);
    this.mouse.classList.remove("dn");
    if (el && el.classList) el.classList.remove("press");
    await this.wait(170);
  }
  async go(el, dx = 0, dy = 0) { const [x, y] = this.pos(el); await this.move(x + dx, y + dy); }
  async tap(el, dx = 0, dy = 0) { await this.go(el, dx, dy); await this.click(el); }
  async type(input, text, onChange) {
    input.classList.add("foc");
    const span = input.querySelector(".v") || input;
    for (const ch of text) {
      span.textContent += ch;
      if (onChange) onChange(span.textContent);
      await this.wait(130);
    }
  }
  async open(dlg, key) {
    if (key && SLOTS[key]) { const im = h(`<img class="slotimg" alt="" src="${esc(SLOTS[key])}">`); dlg.appendChild(im); if (SLOT_SIZE[key]) { dlg.style.width = SLOT_SIZE[key][0] + "px"; dlg.style.height = SLOT_SIZE[key][1] + "px"; }
      dlg.classList.add("shot");
      for (const [sel, [x, y, w, hgt]] of Object.entries(SLOT_HOT[key] || {})) {
        const e = dlg.querySelector(sel); e.classList.add("slothit");
        e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${hgt}px`;
        dlg.appendChild(e);
      }
    }
    this.add(dlg); void dlg.offsetWidth; dlg.classList.add("open"); await this.wait(420);
  }
  async hide(dlg) { dlg.classList.remove("open"); await this.wait(260); dlg.style.display = "none"; }
  async close(dlg) { dlg.classList.remove("open"); await this.wait(260); dlg.remove(); }
}

/* ---------- PowerPoint 창 틀 ----------
   리본: 근거가 있는 단추(리본.bas Ribbon_Menu·Ribbon_Alias·Ribbon_Repeat)만 글자를 쓰고,
   나머지(build_addin.ps1 이 MenuData 로 만드는 단추, 실제 구성 미확인)는 글자 없는 회색 자리로 둔다. */
const ICON = {
  play: '<path d="M9 6 L24 15 L9 24 Z" fill="#2f8a5f"/>',
  alias: '<rect x="4" y="8" width="22" height="14" rx="2" fill="none" stroke="#555" stroke-width="1.6"/><path d="M8 15 H14" stroke="#2b6fb6" stroke-width="2"/><path d="M17 12 V18" stroke="#1b1b1d" stroke-width="1.4"/>',
  again: '<path d="M22 9 A9 9 0 1 0 24 17" fill="none" stroke="#2b6fb6" stroke-width="2.6" stroke-linecap="round"/><path d="M18 5 L23 9 L18 12" fill="none" stroke="#2b6fb6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
};
function chrome(S, o) {
  const root = S.add(h('<div class="ppt"></div>'));
  const tb = h(`<div class="tb"><span class="ttl">${esc(o.file)} - PowerPoint</span><div class="wc"><i>—</i><i>☐</i><i>✕</i></div></div>`);
  root.appendChild(tb);
  root.appendChild(h('<div class="tabsr"><span class="file">파일</span><span>홈</span><span class="on">BHW 매크로</span><span>삽입</span><span>그리기</span><span>디자인</span><span>전환</span><span>애니메이션</span><span>슬라이드 쇼</span><span>검토</span><span>보기</span><span>도움말</span></div>'));
  const rib = h('<div class="rib"></div>'); root.appendChild(rib);
  const btn = {};
  const gr = h('<div class="rgrp"><div class="bs"></div><div class="gl">&nbsp;</div></div>');
  for (const [k, lab, ic] of [["menu", "매크로<br>메뉴", "play"], ["alias", "단축키로<br>실행", "alias"], ["again", "마지막<br>반복", "again"]]) {
    const b = h(`<div class="rb"><svg viewBox="0 0 30 30">${ICON[ic]}</svg><span>${lab}</span></div>`); btn[k] = b; gr.firstElementChild.appendChild(b);
  }
  rib.appendChild(gr);
  const rest = h('<div class="rgrp" style="flex:1;border-right:0"><div class="bs" style="gap:10px;padding:6px 6px 0"></div><div class="gl">&nbsp;</div></div>');
  for (let i = 0; i < 11; i++) rest.firstElementChild.appendChild(h('<div style="width:48px;display:flex;flex-direction:column;align-items:center;gap:8px"><i style="display:block;width:26px;height:26px;border-radius:5px;background:#e8e6e2"></i><i style="display:block;width:38px;height:7px;border-radius:4px;background:#efeeeb"></i></div>'));
  rib.appendChild(rest);
  root.appendChild(h('<div class="canvasbg"></div>'));
  const thumbs = h('<div class="thumbs"></div>'); root.appendChild(thumbs);
  const slide = h('<div class="slide"></div>'); root.appendChild(slide);
  const sb = h(`<div class="sb"><span class="sbn">슬라이드 ${o.cur || 1}/${(o.thumbs || []).length || 1}</span><span>한국어</span></div>`); root.appendChild(sb);
  const ths = [];
  (o.thumbs || [""]).forEach((inner, i) => { const t = h(`<div class="th${i + 1 === (o.cur || 1) ? " cur" : ""}"><span class="n">${i + 1}</span>${inner}<i class="fl"></i></div>`); thumbs.appendChild(t); ths.push(t); });
  return { root, btn, slide, thumbs, ths, tb, sb };
}
const mini = (bars) => `<svg viewBox="0 0 186 104" width="100%" height="100%">${bars}</svg>`;

/* ---------- 매크로 메뉴 (frmMacroMenu: 안내 줄 :37, [사용법] :59, 분류 칸 :113-117 — 최근 사용은 기록이 있을 때만) ---------- */
function menuDlg() {
  const d = h(`<div class="dlg" style="left:576px;top:254px;width:768px;height:540px">
    <div class="tt">매크로 메뉴</div>
    <div class="band sm">분류를 고르거나 검색한 뒤 [실행] (더블클릭도 가능) - 최근에 쓴 매크로는 '최근 사용'에 모입니다</div>
    <div class="bd">
      <div class="row" style="gap:14px"><span class="lb" style="width:40px;font-weight:700">검색</span><div class="in sr" style="width:333px"><span class="v"></span><span class="caret"></span></div></div>
      <div style="display:flex;gap:10px;margin-top:10px">
        <div class="lst cats" style="width:172px;height:286px;padding-top:2px"></div>
        <div class="lst mitems" style="flex:1;height:286px;padding-top:2px"></div>
      </div>
      <div class="hint desc" style="margin-top:10px;height:36px;line-height:1.5"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px"><span class="b" style="width:112px">사용법</span><span class="b pri run" style="width:112px">실행</span><span class="b" style="width:101px">닫기</span></div>
    </div></div>`);
  const cats = d.querySelector(".cats"), items = d.querySelector(".mitems"), desc = d.querySelector(".desc");
  CATS.forEach(([g, n], i) => cats.appendChild(h(`<div class="li${i === 0 ? " on" : ""}">${esc(g)}&nbsp;&nbsp;<span class="num">(${n})</span></div>`)));
  const fill = (q) => {
    items.innerHTML = "";
    const list = q ? MAC.filter((m) => m.t.replace(/\s/g, "").includes(q.replace(/\s/g, ""))) : MAC;
    list.slice(0, 11).forEach((m) => { const e = h(`<div class="li">${esc(m.t)}</div>`); e.dataset.t = m.t; e.dataset.p = m.p; items.appendChild(e); });
  };
  fill("");
  return {
    el: d, search: d.querySelector(".sr"), run: d.querySelector(".run"), fill,
    item: (t) => [...items.children].find((e) => e.dataset.t === t),
    pick: (e) => { [...items.children].forEach((x) => x.classList.remove("on")); e.classList.add("on"); desc.textContent = e.dataset.p; }
  };
}
async function viaMenu(S, ui, q, title) {
  await S.tap(ui.btn.menu);
  ui.btn.menu.classList.add("hot");
  const m = menuDlg();
  await S.open(m.el, "menu");
  ui.btn.menu.classList.remove("hot");
  await S.cam(960, 520, 1.6);
  await S.tap(m.search, -120);
  await S.type(m.search, q, (v) => m.fill(v));
  m.search.classList.remove("foc");
  await S.wait(300);
  const it = m.item(title);
  await S.tap(it, -150);
  m.pick(it);
  await S.wait(500);
  await S.tap(m.run);
  await S.close(m.el);
  await S.cam();
}

/* ---------- 별칭 입력 (별칭.bas 별칭_실행: ShowDialog "별칭 입력" / "짧은 글자를 치고 Enter", 정확히 맞으면 바로 실행) ---------- */
function aliasDlg() {
  return h(`<div class="dlg alias" style="left:690px;top:330px;width:540px">
    <div class="tt">단축키로 실행</div>
    <div class="band">짧은 글자를 치고 Enter</div>
    <div class="bd">
      <div class="note2">단축키(예: dm)나 기능 이름의 일부(예: 치수)를 치고 Enter 를 누르세요. 단축키가 정확히 맞으면 바로 실행하고, 아니면 맞는 기능 목록에서 방향키로 골라 Enter 를 누릅니다.</div>
      <div class="row" style="margin-top:12px;gap:12px"><span class="lb" style="width:96px;font-weight:700">단축키 / 검색어</span><div class="in q" style="flex:1"><span class="v"></span><span class="caret"></span></div></div>
      <div class="hint" style="margin-top:6px">영문 단축키는 대소문자를 가리지 않습니다.</div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><span class="b pri go" style="width:112px">실행</span><span class="b" style="width:107px">취소</span></div>
    </div></div>`);
}
async function viaAlias(S, ui, key) {
  await S.tap(ui.btn.alias);
  ui.btn.alias.classList.add("hot");
  const a = aliasDlg();
  await S.open(a, "alias");
  ui.btn.alias.classList.remove("hot");
  await S.cam(960, 440, 1.7);
  const q = a.querySelector(".q");
  await S.type(q, key);
  await S.wait(350);
  const kbd = h('<div class="pop open" style="left:430px;top:132px;padding:4px 9px;font-weight:700;font-size:12px;background:#1b1b1d;color:#fff;border:0">Enter</div>');
  a.appendChild(kbd); await S.wait(450);
  await S.close(a);
  await S.cam();
}

/* ---------- 공통 작은 부품 ---------- */
const cb = (label, on, extra = "") => `<span class="cb${on ? " on" : ""}" ${extra}><i></i><span>${label}</span></span>`;
const rd = (label, on) => `<span class="rd${on ? " on" : ""}"><i></i><span>${label}</span></span>`;
function selbox(parent, x, y, w, hgt, ends) {
  const handles = ends ? '<b style="left:0;top:50%"></b><b style="left:100%;top:50%"></b>' :
    '<b style="left:0;top:0"></b><b style="left:50%;top:0"></b><b style="left:100%;top:0"></b><b style="left:0;top:50%"></b><b style="left:100%;top:50%"></b><b style="left:0;top:100%"></b><b style="left:50%;top:100%"></b><b style="left:100%;top:100%"></b>';
  const s = h(`<div class="selbox" style="left:${x}px;top:${y}px;width:${w}px;height:${hgt}px${ends ? ";border-color:transparent" : ""}">${handles}</div>`);
  parent.appendChild(s); return s;
}
const MB_IC = {
  warn: '<svg class="mb-ic" viewBox="0 0 32 32"><path d="M16 3 L30 28 H2 Z" fill="#f2c94c" stroke="#b58a12" stroke-width="1.2" stroke-linejoin="round"/><path d="M16 11 V19" stroke="#1b1b1d" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="23.5" r="1.7" fill="#1b1b1d"/></svg>',
  info: '<svg class="mb-ic" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#2b6fb6"/><path d="M16 14 V23" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><circle cx="16" cy="9.5" r="1.8" fill="#fff"/></svg>'
};
/* Windows 확인 창(MsgBox) 모양: 흰 바탕, 아이콘, 회색 단추 줄. def = 기본 단추 번호(포커스 테두리) */
function msgBox(left, top, w, title, body, btns, icon, def = 0) {
  return h(`<div class="dlg" style="left:${left}px;top:${top}px;width:${w}px;background:#fff">
    <div class="tt">${esc(title)}</div>
    <div style="display:flex;gap:14px;padding:18px 20px 16px;font-size:13px;line-height:1.6">${icon ? MB_IC[icon] : ""}<div style="white-space:pre-line">${esc(body)}</div></div>
    <div style="background:#f3f2f1;padding:12px 16px;display:flex;justify-content:flex-end;gap:8px">${btns.map((b, i) => `<span class="b${i === def ? " def" : ""} k${i}" style="min-width:96px">${b}</span>`).join("")}</div></div>`);
}
/* 결과 창(되돌리기.bas ShowResult → frmResult: 폭 300pt, 화면 오른쪽 아래, [되돌리기]·[닫기]) */
function resultWin(title, msg, undo) {
  return h(`<div class="dlg res" style="left:1480px;bottom:50px;width:400px">
    <div class="tt">${esc(title)}</div>
    <div class="msg">${esc(msg)}</div>
    <div class="bt">${undo ? '<span class="b un" style="width:112px">되돌리기</span>' : ""}<span class="b cl" style="width:85px;margin-left:auto">닫기</span></div></div>`);
}
async function showResult(S, title, msg, undo, key) {
  const r = resultWin(title, msg, undo);
  await S.open(r, key); await S.cam(1640, 940, 1.7); await S.wait(1500);
  if (undo) { await S.go(r.querySelector(".un")); await S.wait(700); }
  await S.tap(r.querySelector(".cl")); await S.close(r); await S.cam();
}

/* =====================================================================
   장면 1 — 직선에 치수선 붙이기 (메뉴 검색으로 여는 장면)
   근거: macros.json 치수선_직선에붙이기 기본값, 치수선.bas:1394 ShowResult + 공통유틸 ResultLine 형식
   가정: 슬라이드 가로 1400px = 420mm(A3 가로). 직선 680px = 204mm, 축척 1:50 → 10,200 */
/* 시연 배경은 설명서 예시 장의 실제 PowerPoint 그림 (assets/deck) */
const SIM_PINS = [[174, 170, 45, 29]], SIM_DLG = [320, 666], SIM_RUN = [133, 616, 88, 33], SIM_CAM = [1560, 540];
const DECK = (n) => `<img src="assets/deck/${n}.jpg" alt="" style="position:absolute;left:142px;top:0;width:1115px;height:788px">`;
const DECK_TH = (n) => `<img src="assets/deck/${n}.jpg" alt="" style="width:100%;height:100%;object-fit:contain">`;
const S1 = {
  key: "dim", title: "직선에 치수선 붙이기",
  sit: "대지 경계선 길이에 치수를 넣을 때",
  what: "슬라이드에 그린 직선의 길이를 재서, 축척을 곱한 값으로 나란한 치수선을 만듭니다.",
  setup(S) {
    const ui = chrome(S, { file: "설계설명서", cur: 2, thumbs: [DECK_TH("th_a"), DECK_TH("dim_a"), DECK_TH("sim"), DECK_TH("th_b")] });
    ui.slide.innerHTML = DECK("dim_a") + `<div class="dim" style="opacity:0;transition:opacity .9s">${DECK("dim_b")}</div>`;
    this.u = ui; this.sel = selbox(ui.slide, 424, 448, 175, 16, true);
  },
  dimDlg() {
    const r = (t, on) => `<div style="padding:5px 0 5px 22px">${rd(t, on)}</div>`;
    return h(`<div class="dlg" style="left:938px;top:58px;width:958px;height:964px">
      <div class="tt">직선에 치수선 붙이기</div>
      <div class="band">직선의 길이를 재서 치수선을 만듭니다</div>
      <div class="bd" style="padding:12px 16px">
        <div class="info">고른 직선과 나란한 치수선을 만들어 줍니다. 길이는 직선의 실제 길이에 축척을 곱해 표시합니다. (직선이 여러 개면 하나씩 만듭니다)</div>
        <div class="row" style="margin-top:12px"><span class="lb" style="width:158px">축척 1 :</span><div class="in sc" style="width:118px"><span class="v">1</span></div><span class="hint">(1 이면 그려진 길이 그대로)</span></div>
        <div style="margin-top:6px">길이 단위</div>${r("mm")}${r("cm")}${r("m", 1)}${r("단위 글자 없이 숫자만 (템플릿 형식 12,000)")}
        <div class="row"><span class="lb" style="width:158px">소수점 자릿수</span><div class="in" style="width:118px">0</div><span class="hint">자리</span></div>
        <div class="sect">위치 · 모양</div>
        <div class="row"><span class="lb" style="width:158px">직선에서 떨어진 거리</span><div class="in" style="width:118px">8</div><span class="hint">mm</span></div>
        <div style="margin-top:6px">치수선을 놓을 쪽</div>${r("직선의 위쪽 (세로선은 왼쪽)")}${r("직선의 아래쪽 (세로선은 오른쪽)", 1)}
        <div style="margin-top:6px">끝 표시</div>${r("건축 사선 (/)")}${r("화살표 (템플릿 모양)", 1)}${r("없음")}${r("채운 화살촉")}${r("열린 화살촉")}${r("점 (dot)")}
        <div class="row" style="margin-top:6px"><span class="lb" style="width:158px">글자 크기</span><div class="in" style="width:118px">9</div><span class="hint">pt (9 이상)</span></div>
        <div class="row"><span class="lb" style="width:158px">선 굵기</span><div class="in combo" style="width:292px">0.5 pt (기본)</div></div>
        <div class="row"><span class="lb" style="width:158px">치수보조선이 넘는 길이</span><div class="in" style="width:118px">2</div><span class="hint">mm (0 이면 없음)</span></div>
        <div class="row"><span class="lb" style="width:158px">색 (비우면 테마 텍스트1색)</span><div class="in" style="width:292px"></div></div>
        <div style="margin-top:8px">${cb("원래 직선은 지우기 (되돌릴 수 없음)", 0)}</div>
      </div>
      <div style="position:absolute;left:0;right:0;bottom:0;border-top:1px solid #ebe8e1;padding:14px 16px;display:flex;justify-content:flex-end;gap:10px"><span class="b pri mk" style="width:118px">만들기</span><span class="b" style="width:104px">취소</span></div>
    </div>`);
  },
  steps: [
    ["치수를 넣을 대지 경계선을 고릅니다.", async function (S) {
      await S.cam(960, 540, 1); await S.tap(this.sel); this.sel.classList.add("on");
    }],
    ["[매크로 메뉴]에서 ‘치수’를 검색해 [직선에 치수선 붙이기]를 실행합니다.", async function (S) {
      await viaMenu(S, this.u, "치수", "직선에 치수선 붙이기");
    }],
    ["축척 칸에 1962 를 적고 단위는 m, 놓을 쪽은 아래쪽을 고릅니다.", async function (S) {
      const d = this.d = this.dimDlg(); await S.open(d, "dim");
      await S.cam(1545, 260, 1.7);
      const sc = d.querySelector(".sc"); await S.tap(sc, 30);
      sc.querySelector(".v").textContent = ""; await S.type(sc, "1962"); await S.wait(500); sc.classList.remove("foc");
    }],
    ["나머지는 기본값 그대로 두고 [만들기]를 누릅니다.", async function (S) {
      await S.cam(1545, 820, 1.5); await S.wait(500);
      await S.tap(this.d.querySelector(".mk")); await S.close(this.d); await S.cam();
    }],
    ["직선 길이에 축척을 곱한 값이 치수선으로 붙고, 결과 창에 [되돌리기]가 함께 뜹니다.", async function (S) {
      this.sel.classList.remove("on");
      this.u.slide.querySelector(".dim").style.opacity = 1;
      await S.move(1500, 860); await S.cam(931, 640, 1.5); await S.wait(1200);
      await showResult(S, "직선에 치수선 붙이기", "치수선을 붙였습니다: 치수선 1개.", true, "dimResult");
      await S.cam(931, 640, 1.5); await S.wait(900);
    }]
  ]
};

/* =====================================================================
   장면 2 — 글꼴 확인·교체 (별칭 ft)
   근거: frmFontSwap — 창 제목·안내(:53), 범위·체크한 글꼴을 모두(:55-63), [전체](:65), 열 제목(:66-68), NOTE_HELP(:21),
   마스터·레이아웃·노트 포함(:105), [내 서식…](:108), 결과는 창 안 안내 칸에 표시(UI_SetNote, 문구 형식 :580·:591).
   [이 글꼴로 바꾸기]는 확인 창 없이 바로 적용한다(설치 안 된 글꼴일 때만 경고 :533·:543). */
const FONTS0 = [["Arial", 0, 12], ["나눔고딕", 12, 0], ["맑은 고딕", 11, 0], ["Times New Roman", 0, 10], ["굴림", 6, 0], ["돋움", 6, 0]];
const S2 = {
  key: "font", title: "글꼴 확인·교체",
  sit: "글꼴이 6종 섞인 덱을 받았을 때",
  what: "덱에 쓰인 글꼴을 표로 보여 주고, 체크한 글꼴을 한 글꼴로 한 번에 바꿉니다.",
  setup(S) {
    const th = (i) => mini(`<rect class="tf" x="12" y="12" width="${70 + (i % 3) * 18}" height="9" fill="#1b1b1d"/><rect class="tf" x="12" y="34" width="150" height="5" fill="#8d8a84"/><rect class="tf" x="12" y="46" width="130" height="5" fill="#8d8a84"/><rect class="tf" x="12" y="58" width="140" height="5" fill="#8d8a84"/>`);
    const ui = chrome(S, { file: "설계 개요", cur: 1, thumbs: [0, 1, 2, 3, 4, 5].map(th) });
    ui.slide.innerHTML = `
      <div class="fa" style="position:absolute;left:80px;top:70px;font-size:46px;font-weight:700;font-family:Gulim,굴림,Batang,'Noto Serif KR',serif;transition:opacity .35s">설계 개요</div>
      <div class="fb" style="position:absolute;left:80px;top:170px;width:560px;font-size:23px;line-height:1.9;font-family:Dotum,돋움,Batang,'Noto Serif KR',serif;transition:opacity .35s">· 배치: 남향 판상형 6개 동<br>· 주차: 지하 2개 층<br>· 조경: 중앙 광장과 보행 축</div>
      <div class="fc" style="position:absolute;left:80px;top:430px;width:560px;font-size:19px;line-height:1.7;color:#3a3a3d;font-family:'Malgun Gothic','맑은 고딕',Gungsuh,serif;transition:opacity .35s">보행 축을 따라 공용 시설을 모으고, 차량 동선은 단지 외곽으로 돌립니다.</div>
      <div style="position:absolute;left:80px;top:690px;font-size:15px;color:#6b6b70;font-family:Arial,sans-serif">Site Plan 1:500</div>`;
    this.u = ui;
  },
  fontDlg() {
    /* 좌표는 소스 pt × 4/3 (창 안쪽 기준, 제목 줄 32px 아래) */
    const row = ([n, k, e], i) => `<div class="fr" data-n="${n}" style="display:grid;grid-template-columns:24px 228px 173px 200px;column-gap:8px;align-items:center;height:32px;transition:opacity .3s,height .4s cubic-bezier(.32,.72,0,1);overflow:hidden">
        ${cb("", 0, 'style="justify-self:start"')}<b style="font-weight:600">${esc(n)}</b><span class="hint cnt num">한글 ${k} · 영문 ${e}</span><div class="in combo" style="width:198px;height:26px"></div></div>`;
    return h(`<div class="dlg" style="left:1175px;top:150px;width:711px;height:689px">
      <div class="tt">글꼴 확인·교체</div>
      <div style="position:relative;height:696px">
        <div class="band sm" style="height:43px;display:flex;align-items:center;padding:0 21px">이 파일에 쓰인 글꼴을 한눈에 보고 한 번에 바꿉니다.</div>
        <div class="row" style="position:absolute;left:16px;top:54px;gap:8px"><span class="hint" style="width:36px;font-weight:700">범위</span><div class="in combo" style="width:144px;height:29px">전체 슬라이드</div><div class="in" style="width:173px;height:29px"></div><span class="b" style="height:32px;width:75px;padding:0">선택…</span><span class="hint gc num" style="margin-left:6px">글꼴 6종</span></div>
        <div class="row" style="position:absolute;left:16px;top:95px;gap:8px"><span class="hint" style="width:144px;font-weight:700">체크한 글꼴을 모두</span><div class="in combo all" style="width:301px;height:29px"><span class="v"></span></div><span class="b ap" style="height:32px;width:171px">이 글꼴로 바꾸기</span></div>
        <div style="position:absolute;left:16px;right:16px;top:136px;display:grid;grid-template-columns:62px 236px 173px 200px;align-items:center;height:24px" class="hint"><span class="ca">${cb("전체", 0)}</span><b>글꼴</b><b>쓰인 글자 (한글 · 영문)</b><b>새 글꼴 (비우면 그대로)</b></div>
        <div class="rows" style="position:absolute;left:18px;right:16px;top:165px;height:320px">${FONTS0.map(row).join("")}</div>
        <div class="st" style="position:absolute;left:16px;top:501px;font-weight:700">체크 0종 · 새 글꼴을 정한 줄 0종</div>
        <div class="info nt" style="position:absolute;left:16px;right:16px;top:531px;height:69px">줄마다 새 글꼴을 정해 [줄별 적용] 하거나, 왼쪽에 체크한 글꼴을 위의 글꼴 하나로 바꿉니다. 마스터·레이아웃·노트는 아래 '포함'을 켠 때만, 차트·SmartArt 의 글꼴은 바꾸지 않습니다.</div>
        <div style="position:absolute;left:16px;right:16px;top:616px;display:flex;align-items:center;gap:8px">${cb("마스터·레이아웃·노트 포함", 0, 'style="width:229px;font-size:12px"')}<span class="b" style="width:101px;height:37px">내 서식…</span><span class="b off un" style="width:101px;height:37px;margin-left:auto">되돌리기</span><span class="b pri" style="width:120px;height:37px">줄별 적용</span><span class="b" style="width:101px;height:37px">닫기</span></div>
      </div>
    </div>`);
  },
  steps: [
    ["리본의 [단축키로 실행]에 ft 를 치고 Enter — [글꼴 확인·교체]가 바로 열립니다.", async function (S) { await viaAlias(S, this.u, "ft"); }],
    ["파일에 쓰인 글꼴 6종이 표로 나옵니다. 한글·영문 글자 수가 함께 보입니다.", async function (S) {
      const d = this.d = this.fontDlg(); await S.open(d, "font"); await S.cam(1500, 470, 1.45); await S.wait(900);
    }],
    ["바꿀 글꼴을 체크합니다 — 맑은 고딕, 굴림, 돋움.", async function (S) {
      const st = this.d.querySelector(".st"); let n = 0;
      for (const f of ["맑은 고딕", "굴림", "돋움"]) {
        const c = this.d.querySelector(`.fr[data-n="${f}"] .cb`); await S.tap(c); c.classList.add("on"); n++;
        st.textContent = `체크 ${n}종 · 새 글꼴을 정한 줄 0종`;
      }
    }],
    ["‘체크한 글꼴을 모두’ 칸에서 새 글꼴(나눔고딕)을 고릅니다.", async function (S) {
      const all = this.d.querySelector(".all"); await S.cam(1500, 330, 1.6); await S.tap(all, 80);
      const pop = h('<div class="pop" style="left:168px;top:158px;width:301px"><div class="lst" style="border:0"><div class="li">맑은 고딕</div><div class="li nn">나눔고딕</div><div class="li">Pretendard</div><div class="li">Arial</div></div></div>');
      this.d.appendChild(pop); void pop.offsetWidth; pop.classList.add("open"); await S.wait(300);
      const nn = pop.querySelector(".nn"); await S.go(nn, -60); nn.classList.add("hv"); await S.click();
      pop.remove(); all.querySelector(".v").textContent = "나눔고딕";
    }],
    ["[이 글꼴로 바꾸기] — 확인 창 없이 바로 바뀌고, 창 아래 안내 칸에 결과가 나옵니다.", async function (S) {
      const d = this.d;
      await S.tap(d.querySelector(".ap"));
      for (const f of ["맑은 고딕", "굴림", "돋움"]) { const r = d.querySelector(`.fr[data-n="${f}"]`); r.style.opacity = 0; r.style.height = "0px"; }
      d.querySelector('.fr[data-n="나눔고딕"] .cnt').textContent = "한글 35 · 영문 0";
      d.querySelector(".gc").textContent = "글꼴 3종";
      d.querySelector(".st").textContent = "체크 0종 · 새 글꼴을 정한 줄 0종";
      d.querySelector(".all .v").textContent = "";
      d.querySelector(".nt").textContent = "완료 · 글꼴 3종, 글자 23자 바꿈. [되돌리기]로 복구할 수 있습니다(테마 글꼴 연결은 풀릴 수 있음).";
      d.querySelector(".un").classList.remove("off");
      await S.cam(1500, 700, 1.5); await S.wait(1600);
    }],
    ["6장 전체의 글꼴이 바뀝니다. 마음에 안 들면 같은 창의 [되돌리기].", async function (S) {
      await S.cam(); await S.wait(200);
      const sl = this.u.slide;
      for (const c of [".fa", ".fb", ".fc"]) sl.querySelector(c).style.opacity = 0;
      await S.wait(300);
      for (const c of [".fa", ".fb", ".fc"]) { const e = sl.querySelector(c); e.style.fontFamily = "NanumGothic,나눔고딕,var(--f)"; e.style.opacity = 1; }
      for (const t of this.u.ths) { t.classList.add("flash"); await S.wait(140); }
      await S.wait(500); this.u.ths.forEach((t) => t.classList.remove("flash"));
      await S.go(this.d.querySelector(".un")); await S.wait(1400);
    }]
  ]
};

/* =====================================================================
   장면 3 — 비슷한 객체 선택 (별칭 ss)
   근거: frmSelectSimilar:21 창 제목, macros.json SelectSimilar 기본 조건, Selectsimilar.bas:655·661 결과 문구 → Report → ShowResult(:182, 한 줄로 합침) */
const SIM_ITEMS = ["도형 종류", "채우기 (색/그라데이션/무늬/투명도)", "선 색", "선 두께", "선 모양 (대시/복선/투명도)", "화살표 머리/꼬리", "크기 (너비/높이)", "회전/좌우상하 뒤집기", "그림자", "네온/부드러운 가장자리/반사", "모양 조절값 (모서리 둥글기 등)", "텍스트 상자 (여백/맞춤/줄바꿈)", "글꼴 이름", "글꼴 크기", "글꼴 색", "굵게", "기울임", "밑줄", "취소선/위·아래 첨자", "자간", "문단 정렬", "문단/줄 간격", "들여쓰기/글머리 기호", "3D 서식 (3D 회전/입체/재질/조명)"];
/* 4열 격자: x 110·400·690·980, y 150·360·570 */
const SHAPES = [
  ["101동", 110, 150, "b"], ["102동", 400, 150, "b"], ["근린생활", 690, 150, "o"], ["103동", 980, 150, "b"],
  ["어린이집", 110, 360, "g"], ["104동", 400, 360, "b"], ["광장", 720, 350, "c"], ["관리동", 980, 360, "o"], ["105동", 980, 570, "b"]
];
const S3 = {
  key: "similar", title: "비슷한 객체 선택",
  sit: "모양·크기·글은 달라도 색이 같은 표시만 한 번에 고를 때",
  what: "완전히 같지 않아도, 고른 조건(채우기·선 색 등)만 같으면 현재 슬라이드에서 함께 선택합니다.",
  setup(S) {
    const ui = chrome(S, { file: "설계설명서", cur: 3, thumbs: [DECK_TH("th_a"), DECK_TH("dim_a"), DECK_TH("sim"), DECK_TH("th_b")] });
    ui.slide.innerHTML = DECK("sim") + `<div class="after" style="opacity:0;transition:opacity .6s">${DECK("sim_after")}</div>`;
    this.sh = SIM_PINS.map(([x, y, w, hh]) => selbox(ui.slide, x, y, w, hh));
    this.u = ui;
  },
  simDlg() {
    return h(`<div class="dlg" style="left:1400px;top:200px;width:${SIM_DLG[0]}px;height:${SIM_DLG[1]}px;padding:0">
      <img src="assets/slots/similar.png" alt="비슷한 객체 선택 설정 창" style="position:absolute;left:0;top:0;width:100%;height:100%">
      <span class="go" style="position:absolute;left:${SIM_RUN[0]}px;top:${SIM_RUN[1]}px;width:${SIM_RUN[2]}px;height:${SIM_RUN[3]}px"></span></div>`);
  },
  steps: [
    ["기준이 될 표시 하나를 고릅니다.", async function (S) { await S.tap(this.sh[0]); this.sh[0].classList.add("on"); }],
    ["[단축키로 실행]에 ss 를 치고 Enter — [비슷한 객체 선택]이 열립니다.", async function (S) { await viaAlias(S, this.u, "ss"); }],
    ["찾을 조건은 ‘채우기’와 ‘선 색’만 남깁니다.", async function (S) {
      const d = this.d = this.simDlg(); await S.open(d, "similar"); await S.cam(SIM_CAM[0], SIM_CAM[1], 1.5); await S.wait(1400);
    }],
    ["[실행]을 누르면 채우기와 선 색이 같은 표시가 모양·크기·글이 달라도 함께 선택됩니다.", async function (S) {
      await S.tap(this.d.querySelector(".go")); await S.close(this.d); await S.cam();
      this.sh[0].classList.remove("on"); this.u.slide.querySelector(".after").style.opacity = 1; await S.wait(700);
      await showResult(S, "비슷한 객체 선택", "기준 도형 1개 외에 59개를 추가로 선택했습니다. [참고] 선택은 현재 슬라이드에서만 됩니다. 여러 슬라이드에 서식을 입히려면 [서식 복사]한 뒤 [서식 붙여넣기]에서 '전체 슬라이드'를 고르거나 슬라이드 범위를 적으세요.", false, "similarResult");
      await S.move(1500, 880); await S.wait(1600);
    }]
  ]
};

/* =====================================================================
   장면 4 — 그림 일괄 넣기·교체 (별칭 im)
   근거: frmImageImport — 창 제목(:74), 칸 이름(:175-186), 상태 문구(:158·:289), [불러오기] 뒤 창을 먼저 숨김(:481 Me.Hide).
   ImageUpdateModule.bas — 그림 이름 또는 대체 텍스트가 파일 이름(확장자 포함)과 같으면 교체(:631),
   ‘그림 교체 확인’ 창(:169-172, 경고 아이콘, 기본 단추 [아니요]), 끝에 ‘BHW 매크로’ 결과 창(:274-284). */
const PHOTO = (v) => `<img src="assets/photos/${v ? "new" : "old"}.jpg" alt="" style="display:block;width:100%;height:100%;object-fit:cover">`;
const S4 = {
  key: "image", title: "그림 일괄 넣기·교체",
  sit: "현장 사진이 새로 와서 덱 곳곳의 같은 사진을 바꿀 때",
  what: "그림 파일을 슬라이드에 넣거나, 이름이 같은 그림을 덱 전체에서 새 그림으로 바꿉니다.",
  setup(S) {
    const ph = (v) => mini(`<rect x="10" y="8" width="60" height="6" fill="#1b1b1d"/><foreignObject x="10" y="22" width="100" height="62"><div xmlns="http://www.w3.org/1999/xhtml" class="mp" style="width:100px;height:62px">${PHOTO(v)}</div></foreignObject>`);
    const tx = mini('<rect x="10" y="8" width="60" height="6" fill="#1b1b1d"/><rect x="10" y="26" width="150" height="4" fill="#8d8a84"/><rect x="10" y="36" width="120" height="4" fill="#8d8a84"/>');
    const ui = chrome(S, { file: "현장 보고", cur: 2, thumbs: [tx, ph(0), tx, ph(0), ph(0), tx] });
    ui.slide.innerHTML = `
      <div style="position:absolute;left:70px;top:50px;font-size:30px;font-weight:700;letter-spacing:-.02em">현장 전경</div>
      <div class="photo" style="position:absolute;left:70px;top:130px;width:760px;height:470px;overflow:hidden"><div class="p0" style="position:absolute;inset:0">${PHOTO(0)}</div><div class="p1" style="position:absolute;inset:0;opacity:0;transition:opacity .8s">${PHOTO(1)}</div></div>
      <div class="nm" style="position:absolute;left:70px;top:612px;display:flex;gap:10px;align-items:center;font-size:16px;opacity:0;transition:opacity .3s"><span style="padding:4px 10px;background:#1b1b1d;color:#fff;border-radius:4px">그림 이름</span><b>site_view.jpg</b></div>
      <div style="position:absolute;left:880px;top:140px;width:440px;font-size:20px;line-height:1.8;color:#3a3a3d">외관 전경.<br>같은 사진이 4, 5쪽 보고에도 들어 있다.</div>`;
    this.u = ui;
  },
  imgDlg() {
    const c = (lab, txt, w = 286) => `<div style="margin-top:7px"><div style="font-weight:600;margin-bottom:3px">${lab}</div><div class="in combo" style="width:${w}px">${txt}</div></div>`;
    return h(`<div class="dlg" style="left:645px;top:260px;width:629px;height:548px">
      <div class="tt">이미지 가져오기</div>
      <div style="position:absolute;left:16px;top:44px;width:300px">
        <div style="display:flex;gap:10px"><div><div style="font-weight:600;margin-bottom:3px">슬라이드 크기</div><div class="in combo" style="width:142px">기본값 사용</div></div><div><div style="font-weight:600;margin-bottom:3px">슬라이드 방향</div><div class="in combo" style="width:134px">기본값 사용</div></div></div>
        ${c("이미지 크기 맞춤", "원본 비율 유지")}${c("파일 순서  (정렬 · 위·아래로 옮기기)", "파일명 오름차순 (A-Z)")}${c("불러오는 방식", "현재 슬라이드에 모두 불러오기")}${c("파일 이름 넣기  (새 슬라이드 방식일 때)", "선택 안함")}${c("넣을 프레젠테이션", "현재 슬라이드")}
        <div class="hint cnt" style="margin-top:12px;height:34px">선택된 파일이 없습니다. '파일 추가'를 클릭하여 시작하세요.</div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px"><span class="b add" style="padding:0;font-size:12px;white-space:nowrap">파일 추가</span><span class="b off" style="padding:0;font-size:12px;white-space:nowrap">선택 삭제</span><span class="b off" style="padding:0;font-size:12px;white-space:nowrap">모두지우기</span><span class="b off imp" style="padding:0;font-size:12px;white-space:nowrap">불러오기</span></div>
        <div style="display:flex;gap:6px;margin-top:8px"><span class="b" style="flex:1">프레젠테이션 스캔</span><span class="b" style="width:64px">취소</span></div>
      </div>
      <div class="lst fl" style="position:absolute;left:338px;top:44px;width:277px;height:488px"></div>
    </div>`);
  },
  steps: [
    ["덱의 사진에는 그림 이름(또는 대체 텍스트) site_view.jpg 가 붙어 있습니다.", async function (S) {
      const nm = this.u.slide.querySelector(".nm"); nm.style.opacity = 1; await S.cam(700, 640, 1.4); await S.wait(1400); await S.cam();
    }],
    ["[단축키로 실행]에 im 을 치고 Enter — [이미지 가져오기] 창이 열립니다.", async function (S) { await viaAlias(S, this.u, "im"); }],
    ["[파일 추가]로 새 사진 site_view.jpg 를 고릅니다. 파일 이름이 그림 이름과 같아야(확장자 포함) 교체 대상이 됩니다.", async function (S) {
      const d = this.d = this.imgDlg(); await S.open(d, "image"); await S.cam(960, 534, 1.5);
      await S.tap(d.querySelector(".add"));
      d.querySelector(".fl").appendChild(h(`<div class="li on" style="height:52px;gap:10px"><span style="width:62px;height:40px;display:block;overflow:hidden">${PHOTO(1)}</span>site_view.jpg</div>`));
      d.querySelector(".cnt").textContent = "1개의 파일이 선택되었습니다.";
      d.querySelector(".imp").classList.remove("off"); await S.wait(900);
    }],
    ["[불러오기]를 누르면 창이 닫히고, 몇 개를 바꿀지 먼저 묻습니다. 기본 단추는 [아니요]라 [예]를 직접 누릅니다.", async function (S) {
      await S.tap(this.d.querySelector(".imp")); await S.hide(this.d); await S.cam();
      const m = msgBox(640, 360, 640, "그림 교체 확인", "같은 이름의 그림 3개(파일 1개)를 새 그림으로 교체합니다.\n옛 그림은 삭제됩니다. 크기·위치·자르기와 테두리·그림자 등 서식은 이어받기를 시도하지만 애니메이션은 옮기지 못합니다.\n[되돌리기] 단추로는 복구할 수 없습니다. 바로 PowerPoint 의 Ctrl+Z 를 쓰세요.\n\n계속할까요? (아니오: 작업 전체를 취소)", ["예", "아니요"], "warn", 1);
      await S.open(m, "imageConfirm"); await S.cam(960, 480, 1.5); await S.wait(1800); await S.tap(m.querySelector(".k0")); await S.close(m); await S.cam();
    }],
    ["2·4·5쪽의 같은 사진 3장이 같은 자리·크기로 바뀌고, 결과 창이 뜹니다.", async function (S) {
      this.u.slide.querySelector(".p1").style.opacity = 1;
      for (const i of [1, 3, 4]) { const t = this.u.ths[i]; t.classList.add("flash"); t.querySelector(".mp").innerHTML = PHOTO(1); await S.wait(260); }
      await S.wait(300); this.u.ths.forEach((t) => t.classList.remove("flash"));
      const m = msgBox(760, 400, 400, "BHW 매크로", "작업 완료:\n- 3 개의 이미지가 업데이트되었습니다\n- 0 개의 새 이미지가 가져와졌습니다", ["확인"], "info", 0);
      await S.open(m, "imageDone"); await S.wait(1500); await S.tap(m.querySelector(".k0")); await S.close(m);
      await S.move(1500, 880); await S.wait(1200);
    }]
  ]
};

/* =====================================================================
   장면 5 — 템플릿으로 새 문서 + 내 부품함 (별칭 tpl, pb)
   근거: macros.json 템플릿_선택 steps, INTENT/tpl_ui_png/s5/s2_a3_default.png 창 구성,
   부품함.bas 부품함_열기 — ShowDialog "내 부품함"/"꺼내 쓸 부품의 분류를 고릅니다" [다음]·[취소](:639),
   "내 부품함 - <분류>"/"넣을 부품을 고릅니다" [넣기](:671), 결과 ShowResult(:704). 기본 분류 이름 CAT_DEFAULT "내 부품"(:24) */
const CHIPS = [["설계설명서 세로(A4)", 6], ["설계설명서 가로", 17], ["설명자료(출력겸용)", 11], ["발표자료", 11], ["기술제안", 16], ["턴키", 21]];
const LAYOUTS = ["표지 · 제목·부제·날짜", "목차 · 왼쪽 그림 + 오른쪽 목록 (흰 바탕)", "간지 · 왼쪽 큰 번호 (어두운 바탕)", "원안·제안 비교 (좌우)", "제목만 (어두운 바탕)", "큰 그림 + 아래 3패널", "큰 그림 + 아래 3패널 (어두운 바탕)", "큰 그림 + 3패널 원안·제안", "글 + 그림 · 왼쪽 글", "그림 위주 · 2×2", "표 · 수치 · 자유", "목차 · 왼쪽 그림 + 오른쪽 목록 (어두운 바탕)"];
const CATS5 = [["표지 · 목차", "2/3"], ["간지", "1/8"], ["글 + 그림", "1/6"], ["그림 위주", "2/7"], ["비교 · 제안", "2/7"], ["표 · 수치 · 자유", "1/5"], ["종류별", "1/12"], ["회사 소개", "0/8"]];
const LAY_IMG = ["cover.A", "toc.white", "toc.dark"].map((k) => `assets/picker/${k}.jpg`);  // 템플릿 팩 thumbs 그대로
const S5 = {
  key: "tpl", title: "템플릿으로 새 문서 · 내\u00a0부품함",
  sit: "새 발표 덱을 시작할 때",
  what: "레이아웃 묶음을 골라 새 문서를 만들고, 저장해 둔 내 부품을 꺼내 넣습니다.",
  setup(S) {
    const ui = chrome(S, { file: "프레젠테이션1", cur: 1, thumbs: [mini("")] });
    ui.slide.innerHTML = '<div style="position:absolute;left:200px;top:300px;width:1000px;height:120px;border:1.5px dashed #b9b4a8;display:grid;place-items:center;font-size:30px;color:#8d8a84">제목을 입력하십시오</div>';
    this.u = ui;
  },
  tplDlg() {
    const chip = ([n, k], i) => `<span class="b ch${i === 4 ? " sel" : ""}" data-i="${i}" style="position:absolute;left:${96 + i * 134}px;top:0;width:128px;height:44px;padding:0 4px;flex-direction:column;font-weight:400;font-size:11.5px;letter-spacing:-.02em;white-space:nowrap;line-height:1.35;${i === 4 ? "border:2px solid #1b1b1d;background:#f0ede6" : ""}"><span>${n}</span><span class="cs">${i === 4 ? "✓ " : ""}미리 선택 ${k}장</span></span>`;
    const card = (i, inn) => `<div class="card c${i}" style="position:absolute;left:${10 + (i % 2) * 222}px;top:${10 + Math.floor(i / 2) * 212}px;width:210px;height:200px;background:#fff;border:${inn ? "3px solid #1b1b1d" : "1px solid #979186"};transition:border .2s">
        <img src="${LAY_IMG[i]}" alt="" style="display:block;width:100%;aspect-ratio:200/112;object-fit:contain;background:#eee">
        <div style="padding:6px 8px;font-size:12px;line-height:1.4;height:46px">${esc(LAYOUTS[i === 2 ? 11 : i])}</div>
        <div class="st" style="padding:0 8px;font-size:12px;color:${inn ? "#1b1b1d" : "#6b6b70"}">${inn ? "✓ 들어감" : "+ 넣기"}</div></div>`;
    return h(`<div class="dlg" style="left:368px;top:150px;width:1184px;height:791px">
      <div class="tt">템플릿으로 새 문서</div>
      <div class="band">템플릿으로 새 문서</div>
      <div style="position:absolute;left:24px;top:92px;width:1160px;height:44px"><span style="position:absolute;left:0;top:13px">시작 묶음</span>${CHIPS.map(chip).join("")}
        <span class="hint" style="position:absolute;left:910px;top:-12px">전체 프리셋</span><div class="in combo pre" style="position:absolute;left:910px;top:6px;width:160px">기술제안</div></div>
      <div style="position:absolute;left:24px;top:150px;display:flex;gap:10px;align-items:center"><span style="width:68px">용지</span><span class="b" style="width:124px;border:2px solid #1b1b1d;background:#f0ede6">A3 가로</span><span class="b off" style="width:124px;padding:0;font-size:12px;white-space:nowrap">A3 세로 (준비 중)</span><span class="b" style="width:124px">A4 세로</span><span class="b off" style="width:124px;padding:0;font-size:12px;white-space:nowrap">A4 가로 (준비 중)</span></div>
      <div class="hint" style="position:absolute;left:24px;top:200px;color:#1b1b1d">① 시작 묶음·용지 고르기 → ② 종류를 고르고 카드를 눌러 넣거나 빼기 (카드에 올리면 미리보기) → ③ [새 문서로 적용]</div>
      <div style="position:absolute;left:24px;top:232px;width:228px"><div style="font-weight:700;margin-bottom:6px">종류</div>
        ${CATS5.map(([n, c], i) => `<div style="display:flex;justify-content:space-between;height:29px;align-items:center;padding:0 8px;${i === 0 ? "background:#f0ede6" : ""}"><span>${n}</span><span class="num">${c}</span></div>`).join("")}
        <div class="dk" style="font-weight:700;margin:12px 0 6px">내 덱 · 16장 · A3 가로</div>
        <div class="lst dl" style="height:168px;font-size:12px"></div></div>
      <div style="position:absolute;left:266px;top:232px;width:466px"><div style="font-weight:700;margin-bottom:6px">페이지 (눌러서 넣거나 뺍니다)</div>
        <div class="cards" style="position:relative;height:430px;border:1px solid #d9d5cc;background:#fff">${card(0, 1)}${card(1, 0)}${card(2, 0)}</div></div>
      <div style="position:absolute;left:748px;top:232px;width:428px"><div style="font-weight:700;margin-bottom:6px">미리보기</div><div class="hint">PowerPoint 화면 예시입니다. 회사 로고·글은 다를 수 있습니다</div>
        <div class="pv" style="margin-top:8px;height:300px;border:1px solid #d9d5cc;background:#fff;display:grid;place-items:center;color:#6b6b70">카드에 마우스를 올리면 미리보기가 보입니다.</div></div>
      <div style="position:absolute;left:24px;top:690px;display:flex;gap:8px;align-items:center"><span style="width:74px">프리셋 관리</span>${["저장", "새 프리셋", "이름 바꾸기", "삭제", "가져오기", "내보내기", "기본으로 복원"].map((b) => `<span class="b" style="padding:0 18px">${b}</span>`).join("")}</div>
      <div style="position:absolute;left:24px;right:24px;top:740px;display:flex;gap:10px;align-items:center"><div class="info nt" style="flex:1;height:40px;display:flex;align-items:center">기본 프리셋을 사용자 폴더에 복사했습니다.</div><span class="b" style="width:36px">?</span><span class="b pri ap" style="width:146px">새 문서로 적용</span><span class="b" style="width:84px">닫기</span></div>
    </div>`);
  },
  setDeck(d, n) {
    const l = d.querySelector(".dl"); l.innerHTML = "";
    LAYOUTS.slice(0, n).forEach((t, i) => l.appendChild(h(`<div class="li" style="height:20px"><span class="num">${String(i + 1).padStart(2, "0")}.</span>&nbsp;${esc(t)}</div>`)));
    d.querySelector(".dk").textContent = `내 덱 · ${n}장 · A3 가로`;
  },
  partsDlg() {
    const own = '<img src="assets/deck/part.png" alt="" style="max-width:92%;max-height:92%">';
    const pic = (n) => `<img src="assets/cards/${n}.jpg" alt="" style="width:100%;height:100%;object-fit:contain">`;
    const card = (name, inner, k) => `<div class="pc ${k || ""}" style="border:1px solid #d9d5cc;background:#fff"><div style="height:80px;display:grid;place-items:center;overflow:hidden">${inner}</div><div style="padding:5px 8px;font-size:12px;border-top:1px solid #ebe8e1">${name}</div></div>`;
    const cats = ["전체", "내 부품", "표지·라벨", "도면 기호"];
    return h(`<div class="dlg" style="left:600px;top:270px;width:720px;height:420px">
      <div class="tt">내 부품함</div>
      <div style="position:absolute;left:14px;top:46px;width:128px">${cats.map((c, i) => `<div style="height:28px;padding:0 8px;display:flex;align-items:center;${i === 1 ? "background:#f0ede6;font-weight:700" : ""}">${c}</div>`).join("")}</div>
      <div style="position:absolute;left:156px;right:14px;top:44px"><div class="in" style="color:#808085">찾기</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px">${card("부품_출입구 표시", own, "mine")}${card("부품_숫자 카드", pic("part_stat"))}${card("부품_안내 라벨", pic("part_label"))}</div></div>
      <div class="info nt" style="position:absolute;left:14px;right:14px;bottom:60px">넣을 부품 카드를 누릅니다. 두 번 누르면 바로 넣습니다.</div>
      <div style="position:absolute;right:14px;bottom:14px;display:flex;gap:8px"><span class="b pri nx" style="width:112px">넣기</span><span class="b" style="width:107px">취소</span></div>
    </div>`);
  },
  steps: [
    ["[단축키로 실행]에 tpl 을 치고 Enter — [템플릿으로 새 문서]가 열립니다.", async function (S) { await viaAlias(S, this.u, "tpl"); }],
    ["위쪽 [시작 묶음]에서 ‘발표자료’를 고릅니다. 그 묶음의 쪽이 내 덱에 미리 담깁니다.", async function (S) {
      const d = this.d = this.tplDlg(); this.setDeck(d, 16); await S.open(d, "template"); await S.cam(860, 300, 1.45); await S.wait(300);
      const ch = d.querySelector('.ch[data-i="3"]'); await S.tap(ch);
      d.querySelectorAll(".ch").forEach((c) => { c.style.border = ""; c.style.background = ""; c.querySelector(".cs").textContent = c.querySelector(".cs").textContent.replace("✓ ", ""); });
      ch.style.border = "2px solid #1b1b1d"; ch.style.background = "#f0ede6"; ch.querySelector(".cs").textContent = "✓ 미리 선택 11장";
      d.querySelector(".pre").textContent = "발표자료"; this.setDeck(d, 11); await S.wait(700);
    }],
    ["카드에 마우스를 올리면 오른쪽에 미리보기가 보이고, 누르면 그 쪽이 들어갑니다.", async function (S) {
      const d = this.d, c = d.querySelector(".c1"); await S.cam(980, 560, 1.3); await S.go(c, 0, -20);
      d.querySelector(".pv").innerHTML = `<img src="${LAY_IMG[1]}" alt="" style="display:block;width:400px">`;
      await S.wait(900); await S.click(c);
      c.style.border = "3px solid #1b1b1d"; const st = c.querySelector(".st"); st.textContent = "✓ 들어감"; st.style.color = "#1b1b1d";
      this.setDeck(d, 12); await S.wait(800);
    }],
    ["[새 문서로 적용] — 고른 레이아웃만 담은 새 문서가 열립니다.", async function (S) {
      await S.cam(1300, 880, 1.45); await S.tap(this.d.querySelector(".ap")); await S.close(this.d); await S.cam();
      const u = this.u; u.tb.querySelector(".ttl").textContent = "프레젠테이션2 - PowerPoint";
      u.thumbs.innerHTML = ""; u.ths = [];
      u.slide.innerHTML = '<div style="position:absolute;left:120px;top:300px;width:1160px;height:22px;background:#d9d5cc"></div><div style="position:absolute;left:120px;top:250px;font-size:40px;font-weight:700">제목</div><div style="position:absolute;left:120px;top:350px;font-size:20px;color:#6b6b70">부제 · 날짜</div>';
      for (let i = 0; i < 12; i++) {
        const t = h(`<div class="th${i === 0 ? " cur" : ""}" style="opacity:0;transition:opacity .3s"><span class="n">${i + 1}</span><img src="${LAY_IMG[i % 3]}" alt="" style="display:block;width:100%;height:100%;object-fit:contain"></div>`);
        u.thumbs.appendChild(t); u.ths.push(t); void t.offsetWidth; t.style.opacity = 1; await S.wait(90);
      }
      u.sb.querySelector(".sbn").textContent = "슬라이드 1/12"; await S.wait(700);
    }],
    ["[단축키로 실행]에 pb — [내 부품함]이 그림 카드로 열립니다. 부품을 눌러 고릅니다.", async function (S) {
      await viaAlias(S, this.u, "pb");
      const p = this.p = this.partsDlg();
      await S.open(p, "parts"); await S.cam(960, 470, 1.5);
      const mine = p.querySelector(".mine"); await S.tap(mine);
      mine.style.border = "3px solid #1b1b1d"; await S.wait(900);
    }],
    ["[넣기] — 저장했을 때의 위치·크기 그대로 들어가고, 결과 창에서 [되돌리기]할 수 있습니다.", async function (S) {
      const p = this.p;
      await S.tap(p.querySelector(".nx")); await S.close(p); await S.cam();
      const part = h(`<img src="assets/deck/part.png" alt="" style="position:absolute;left:560px;top:520px;width:280px;opacity:0;transform:translateY(8px);transition:opacity .5s,transform .6s cubic-bezier(.32,.72,0,1)">`);
      this.u.slide.appendChild(part); void part.offsetWidth; part.style.opacity = 1; part.style.transform = "none";
      await S.move(1500, 880); await S.cam(1120, 860, 1.4); await S.wait(1000);
      await showResult(S, "내 부품함", "부품을 넣었습니다: 부품 1개 (부품_출입구 표시). 저장했을 때의 위치·크기로 넣었습니다.", true, "partsResult");
      await S.cam(1120, 860, 1.4); await S.wait(900);
    }]
  ]
};
const SCENES = [S5, S3, S4, S1, S2];

/* ---------- 플레이어 ---------- */
function initPlayer() {
  const root = document.getElementById("player"); if (!root) return;
  const S = new Stage(root.querySelector(".stage"));
  const tabs = [...document.querySelectorAll("#demoTabs .tab")];
  const sc0 = document.querySelector(".scene");
  const sideT = sc0.querySelector("h2"), sideW = sc0.querySelector(".what"), sideS = sc0.querySelector(".sit"), list = sc0.querySelector(".steps");
  const cap = root.querySelector(".cap"), bar = root.querySelector(".bar i"), cnt = root.querySelector(".cnt");
  const pp = root.querySelector(".pp"), rs = root.querySelector(".rs");
  let cur = 0, userPaused = RM.matches, visible = true;
  const ICON_PAUSE = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="1" width="3.4" height="12" rx="1" fill="currentColor"/><rect x="8.6" y="1" width="3.4" height="12" rx="1" fill="currentColor"/></svg>';
  const ICON_PLAY = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5 L12.5 7 L3 12.5 Z" fill="currentColor"/></svg>';
  const syncPause = () => {
    S.paused = userPaused || !visible || document.hidden;
    S.screen.classList.toggle("paused", S.paused);
    pp.innerHTML = userPaused ? ICON_PLAY : ICON_PAUSE;
    pp.setAttribute("aria-label", userPaused ? "시연 재생" : "시연 일시정지");
  };
  S.screen.classList.toggle("rm", RM.matches);
  const side = (si) => {
    const sc = SCENES[si];
    sideT.textContent = sc.title; sideW.textContent = sc.what; sideS.textContent = sc.sit;
    list.innerHTML = "";
    sc.steps.forEach(([c], i) => {
      const li = h(`<li><button type="button">${esc(c)}</button></li>`);
      li.firstElementChild.addEventListener("click", () => { userPaused = false; syncPause(); play(si, i); });
      list.appendChild(li);
    });
    tabs.forEach((t, i) => { t.setAttribute("aria-selected", i === si ? "true" : "false"); t.tabIndex = i === si ? 0 : -1; });
    root.setAttribute("aria-labelledby", tabs[si].id);
  };
  const mark = (si, i) => {
    const n = SCENES[si].steps.length;
    [...list.children].forEach((li, j) => { li.classList.toggle("done", j < i); if (j === i) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    cap.textContent = i < n ? SCENES[si].steps[i][0] : `${SCENES[si].sit} — 끝. 다음 장면으로 넘어갑니다.`;
    cnt.textContent = `${Math.min(i + 1, n)} / ${n}`;
    bar.style.width = `${Math.min(100, ((i + (i < n ? 1 : 0)) / n) * 100)}%`;
  };
  async function play(si, from = 0) {
    S.token++; cur = si; const sc = SCENES[si]; side(si);
    S.fast = true; S.screen.classList.add("fast"); S.reset(); sc.setup(S);
    try {
      for (let i = 0; i < from; i++) await sc.steps[i][1].call(sc, S);
      S.fast = false; void S.screen.offsetWidth; S.screen.classList.remove("fast");
      if (from >= sc.steps.length) { mark(si, sc.steps.length); cap.textContent = `${sc.sit} — 끝 장면입니다. [시연 재생]을 누르면 움직임으로 봅니다.`; return; }
      for (let i = from; i < sc.steps.length; i++) { mark(si, i); await S.wait(i === from ? 250 : 450); await sc.steps[i][1].call(sc, S); }
      mark(si, sc.steps.length);
      await S.wait(2600);
      if (!window.__bhwHold) play((si + 1) % SCENES.length);
    } catch (e) { if (!(e instanceof Cancel)) console.error(e); }
  }
  /* 움직임 줄이기 설정이면 자동 재생하지 않고 장면 끝 상태를 정지 화면으로 보여 준다 */
  const start = (si) => (userPaused && RM.matches ? play(si, SCENES[si].steps.length) : play(si));
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { if (!RM.matches) { userPaused = false; syncPause(); } start(i); });
    t.addEventListener("keydown", (e) => {
      let n = null;
      if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
      else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = tabs.length - 1;
      if (n === null) return;
      e.preventDefault(); tabs[n].focus(); tabs[n].click();
    });
  });
  pp.addEventListener("click", () => { userPaused = !userPaused; syncPause(); if (!userPaused && RM.matches) play(cur); });
  rs.addEventListener("click", () => { userPaused = false; syncPause(); play(cur); });
  document.addEventListener("visibilitychange", syncPause);
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; syncPause(); }, { threshold: 0.15 }).observe(root);
  RM.addEventListener?.("change", () => S.screen.classList.toggle("rm", RM.matches));
  document.querySelectorAll("[data-demo]").forEach((a) => a.addEventListener("click", () => { const i = +a.dataset.demo; userPaused = false; syncPause(); play(i); }));
  syncPause();
  const q = /[?&]demo=(\d)(?:&step=(\d))?/.exec(location.search);
  if (q) play(+q[1], q[2] ? +q[2] : 0); else start(0);
  window.__bhwDemo = { play: (a, b) => play(a, b), stage: S };
}

/* ---------- 전체 기능: 검색·설명서 캡처 ---------- */
function initFind() {
  const inp = document.getElementById("q"), out = document.getElementById("qn"); if (!inp) return;
  const its = [...document.querySelectorAll(".it")], grps = [...document.querySelectorAll(".grp")];
  const nSet = its.filter((e) => e.closest(".grp").querySelector("h3").textContent === "설정").length;
  const run = () => {
    const v = inp.value.trim().replace(/\s/g, "").toLowerCase(); let n = 0;
    its.forEach((e) => { const ok = !v || e.dataset.s.includes(v); e.hidden = !ok; if (ok) n++; });
    grps.forEach((g) => { const any = g.querySelector(".it:not([hidden])"); g.hidden = !any; g.open = !!(v && any); });
    out.textContent = v ? `${n}개 찾음` : `작업 기능 ${its.length - nSet}개 + 설정·도움 ${nSet}개`;
  };
  inp.addEventListener("input", run); run();
  const SH = window.BHW_MANUAL_SHOTS || {};
  its.forEach((it) => {
    const src = SH[it.dataset.id]; if (!src) return;
    it.addEventListener("toggle", () => {
      const f = it.querySelector(".shot"); if (!it.open || f.firstChild) return;
      f.appendChild(h(`<img alt="${esc(it.querySelector(".t").textContent)} 창" loading="lazy" src="${esc(src)}">`)); f.hidden = false;
    });
  });
}
function initPromo() {
  const v = document.getElementById("promo"); if (!v) return;
  const b = v.parentElement.querySelector(".vp");
  if (RM.matches) { v.autoplay = false; v.pause(); v.controls = true; return; }
  const sync = () => { b.hidden = false; b.textContent = v.paused ? "영상 재생" : "영상 일시정지"; };
  v.addEventListener("playing", sync); v.addEventListener("pause", sync);
  if (!v.paused) sync();
  b.addEventListener("click", () => { if (v.paused) v.play(); else v.pause(); });
}
function initOpen() {
  const go = () => { const d = location.hash === "#warn" && document.getElementById("warn"); if (d) d.open = true; };
  addEventListener("hashchange", go); go();
  /* 기본 이동(#주소)은 초점을 BODY 로 보내므로 막고, 직접 펼쳐 스크롤한 뒤 summary 에 초점을 둔다 */
  document.querySelectorAll("[data-open]").forEach((a) => a.addEventListener("click", (ev) => {
    const d = document.getElementById(a.dataset.open); if (!d) return;
    ev.preventDefault(); d.open = true;
    if (location.hash !== "#" + d.id) history.pushState(null, "", "#" + d.id);
    d.scrollIntoView({ block: "start", behavior: RM.matches ? "auto" : "smooth" });
    d.querySelector("summary").focus({ preventScroll: true });
  }));
}
function initTop() {
  const t = document.querySelector(".top"); if (!t) return;
  const f = () => t.classList.toggle("scrolled", window.scrollY > 8); addEventListener("scroll", f, { passive: true }); f();
  const dl = document.getElementById("dl"), late = t.querySelector(".late");
  if (dl && late) new IntersectionObserver(([e]) => {
    const past = !e.isIntersecting && e.boundingClientRect.top < 0;
    document.body.classList.toggle("past", past);
    late.tabIndex = past ? 0 : -1; if (past) late.removeAttribute("aria-hidden"); else late.setAttribute("aria-hidden", "true");
  }).observe(dl);
}
document.addEventListener("DOMContentLoaded", () => { initTop(); initPromo(); initOpen(); initFind(); initPlayer(); });
})();
