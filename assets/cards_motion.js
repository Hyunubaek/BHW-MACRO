/* 기능 카드 모션. <div data-cm="color|font|comma|format|table|similar|image|dim|legend|insert|batch"> 자리에 그린다.
   외부 라이브러리·그림 파일 없음. 모든 장면은 시각 t(초)만으로 그린다(같은 t = 같은 화면). */
(function () {
  "use strict";
  var C = { amber: "#FBAE40", crim: "#B4094D", ink: "#1E1E1E", char: "#404040", g1: "#F2F2F2", g2: "#E2E2E2", g3: "#D0D0D2", mute: "#6E6E73", white: "#fff" };
  var NS = "http://www.w3.org/2000/svg";

  /* ---------- 움직임 ---------- */
  function clamp(v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function eo(x) { return 1 - Math.pow(1 - clamp(x), 3); }
  function eio(x) { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function spr(t, k, w) { return t <= 0 ? 0 : 1 - Math.exp(-(k || 9) * t) * Math.cos((w || 13) * t); }
  /* 눌렸다 튀는 정도 (0 → 1 → 0) */
  function bump(t, d) { d = d || .4; return t > 0 && t < d ? Math.sin(t / d * Math.PI) * (1 - t / d) : 0; }
  function tf(e, x, y, sx, sy, o, r) {
    e.style.transform = "translate(" + (x || 0) + "px," + (y || 0) + "px)" + (r ? " rotate(" + r + "deg)" : "") + " scale(" + (sx === undefined ? 1 : sx) + "," + (sy === undefined ? 1 : sy) + ")";
    if (o !== undefined) e.style.opacity = o;
  }
  function pop(e, t, d, o) {
    o = o || {};
    var u = t - d, p = spr(u), q = bump(u, .5) * .08, s = lerp(o.s0 === undefined ? .6 : o.s0, 1, p);
    tf(e, (1 - p) * (o.dx || 0), (1 - p) * (o.dy === undefined ? 24 : o.dy), s * (1 + q), s * (1 - q), clamp(u / .08));
  }

  /* ---------- 부품 ---------- */
  var UNITLESS = { opacity: 1, fontWeight: 1, zIndex: 1 };
  function css(e, o) { for (var k in o) e.style[k] = typeof o[k] === "number" && !UNITLESS[k] ? o[k] + "px" : o[k]; return e; }
  function mk(p, o, html) {
    var e = document.createElement("div");
    e.className = "cm-a";
    if (o) css(e, o);
    if (html !== undefined) e.innerHTML = html;
    p.appendChild(e);
    return e;
  }
  /* 글이 든 상자: 세로·가로 가운데 */
  function box(p, x, y, w, h, text, o) {
    var e = mk(p, { left: x, top: y, width: w, height: h }, text);
    e.className = "cm-a cm-pill";
    return o ? css(e, o) : e;
  }
  /* 알약: 안쪽 여백 = 눈에 보일 여백 + 둥근 모서리가 먹는 폭(0.2146 x 반지름) */
  function pill(p, x, y, h, text, o, pad) {
    var side = (pad === undefined ? h * .42 : pad) + .2146 * h / 2;
    var e = mk(p, { left: x, top: y, height: h, borderRadius: h / 2, padding: "0 " + side.toFixed(1) + "px", background: C.ink, color: C.white, fontSize: Math.round(h * .5), fontWeight: 800 }, text);
    e.className = "cm-a cm-pill";
    return o ? css(e, o) : e;
  }
  /* 체크 칩: 왼쪽 네모는 둥근 끝과 동심(위·아래 간격 = 왼쪽 간격) */
  function check(p, x, y, w, label) {
    var e = mk(p, { left: x, top: y, width: w, height: 30, borderRadius: 15, padding: "0 12px 0 7px", justifyContent: "flex-start", background: C.white, fontSize: 17, fontWeight: 700 }, '<i class="cm-box"></i><span>' + label + "</span>");
    e.className = "cm-a cm-pill";
    return e;
  }
  function setOn(e, on) {
    e.classList.toggle("cm-on", on);
    e.style.background = on ? C.amber : C.white;
    e.style.color = on ? C.ink : C.mute;
    e.style.boxShadow = on ? "none" : "inset 0 0 0 2px " + C.g3;
  }
  function svg(p, w, h) {
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("width", w); s.setAttribute("height", h); s.setAttribute("viewBox", "0 0 " + w + " " + h);
    s.setAttribute("class", "cm-svg");
    p.appendChild(s);
    return s;
  }
  function el(s, tag, at, text) {
    var e = document.createElementNS(NS, tag);
    for (var a in at) e.setAttribute(a, at[a]);
    if (text !== undefined) e.textContent = text;
    s.appendChild(e);
    return e;
  }
  function cursor(p) {
    return mk(p, { left: 0, top: 0, width: 26, height: 30, zIndex: 9 },
      '<svg width="26" height="30" viewBox="0 0 28 32"><path d="M3 2V25L9 19.5L13 29L17.2 27.2L13.3 18H21.5Z" fill="#1E1E1E" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>');
  }
  /* path: [도착 시각, x, y, 누름]. 커서 끝(3,2)이 (x,y)에 온다 */
  function drive(cur, t, path, out) {
    var x = path[0][1], y = path[0][2], press = 1, i;
    for (i = 1; i < path.length; i++) {
      var a = path[i - 1], b = path[i], m = eio((t - (b[0] - .45)) / .45);
      if (t >= b[0] - .45) { x = lerp(a[1], b[1], m); y = lerp(a[2], b[2], m); }
    }
    for (i = 0; i < path.length; i++) if (path[i][3] && t > path[i][0] && t < path[i][0] + .14) press = .8;
    tf(cur, x - 3, y - 2, press, press, clamp((t - path[0][0]) / .12) * (1 - clamp((t - out) / .2)));
  }

  /* ---------- 장면 ---------- */
  var S = {};

  S.color = { bg: C.g1, len: 6, end: 4.6, label: "쓰인 색 가운데 하나를 고르고 교체를 누르면 그 색을 쓴 막대 4개가 한꺼번에 테마색으로 바뀌는 움직임", build: function (L) {
    var card = mk(L, { left: 16, top: 16, width: 268, height: 238, borderRadius: 10, background: C.white });
    mk(card, { left: 16, top: 14, fontSize: 19, fontWeight: 800 }, "층별 용도 구성");
    var cols = ["#F4B183", "#ED7D31", "#F4B183", "#F8CBAD", "#F4B183", "#C00000", "#F4B183"], bars = [];
    cols.forEach(function (c, i) {
      bars.push(mk(card, { left: 16, top: 50 + i * 26, width: 236, height: 20, borderRadius: 4, transformOrigin: "0 50%" }));
    });
    var side = mk(L, { left: 298, top: 16, width: 166, height: 238, borderRadius: 12, background: C.ink, color: C.white });
    mk(side, { left: 15, top: 14, fontSize: 17, fontWeight: 700 }, "쓰인 색");
    var sw = ["#F4B183", "#ED7D31", "#F8CBAD", "#C00000"].map(function (c, i) { return mk(side, { left: 15 + i * 36, top: 44, width: 28, height: 28, borderRadius: 8, background: c }); });
    mk(side, { left: 15, top: 80, width: 28, textAlign: "center", fontSize: 18, fontWeight: 900, color: C.amber }, "↓");
    var to = box(side, 15, 108, 136, 36, "테마색", { borderRadius: 10, background: C.amber, color: C.ink, fontSize: 18, fontWeight: 800 });
    var go = box(side, 15, 152, 136, 36, "교체", { borderRadius: 18, background: C.white, color: C.ink, fontSize: 18, fontWeight: 800 });
    var res = box(side, 15, 196, 136, 30, "", { borderRadius: 15, background: C.crim, fontSize: 17, fontWeight: 800 });
    var cur = cursor(L);
    return function (t) {
      pop(card, t, 0, { s0: .92 }); pop(side, t, .08, { dx: 50, dy: 0, s0: .9 });
      var sel = t > 1;
      sw.forEach(function (e, i) { var s = i === 0 && sel ? 1 + bump(t - 1, .35) * .35 : 1; tf(e, 0, 0, s, s, i > 0 && sel ? .4 : 1); e.style.boxShadow = i === 0 && sel ? "0 0 0 2px " + C.ink + ",0 0 0 5px " + C.amber : "none"; });
      pop(to, t, 1.15, { dy: -14, s0: .7 });
      var q = bump(t - 1.9, .3) * .12; tf(go, 0, 0, 1 - q, 1 - q, 1); go.style.background = t > 1.9 ? C.amber : C.white;
      var n = 0;
      bars.forEach(function (b, i) {
        var hit = cols[i] === "#F4B183", d = 2.15 + n * .18;
        if (hit) n++;
        var on = hit && t >= d, q2 = hit ? bump(t - d, .45) : 0;
        b.style.background = on ? C.amber : cols[i];
        tf(b, 0, 0, 1 + q2 * .09, 1 + q2 * .45, !hit && t > 1 ? lerp(.45, 1, clamp((t - 3.2) / .4)) : 1);
      });
      var done = 0; for (var k = 0; k < 4; k++) if (t >= 2.15 + k * .18) done++;
      res.textContent = done + "곳 바꿈"; pop(res, t, 2.15, { dy: 10 });
      drive(cur, t, [[.5, 440, 262], [1, 327, 74, 1], [1.9, 380, 190, 1], [2.8, 450, 262]], 2.8);
    };
  } };

  S.font = { bg: C.g1, len: 6, end: 4.6, label: "서로 다른 네 가지 글꼴로 적힌 글이 바꾸기를 누르면 차례로 한 글꼴로 바뀌는 움직임", build: function (L) {
    var card = mk(L, { left: 16, top: 16, width: 268, height: 238, borderRadius: 10, background: C.white });
    var F = [["바탕", 'Batang,"바탕",serif'], ["궁서", 'Gungsuh,"궁서",serif'], ["돋움", 'Dotum,"돋움",monospace'], ["필기체", '"Comic Sans MS","HYPMokGak",cursive']];
    var text = ["열린 마당을 두는 배치", "남향 주동과 넓은 간격", "보행로와 이어지는 상가", "바꿔 쓰는 기둥 구조"];
    var rows = text.map(function (s, i) {
      var y = 14 + i * 44;
      var mark = mk(card, { left: 16, top: y + 8, width: 4, height: 24, borderRadius: 2, background: C.amber });
      return { mark: mark, t: mk(card, { left: 28, top: y, height: 40, lineHeight: "40px", fontSize: 19, transformOrigin: "0 50%" }, s) };
    });
    var res = pill(card, 16, 194, 32, "4개 → 1개", { background: C.crim, fontSize: 17 });
    var side = mk(L, { left: 298, top: 16, width: 166, height: 238, borderRadius: 12, background: C.ink, color: C.white });
    mk(side, { left: 15, top: 12, fontSize: 17, fontWeight: 700 }, "쓰인 글꼴");
    var chips = F.map(function (f, i) { return box(side, 15, 40 + i * 29, 136, 26, f[0], { borderRadius: 7, background: "#333", fontSize: 17, fontFamily: f[1] }); });
    var to = box(side, 15, 162, 136, 30, "맑은 고딕", { borderRadius: 7, background: C.amber, color: C.ink, fontSize: 17, fontWeight: 800 });
    var go = box(side, 15, 198, 136, 30, "바꾸기", { borderRadius: 15, background: C.white, color: C.ink, fontSize: 17, fontWeight: 800 });
    var cur = cursor(L);
    return function (t) {
      pop(card, t, 0, { s0: .92 }); pop(side, t, .08, { dx: 50, dy: 0, s0: .9 });
      chips.forEach(function (c, i) { pop(c, t, .35 + i * .1, { dx: 24, dy: 0, s0: .8 }); if (t > 2.1 + i * .2) c.style.opacity = .35; });
      pop(to, t, 1.2, { dy: -12, s0: .7 });
      var q = bump(t - 1.8, .3) * .12; tf(go, 0, 0, 1 - q, 1 - q, 1); go.style.background = t > 1.8 ? C.amber : C.white;
      rows.forEach(function (r, i) {
        var d = 2.1 + i * .2, on = t >= d, q2 = bump(t - d, .45);
        r.t.style.fontFamily = on ? '"Malgun Gothic","맑은 고딕",var(--f,sans-serif)' : F[i][1];
        r.t.style.fontWeight = on ? 700 : 400;
        tf(r.t, 0, 0, 1 + q2 * .08, 1 - q2 * .14, clamp((t - .2 - i * .08) / .15));
        tf(r.mark, 0, 0, 1, on ? spr(t - d, 10, 14) : 0, 1);
      });
      pop(res, t, 3, { dy: 14 });
      drive(cur, t, [[.7, 440, 262], [1.8, 385, 229, 1], [2.6, 455, 262]], 2.6);
    };
  } };

  S.comma = { bg: C.g1, len: 6, end: 4.6, label: "면적표의 4자리 이상 숫자에 콤마가 한 줄씩 떨어져 들어가고 연도 2027은 그대로인 움직임", build: function (L) {
    var tb = mk(L, { left: 24, top: 20, width: 432, height: 230, borderRadius: 10, background: C.white, overflow: "hidden" });
    mk(tb, { left: 0, top: 0, width: 432, height: 40, background: C.char });
    mk(tb, { left: 20, top: 0, height: 40, lineHeight: "40px", fontSize: 17, fontWeight: 700, color: C.white }, "구분");
    mk(tb, { right: 20, top: 0, height: 40, lineHeight: "40px", fontSize: 17, fontWeight: 700, color: C.white }, "값");
    var data = [["대지면적 (㎡)", "12,687.50"], ["건축면적 (㎡)", "3,680.20"], ["지상층 (㎡)", "32,735.75"], ["조경면적 (㎡)", "2,537.50"], ["준공 연도", "2027"]];
    var rows = data.map(function (r, i) {
      var y = 40 + i * 38;
      var bg = mk(tb, { left: 0, top: y, width: 432, height: 38, background: "#FFEBCB", transformOrigin: "0 50%" });
      if (i) mk(tb, { left: 20, top: y, width: 392, height: 1, background: C.g2 });
      mk(tb, { left: 20, top: y, height: 38, lineHeight: "38px", fontSize: 18, color: C.char }, r[0]);
      var num = mk(tb, { right: 20, top: y, height: 38, display: "flex", fontSize: 24, fontWeight: 800, lineHeight: "38px" });
      var commas = [];
      r[1].split("").forEach(function (ch) {
        var s = document.createElement("span");
        s.textContent = ch;
        s.style.cssText = "display:block;text-align:center;width:" + (ch === "," || ch === "." ? ".34em" : ".64em");
        if (ch === ",") { s.style.color = C.crim; commas.push(s); }
        num.appendChild(s);
      });
      return { bg: bg, commas: commas };
    });
    var res = pill(tb, 176, 5, 30, "콤마 4곳", { background: C.amber, color: C.ink, fontSize: 17 });
    var keep = pill(tb, 150, 196, 30, "연도는 그대로", { background: C.g2, color: C.char, fontSize: 17 });
    return function (t) {
      pop(tb, t, 0, { s0: .9 });
      rows.forEach(function (r, i) {
        var u = t - 1.1 - i * .3;
        var has = r.commas.length > 0;
        r.bg.style.transform = "scaleX(" + (has ? eo(u / .25) : 0) + ")";
        r.bg.style.opacity = u > 0 ? 1 - clamp((u - .55) / .5) : 0;
        r.commas.forEach(function (c) {
          var p = spr(u - .05, 10, 14);
          c.style.width = (.34 * clamp(u / .18)) + "em";
          tf(c, 0, (1 - p) * -30, lerp(2.2, 1, clamp(p)), lerp(2.2, 1, clamp(p)), clamp((u - .05) / .05));
        });
      });
      pop(res, t, 2.3, { dy: -14 }); pop(keep, t, 2.7, { dy: 10, s0: .8 });
    };
  } };

  S.format = { bg: C.g1, len: 6.4, end: 5, label: "기준 도형에서 채우기, 선 색, 글꼴 색만 골라 크기가 다른 도형 3개에 붙이고 크기와 글은 그대로인 움직임", build: function (L) {
    var tag = pill(L, 20, 10, 28, "기준", { fontSize: 17 });
    var src = box(L, 20, 44, 150, 48, "주 진입", { borderRadius: 24, background: C.crim, border: "4px solid " + C.amber, color: C.white, fontSize: 19, fontWeight: 700 });
    var names = [["채우기", 1], ["선 색", 1], ["글꼴 색", 1], ["크기", 0]];
    var chips = names.map(function (n, i) { return { e: check(L, 20, 112 + i * 36, 150, n[0]), on: n[1] }; });
    var spec = [[232, 24, 136, 40, "부 진입"], [242, 100, 218, 54, "보행 진입"], [232, 192, 122, 60, "비상 진입"]];
    var targets = spec.map(function (s) {
      var g = mk(L, { left: s[0], top: s[1], width: s[2], height: s[3] });
      var a = box(g, 0, 0, s[2], s[3], s[4], { borderRadius: s[3] / 2, background: C.white, border: "4px solid #B9B9BC", color: C.char, fontSize: 18, fontWeight: 700 });
      var b = box(g, 0, 0, s[2], s[3], s[4], { borderRadius: s[3] / 2, background: C.crim, border: "4px solid " + C.amber, color: C.white, fontSize: 18, fontWeight: 700 });
      return { g: g, a: a, b: b, cx: s[0] + s[2] / 2, cy: s[1] + s[3] / 2 };
    });
    var dots = targets.map(function () { return mk(L, { left: -9, top: -9, width: 18, height: 18, borderRadius: 9, background: C.crim, border: "3px solid " + C.amber, zIndex: 4 }); });
    var keep = pill(L, 364, 210, 30, "크기 그대로", { background: C.ink, fontSize: 17 }, 10);
    var cur = cursor(L);
    return function (t) {
      pop(tag, t, 0); pop(src, t, .05, { dy: -30 });
      chips.forEach(function (c, i) {
        var d = 1 + i * .3, on = !!c.on && t >= d;
        pop(c.e, t, .25 + i * .06, { dx: -30, dy: 0 });
        setOn(c.e, on);
        if (on) { var q = bump(t - d, .35) * .14; tf(c.e, 0, 0, 1 + q, 1 - q, 1); }
      });
      targets.forEach(function (g, i) {
        pop(g.g, t, .35 + i * .08, { dx: 40, dy: 0 });
        var d = 2.3 + i * .35, on = t >= d, q = bump(t - d, .5);
        g.a.style.opacity = on ? 0 : 1; g.b.style.opacity = on ? 1 : 0;
        if (on) tf(g.g, 0, 0, 1 + q * .16, 1 - q * .2, 1);
        var u = (t - (d - .35)) / .35, m = eio(u);
        tf(dots[i], lerp(95, g.cx, m), lerp(68, g.cy, m) - Math.sin(Math.PI * clamp(u)) * 36, 1, 1, u > 0 && u < 1 ? 1 : 0);
      });
      pop(keep, t, 3.5, { dy: 12 });
      drive(cur, t, [[.6, 196, 262], [1, 32, 127, 1], [1.3, 32, 163, 1], [1.6, 32, 199, 1], [2.3, 196, 76, 1]], 2.6);
    };
  } };

  S.table = { bg: C.g1, len: 6.4, end: 5, label: "기준 표의 채우기, 글꼴, 정렬, 테두리를 행 수가 다른 표에 위에서부터 입히는 움직임", build: function (L) {
    function table(p, x, y, widths, rh, data, fs) {
      var g = mk(p, { left: x, top: y, width: widths.reduce(function (a, b) { return a + b; }, 0), height: rh * data.length });
      var rows = data.map(function (r, i) {
        var row = mk(g, { left: 0, top: i * rh, width: parseFloat(g.style.width), height: rh }), cx = 0;
        var cells = r.map(function (s, k) {
          var c = mk(row, { left: cx, top: 0, width: widths[k], height: rh, lineHeight: rh + "px", padding: "0 6px", fontSize: fs, textAlign: k > 0 && k === r.length - 1 ? "right" : "left" }, s);
          cx += widths[k];
          return c;
        });
        return { e: row, cells: cells };
      });
      return { g: g, rows: rows };
    }
    function styleRef(r, i, n) {
      var head = i === 0, tot = i === n - 1;
      r.e.style.background = head ? "#ECECEC" : C.white;
      r.e.style.color = C.ink;
      r.e.style.boxShadow = head ? "inset 0 2px 0 " + C.ink + ",inset 0 -1px 0 #999" : tot ? "inset 0 1px 0 " + C.ink + ",inset 0 -2px 0 " + C.ink : "inset 0 -1px 0 " + C.g2;
      r.cells.forEach(function (c) { c.style.fontWeight = head || tot ? 800 : 500; c.style.borderRight = "0"; });
    }
    function styleDef(r, i) {
      var head = i === 0;
      r.e.style.background = head ? C.amber : i % 2 ? "#FCE4D0" : "#FDF1E8";
      r.e.style.color = head ? C.white : C.ink;
      r.e.style.boxShadow = "inset 0 -2px 0 " + C.white;
      r.cells.forEach(function (c) { c.style.fontWeight = head ? 800 : 400; c.style.borderRight = "2px solid #fff"; });
    }
    var t1 = pill(L, 16, 10, 28, "기준 표", { fontSize: 17 }), t2 = pill(L, 196, 10, 28, "대상 표", { background: C.crim, fontSize: 17 });
    var ref = table(L, 16, 48, [56, 108], 30, [["층", "면적"], ["B1", "4,460"], ["합계", "4,460"]], 17);
    ref.rows.forEach(function (r, i) { styleRef(r, i, 3); });
    var tgt = table(L, 196, 48, [62, 108, 98], 34, [["층", "용도", "면적"], ["1F", "상가", "1,240"], ["2F", "커뮤니티", "980"], ["3F", "주거", "1,105"], ["4F", "주거", "1,105"], ["합계", "", "4,430"]], 17);
    var items = ["채우기", "글꼴", "정렬", "테두리"].map(function (s, i) { return pill(L, 16 + (i % 2) * 86, 152 + Math.floor(i / 2) * 38, 30, s, { width: 78, padding: "0", background: C.white, color: C.ink, fontSize: 17 }); });
    var ring = mk(L, { left: 12, top: 44, width: 172, height: 98, borderRadius: 6, border: "3px solid " + C.amber });
    var cur = cursor(L);
    return function (t) {
      pop(t1, t, 0); pop(ref.g, t, .05, { s0: .85 }); pop(t2, t, .15); pop(tgt.g, t, .2, { dx: 60, dy: 0, s0: .9 });
      tf(ring, 0, 0, 1 + bump(t - 1.1, .35) * .1, 1 + bump(t - 1.1, .35) * .18, t > 1.1 ? 1 : 0);
      items.forEach(function (e, i) { pop(e, t, 1.3 + i * .14, { dy: 16 }); var on = t > 2.2 + i * .12; e.style.background = on ? C.amber : C.white; });
      tgt.rows.forEach(function (r, i) {
        var d = 2.2 + i * .16, q = bump(t - d, .45);
        if (t >= d) styleRef(r, i, 6); else styleDef(r, i);
        tf(r.e, q * 8, 0, 1, 1 - q * .12, 1);
      });
      drive(cur, t, [[.6, 180, 262], [1.1, 110, 92, 1], [2.1, 330, 130, 1], [2.9, 462, 262]], 2.9);
    };
  } };

  S.similar = { bg: C.white, len: 6.4, end: 5, label: "도형 하나를 고르면 모양과 크기가 달라도 채우기와 선 색이 같은 도형이 모두 선택되는 움직임", build: function (L) {
    var conds = [check(L, 16, 14, 100, "채우기"), check(L, 124, 14, 92, "선 색"), check(L, 224, 14, 80, "크기")];
    var board = mk(L, { left: 16, top: 54, width: 448, height: 170, borderRadius: 10, background: C.g1 });
    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var shapes = [], r, c;
    for (r = 0; r < 4; r++) for (c = 0; c < 9; c++) {
      var w = 20 + rnd() * 20, h = 16 + rnd() * 14, kind = Math.floor(rnd() * 3), same = rnd() < .56;
      var fill = same ? "#FFD99A" : (rnd() < .5 ? C.white : "#FFD99A"), line = same ? "#555" : (fill === "#FFD99A" ? C.crim : "#555");
      var cx = 25 + c * 49.75, cy = 23 + r * 41.3;
      if (r === 1 && c === 2) { w = h = 28; kind = 1; fill = "#FFD99A"; line = "#555"; same = true; }
      var e = mk(board, { left: cx - w / 2, top: cy - h / 2, width: w, height: h, background: fill, border: "3px solid " + line, borderRadius: kind === 1 ? "50%" : kind === 2 ? "8px" : "1px" });
      var f = mk(board, { left: cx - w / 2 - 4, top: cy - h / 2 - 4, width: w + 8, height: h + 8, border: "2px solid " + C.ink, borderRadius: 4 });
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (k) { mk(f, { left: k[0] ? w + 3 : -4, top: k[1] ? h + 3 : -4, width: 5, height: 5, background: C.white, border: "1px solid " + C.ink }); });
      shapes.push({ e: e, f: f, same: same, d: Math.hypot(cx - 124.5, cy - 64.3) });
    }
    var total = shapes.filter(function (s) { return s.same; }).length;
    var res = box(L, 175, 232, 130, 32, "", { borderRadius: 16, background: C.crim, color: C.white, fontSize: 17, fontWeight: 800 });
    var cur = cursor(L);
    return function (t) {
      conds.forEach(function (e, i) { var on = i < 2 && t >= .7 + i * .25; pop(e, t, i * .07, { dy: -20 }); setOn(e, on); });
      pop(board, t, .1, { s0: .92 });
      shapes.forEach(function (s) {
        var u = t - .25 - s.d / 1500, p = spr(u, 10, 14);
        var v = t - 1.9 - s.d / 450, on = s.same && v > 0, k = lerp(1.6, 1, spr(v, 10, 14));
        tf(s.e, 0, 0, p, p, t > 2.2 && !s.same ? lerp(1, .25, clamp((t - 2.2) / .3)) : clamp(u / .05));
        tf(s.f, 0, 0, on ? k : 1, on ? k : 1, on ? clamp(v / .05) : 0);
      });
      res.textContent = Math.round(total * eo((t - 1.9) / .8)) + "개 선택"; pop(res, t, 1.95, { dy: 14 });
      drive(cur, t, [[.9, 420, 262], [1.85, 142, 120, 1], [2.7, 455, 262]], 2.8);
    };
  } };

  S.image = { bg: C.ink, len: 6.4, end: 5, label: "파일 이름이 photo_02.jpg 로 같은 그림 3개가 두 장에서 한 번에 새 그림으로 바뀌고 자리와 크기는 그대로인 움직임", build: function (L) {
    var ART = {
      old: '<rect width="96" height="66" fill="#9FB3C4"/><path d="M8 66V26L34 14V66ZM40 66V8L70 20V66Z" fill="#4E6276"/><path d="M76 66V34L96 28V66Z" fill="#6F8496"/>',
      neu: '<rect width="96" height="66" fill="#FBAE40"/><circle cx="70" cy="20" r="11" fill="#fff"/><path d="M0 66V44L26 24L48 46L66 34L96 56V66Z" fill="#B4094D"/>',
      b: '<rect width="96" height="66" fill="#CBDDB8"/><path d="M0 66L30 30L52 52L68 40L96 66Z" fill="#7D9C66"/>',
      c: '<rect width="96" height="66" fill="#D9D3CA"/><path d="M24 66V20L60 12L74 66Z" fill="#A89C8C"/>',
      d: '<rect width="96" height="66" fill="#BFD8F0"/><path d="M50 66L58 6L82 16V66Z" fill="#3F6DA8"/>'
    };
    function art(k) { return '<svg width="96" height="66" viewBox="0 0 96 66">' + ART[k] + "</svg>"; }
    var nc = mk(L, { left: 122, top: 10, width: 236, height: 56, borderRadius: 12, background: "#303030", boxShadow: "inset 0 0 0 2px " + C.amber });
    mk(nc, { left: 8, top: 8, width: 58, height: 40, borderRadius: 6, overflow: "hidden" }, '<svg width="58" height="40" viewBox="0 0 96 66">' + ART.neu + "</svg>");
    mk(nc, { left: 78, top: 7, fontSize: 17, fontWeight: 700, color: C.amber }, "새 그림");
    mk(nc, { left: 78, top: 27, fontSize: 19, fontWeight: 800, color: C.white }, "photo_02.jpg");
    var slides = [], tiles = [], pos = [[8, 26], [112, 26], [8, 100], [112, 100]];
    [["old", "old", "b", "c"], ["old", "b", "d", "c"]].forEach(function (set, i) {
      var sx = 16 + i * 232, s = mk(L, { left: sx, top: 78, width: 216, height: 176, borderRadius: 10, background: C.white });
      mk(s, { left: 8, top: 11, width: 88, height: 7, borderRadius: 3, background: C.ink });
      slides.push(s);
      set.forEach(function (k, j) {
        var holder = mk(s, { left: pos[j][0], top: pos[j][1], width: 96, height: 66 });
        var clip = mk(holder, { left: 0, top: 0, width: 96, height: 66, borderRadius: 4, overflow: "hidden" });
        mk(clip, { left: 0, top: 0, width: 96, height: 66 }, art(k));
        if (k === "old") tiles.push({ neu: mk(clip, { left: 0, top: 0, width: 96, height: 66 }, art("neu")), ring: mk(holder, { left: -4, top: -4, width: 104, height: 74, borderRadius: 7, border: "3px solid " + C.amber }) });
      });
    });
    var res = pill(L, 368, 22, 32, "3개 교체", { background: C.amber, color: C.ink, fontSize: 17 }, 9);
    var cur = cursor(L);
    return function (t) {
      pop(nc, t, .5, { dy: -40 });
      slides.forEach(function (s, i) { pop(s, t, .05 + i * .1, { dy: 50, s0: .85 }); });
      tiles.forEach(function (x, i) {
        var v = t - 1.2 - i * .12, d = 2.3 + i * .08, p = spr(t - d, 10, 13);
        tf(x.ring, 0, 0, 1 + bump(v, .35) * .1, 1 + bump(v, .35) * .1, v > 0 ? 1 : 0);
        tf(x.neu, 0, (1 - p) * -66, 1, 1, t > d ? 1 : 0);
      });
      pop(res, t, 2.8, { dy: -10 });
      drive(cur, t, [[1.2, 440, 262], [2.2, 240, 40, 1], [3, 455, 262]], 3);
    };
  } };

  S.dim = { bg: C.white, len: 6.4, end: 5, label: "대지의 남쪽 직선을 고르면 축척을 곱한 길이 130 m 치수선이 나란히 만들어지는 움직임", build: function (L) {
    var s = svg(L, 480, 270), i;
    for (i = 30; i < 480; i += 60) el(s, "line", { x1: i, y1: 0, x2: i, y2: 270, stroke: "#F0F0F0", "stroke-width": 1 });
    for (i = 30; i < 270; i += 60) el(s, "line", { x1: 0, y1: i, x2: 480, y2: i, stroke: "#F0F0F0", "stroke-width": 1 });
    var poly = el(s, "polygon", { points: "90,24 320,24 390,76 390,164 90,164", fill: "#F0D4DF", stroke: C.crim, "stroke-width": 3 });
    var site = el(s, "text", { x: 240, y: 100, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: C.crim }, "SITE");
    var hl = el(s, "line", { x1: 90, y1: 164, x2: 390, y2: 164, stroke: C.amber, "stroke-width": 8, "stroke-linecap": "round" });
    var hs = [90, 390].map(function (x) { return el(s, "circle", { cx: x, cy: 164, r: 5, fill: C.white, stroke: C.ink, "stroke-width": 2 }); });
    var ex = [90, 390].map(function (x) { return el(s, "line", { x1: x, y1: 170, x2: x, y2: 170, stroke: C.ink, "stroke-width": 1.5 }); });
    var ln = el(s, "line", { x1: 240, y1: 208, x2: 240, y2: 208, stroke: C.ink, "stroke-width": 2 });
    var ar = [el(s, "path", { fill: C.ink }), el(s, "path", { fill: C.ink })];
    var tx = el(s, "text", { x: 240, y: 200, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: C.ink }, "");
    var sc = pill(L, 170, 228, 32, "축척 1:1000", { width: 140, padding: "0", fontSize: 17 });
    var cur = cursor(L);
    return function (t) {
      var a = clamp(t / .3);
      poly.style.opacity = a; site.style.opacity = a;
      var sel = t >= 1.2;
      hl.style.opacity = sel ? 1 - clamp((t - 2.6) / .4) : 0;
      hs.forEach(function (h) { h.style.opacity = sel ? 1 - clamp((t - 2.6) / .4) : 0; h.setAttribute("r", 5 + bump(t - 1.2) * 8); });
      pop(sc, t, 1.45, { dy: 16 });
      var e = eo((t - 1.8) / .3);
      ex.forEach(function (l) { l.setAttribute("y2", 170 + 46 * e); l.style.opacity = t > 1.8 ? 1 : 0; });
      var p = spr(t - 2.05, 8, 11), x1 = 240 - 150 * p, x2 = 240 + 150 * p;
      ln.setAttribute("x1", x1); ln.setAttribute("x2", x2); ln.style.opacity = t > 2.05 ? 1 : 0;
      ar[0].setAttribute("d", "M" + x1 + " 208l12 -5v10z"); ar[1].setAttribute("d", "M" + x2 + " 208l-12 -5v10z");
      ar.forEach(function (q) { q.style.opacity = t > 2.05 ? 1 : 0; });
      tx.textContent = Math.round(130 * eo((t - 2.15) / .8)) + " m"; tx.style.opacity = clamp((t - 2.15) / .1);
      drive(cur, t, [[.6, 440, 262], [1.2, 240, 166, 1], [2, 455, 250]], 2.1);
    };
  } };

  S.legend = { bg: C.white, len: 6.4, end: 5, label: "도형을 고르면 색 종류별로 견본이 모여 범례 4항목이 만들어지는 움직임", build: function (L) {
    var z = [[18, 20, 190, 100, "#FDCB84", "주거"], [210, 20, 106, 100, "#FDCB84", "주거"], [18, 122, 140, 128, "#92B1CA", "공원·녹지"], [160, 122, 156, 63, "#5AAAFF", "커뮤니티"], [160, 187, 156, 63, "#C9C9C9", "주차·서비스"]];
    var zones = z.map(function (a) { return box(L, a[0], a[1], a[2], a[3], a[5], { background: a[4], fontSize: 17, fontWeight: 800 }); });
    var mq = mk(L, { left: 10, top: 12, width: 314, height: 246, border: "2px dashed " + C.ink, borderRadius: 4, transformOrigin: "0 0" });
    var keys = [0, 2, 3, 4], items = keys.map(function (k, i) {
      var y = 128 + i * 31, a = z[k];
      var sw = mk(L, { left: 342, top: y, width: 22, height: 22, borderRadius: 4, background: a[4], zIndex: 3, boxShadow: "0 0 0 2px " + C.white + ",0 2px 8px rgba(0,0,0,.25)" });
      var tx = mk(L, { left: 372, top: y, height: 22, lineHeight: "22px", fontSize: 17, fontWeight: 700 }, a[5]);
      return { sw: sw, tx: tx, dx: a[0] + a[2] - 22 - 353, dy: a[1] + a[3] - 20 - (y + 11) };
    });
    var res = pill(L, 338, 80, 32, "범례 4개", { background: C.crim, fontSize: 17 });
    var cur = cursor(L);
    return function (t) {
      zones.forEach(function (e, i) { pop(e, t, i * .08, { s0: .8, dy: 16 }); if (t > 2 && t < 2.5) e.style.transform += " scale(" + (1 - bump(t - 2 - i * .03, .35) * .05) + ")"; });
      var m = eio((t - .8) / .55);
      tf(mq, 0, 0, m, m, t > .8 && t < 2.6 ? 1 : 0);
      items.forEach(function (it, i) {
        var u = t - 2 - i * .18, m2 = eio(u / .5), k = lerp(1.3, 1, m2);
        tf(it.sw, (1 - m2) * it.dx, (1 - m2) * it.dy - Math.sin(Math.PI * clamp(u / .5)) * 8, k, k, u > 0 ? 1 : 0);
        pop(it.tx, t, 2.4 + i * .18, { dx: 18, dy: 0, s0: .9 });
      });
      pop(res, t, 3.2, { dy: -12 });
      drive(cur, t, [[.4, 440, 262], [.8, 10, 12, 1], [1.35, 324, 258], [1.9, 455, 262]], 2);
    };
  } };

  S.insert = { bg: C.g1, len: 6.8, end: 5.4, label: "아래 소스 목록에서 도면 제목, 단면 기호, 입면 방향, 출입구를 골라 도면에 차례로 넣는 움직임", build: function (L) {
    var sheet = mk(L, { left: 16, top: 14, width: 448, height: 188, borderRadius: 10, background: C.white });
    var names = ["도면 제목", "단면 기호", "입면 방향", "출입구"];
    var tray = mk(L, { left: 16, top: 210, width: 448, height: 46, borderRadius: 23, background: C.ink });
    var chips = names.map(function (n, i) { return box(tray, 8 + i * 109, 8, 105, 30, n, { borderRadius: 15, background: "#333", color: C.white, fontSize: 17, fontWeight: 700 }); });
    function part(x, y, w, h, inner) {
      return mk(L, { left: x, top: y, width: w, height: h }, '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" font-weight="800" fill="#1E1E1E" text-anchor="middle">' + inner + "</svg>");
    }
    var parts = [
      part(48, 34, 300, 58, '<circle cx="28" cy="29" r="24" fill="#fff" stroke="#1E1E1E" stroke-width="2"/><path d="M52 29H296" stroke="#1E1E1E" stroke-width="2"/><text x="28" y="36" font-size="21">1</text><text x="66" y="22" font-size="22" text-anchor="start">대지 현황도</text><text x="66" y="51" font-size="17" text-anchor="start" font-weight="600" fill="#6E6E73">1/1000</text>'),
      part(56, 112, 112, 66, '<path d="M22 20L40 2L58 20Z"/><circle cx="40" cy="38" r="22" fill="#fff" stroke="#1E1E1E" stroke-width="2"/><path d="M62 38H110" stroke="#1E1E1E" stroke-width="4"/><text x="40" y="45" font-size="20">A</text>'),
      part(224, 112, 60, 66, '<path d="M9 30L30 4L51 30Z"/><circle cx="30" cy="38" r="22" fill="#fff" stroke="#1E1E1E" stroke-width="2"/><text x="30" y="45" font-size="20">1</text>'),
      part(362, 124, 48, 46, '<path d="M24 4L46 42H2Z" fill="#B4094D"/>')
    ];
    var centers = [[198, 63], [112, 145], [254, 145], [386, 147]];
    var cur = cursor(L), T = [1, 1.9, 2.8, 3.7];
    var path = [[.5, 440, 270]];
    T.forEach(function (d, i) { path.push([d, 16 + 8 + i * 109 + 80, 210 + 26, 1]); });
    return function (t) {
      pop(sheet, t, 0, { s0: .92 }); pop(tray, t, .12, { dy: 40, s0: .9 });
      parts.forEach(function (e, i) {
        var d = T[i], u = t - d - .05, m = eio(u / .5), k = lerp(.25, 1, m);
        var sx = 16 + 8 + i * 109 + 52, sy = 233, q = bump(u - .5, .4);
        tf(e, (1 - m) * (sx - centers[i][0]), (1 - m) * (sy - centers[i][1]) - Math.sin(Math.PI * clamp(u / .5)) * 40, k * (1 + q * .14), k * (1 - q * .18), u > 0 ? 1 : 0);
        var on = t >= d && t < d + .6, c = bump(t - d, .35) * .12;
        chips[i].style.background = on ? C.amber : "#333"; chips[i].style.color = on ? C.ink : C.white;
        tf(chips[i], 0, 0, 1 - c, 1 - c, 1);
      });
      drive(cur, t, path, 4.2);
    };
  } };

  /* ---------- 대표: 원하는 범위만 일괄 처리 ---------- */
  var JOBS = [
    { name: "색 교체", range: "3-12", set: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
    { name: "천 단위 콤마", range: "1-3, 8-10, 14", set: [1, 2, 3, 8, 9, 10, 14] }
  ];
  var PHASE = 6.6, BATCH_END = 5.4;
  function batch(host) {
    host.classList.add("cm", "cm-batch");
    host.innerHTML = '<div class="cm-bar" aria-hidden="true"><span class="cm-tabs"><span></span><span></span></span><span class="cm-field">슬라이드 범위 <i></i></span><span class="cm-go">적용</span><b class="cm-count"></b></div>' +
      '<ol class="cm-grid" role="img" aria-label="15장 가운데 적어 넣은 범위의 장만 바뀌는 움직임. 먼저 3-12장의 색을 바꾸고, 이어서 1-3, 8-10, 14장의 숫자에 콤마를 넣는다"></ol>' +
      '<div class="cm-foot"><p class="cm-note" aria-hidden="true"></p></div>';
    var tabs = host.querySelectorAll(".cm-tabs span"), field = host.querySelector(".cm-field"), typed = field.querySelector("i"),
      go = host.querySelector(".cm-go"), count = host.querySelector(".cm-count"), note = host.querySelector(".cm-note"), grid = host.querySelector(".cm-grid");
    tabs[0].textContent = JOBS[0].name; tabs[1].textContent = JOBS[1].name;
    var cells = [], i;
    for (i = 1; i <= 15; i++) {
      var li = document.createElement("li");
      li.innerHTML = "<b></b><s></s><s></s><s></s><em></em><small>" + i + "</small>";
      grid.appendChild(li);
      cells.push({ li: li, bar: li.querySelector("b"), num: li.querySelector("em"), v: 12000 + i * 2417 });
    }
    function draw(t) {
      var k = Math.floor(t / PHASE) % 2, u = t % PHASE, job = JOBS[k], n = job.set.length;
      grid.style.opacity = u > PHASE - .2 ? clamp((PHASE - u) / .2) : u < .2 ? clamp(u / .2 + .001) : 1;
      var chars = u < .7 ? 0 : Math.min(job.range.length, 1 + Math.floor((u - .7) / .09));
      var ranged = u >= .7 + job.range.length * .09;
      tabs[0].classList.toggle("cm-on", k === 0); tabs[1].classList.toggle("cm-on", k === 1);
      typed.textContent = job.range.slice(0, chars);
      field.classList.toggle("cm-on", u >= .5 && u < 2.3);
      go.classList.toggle("cm-on", u >= 2.3 && u < 2.8);
      var q = bump(u - 2.3, .3) * .12; go.style.transform = "scale(" + (1 - q) + ")";
      var done = 0;
      cells.forEach(function (c, idx) {
        var at = job.set.indexOf(idx + 1), inside = at >= 0, d = 2.75 + at * .17, on = inside && u >= d;
        var sel = ranged && inside && u >= .7 + job.range.length * .09 + at * .04;
        var p = inside ? bump(u - d, .5) : 0;
        if (on) done++;
        c.li.classList.toggle("cm-on", sel);
        c.li.classList.toggle("cm-off", ranged && !inside);
        c.li.style.transform = "scale(" + (1 + p * .16) + "," + (1 + p * .1) + ")";
        c.li.style.zIndex = p > 0 ? 2 : 1;
        c.bar.style.background = k === 0 && on ? C.amber : C.ink;
        c.bar.style.transform = "scaleX(" + (k === 0 && on ? 1 + p * .2 : 1) + ")";
        c.num.textContent = k === 1 && on ? c.v.toLocaleString("en-US") : String(c.v);
        c.num.style.color = k === 1 && on ? C.crim : C.ink;
      });
      count.textContent = done + " / " + n + "장";
      note.textContent = done === n ? "적은 " + n + "장만 바꿨습니다. 나머지는 그대로입니다." : ranged ? "고른 범위 " + n + "장" : "바꿀 슬라이드 범위를 원하는 대로 적습니다.";
    }
    return { el: host, watch: grid, draw: draw, foot: host.querySelector(".cm-foot"), len: PHASE * 2, end: PHASE + BATCH_END };
  }

  /* ---------- 붙이기·재생 ---------- */
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var items = [], raf = 0, last = 0;

  function card(host, sc) {
    host.classList.add("cm", "cm-stage");
    host.setAttribute("role", "img");
    host.setAttribute("aria-label", sc.label);
    host.style.background = sc.bg;
    var canvas = document.createElement("div"), layer = document.createElement("div");
    canvas.className = "cm-canvas"; layer.className = "cm-layer";
    canvas.setAttribute("aria-hidden", "true");
    canvas.appendChild(layer); host.appendChild(canvas);
    var scene = sc.build(layer);
    function fit() { if (host.clientWidth) canvas.style.transform = "scale(" + host.clientWidth / 480 + ")"; }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(host); else window.addEventListener("resize", fit);
    fit();
    return { el: host, watch: host, len: sc.len, end: sc.end, fit: fit, draw: function (t) {
      var u = t % sc.len;
      scene(u);
      layer.style.opacity = 1 - clamp((u - (sc.len - .28)) / .28);
    } };
  }

  [].forEach.call(document.querySelectorAll("[data-cm]"), function (host) {
    var name = host.getAttribute("data-cm");
    var it = name === "batch" ? batch(host) : S[name] ? card(host, S[name]) : null;
    if (!it) return;
    it.name = name; it.t = 0; it.held = false; it.visible = !window.IntersectionObserver;
    items.push(it);
  });
  if (!items.length) return;

  /* 장면 슬라이더: 자동 재생 중에는 진행을 보여 주고, 잡거나 화살표로 움직이면 그 장면에서 멈춘다(놓아도 거기 머묾).
     화면에서 완전히 벗어났다 돌아오면 처음부터 다시 자동 재생. */
  function secs(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function scrubber(it) {
    var r = document.createElement("input");
    r.type = "range"; r.className = "cm-scrub"; r.min = 0; r.max = it.len.toFixed(2); r.step = .05; r.value = 0;
    var h = it.name === "batch" ? "범위 시연" : ((it.el.closest("li") || it.el.parentNode).querySelector("h3") || {}).textContent || "카드";
    r.setAttribute("aria-label", h + " 장면 위치");
    function hold() {
      it.held = true; it.t = +r.value; it.draw(it.t); paint(it);
      r.setAttribute("aria-valuetext", secs(it.t) + "초 / " + secs(it.len) + "초");
      sync();
    }
    r.addEventListener("input", hold);
    r.addEventListener("pointerdown", function () { it.held = true; sync(); });
    it.range = r;
    if (it.foot) it.foot.appendChild(r);
    else it.el.insertAdjacentElement("afterend", r);
    return r;
  }
  function paint(it) {
    if (!it.range) return;
    if (document.activeElement !== it.range || !it.held) it.range.value = it.t.toFixed(2);
    it.range.style.setProperty("--p", (it.t / it.len * 100).toFixed(2) + "%");
  }
  items.forEach(scrubber);

  function active() { return !still.matches && !document.hidden && items.some(function (i) { return i.visible && !i.held; }); }
  function frame(now) {
    raf = 0;
    if (!active()) return;
    var dt = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    items.forEach(function (it) { if (it.visible && !it.held) { it.t = (it.t + dt) % it.len; it.draw(it.t); paint(it); } });
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    if (active()) { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  /* 움직임 줄이기: 결과가 다 된 화면으로 정지, 슬라이더 숨김 */
  function mode() {
    items.forEach(function (it) { it.range.hidden = still.matches; it.held = false; it.t = still.matches ? it.end : 0; it.draw(it.t); paint(it); });
    sync();
  }
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        items.forEach(function (it) {
          if (it.watch !== e.target) return;
          it.visible = e.isIntersecting;
          /* 화면에서 완전히 벗어나면 다음에는 처음부터 */
          if (!e.intersectionRatio && !still.matches && !frozen) { it.held = false; it.t = 0; it.draw(0); paint(it); }
        });
      });
      sync();
    }, { threshold: [0, .25] });
    items.forEach(function (it) { io.observe(it.watch); });
  }
  document.addEventListener("visibilitychange", sync);
  if (still.addEventListener) still.addEventListener("change", mode);
  mode();

  /* 시험·캡처용: 정해진 시각(초)의 화면을 그리고 멈춘다. t 가 없으면 결과 화면. */
  var frozen = false;
  window.__cm = {
    items: items,
    running: function () { return !!raf; },
    seek: function (t) {
      frozen = true;
      items.forEach(function (it) { it.held = true; it.t = t === undefined || t === null ? it.end : t; if (it.fit) it.fit(); it.draw(it.t); paint(it); });
      sync();
    },
    paint: paint
  };
})();
