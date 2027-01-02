/* 이번 주 증시 일정: 화면, 글, 이미지를 만드는 공통 코드. 일정은 ../index.html의 __STOCK__, __RESULT__ 한 곳에서만 관리 */
(function (root) {
  'use strict';
  var DAY = 86400000, WD = ['일', '월', '화', '수', '목', '금', '토'], NAT = { kr: '한국', us: '미국' }, FLAG = { kr: '🇰🇷', us: '🇺🇸' };
  var COLOR = { rate: '#E11D48', data: '#0E7490', off: '#8B95A1', exp: '#F59E0B' };
  var MIN = '2026-12-28', MAX = '2027-12-27';
  var ms = function (d) { return Date.parse(d + 'T00:00:00Z'); };
  var iso = function (t) { return new Date(t).toISOString().slice(0, 10); };
  var add = function (d, n) { return iso(ms(d) + n * DAY); };
  var wd = function (d) { return new Date(ms(d)).getUTCDay(); };
  var monday = function (d) { return add(d, -((wd(d) + 6) % 7)); };
  var clamp = function (d) { return d < MIN ? MIN : d > MAX ? MAX : d; };
  var today = function (now) { return iso((now || Date.now()) + 9 * 3600000); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ko = function (d) { return +d.slice(5, 7) + '월 ' + +d.slice(8) + '일'; };
  // 평일에는 이번 주, 주말에는 다음 주를 먼저 보여 줌
  function pick(t) { var w = wd(t); return clamp(w === 0 || w === 6 ? add(monday(t), 7) : monday(t)); }
  function label(m, t) { var n = Math.round((ms(m) - ms(monday(t))) / (7 * DAY)); return n === 0 ? '이번 주' : n === 1 ? '다음 주' : n === -1 ? '지난주' : ''; }

  // 개미달력 본문에서 일정과 결과를 꺼냄
  function parse(html) {
    var a = html.match(/window\.__STOCK__ = (\[.*\]);/), r = html.match(/window\.__RESULT__ = (\{[\s\S]*?\n\});/);
    if (!a) throw new Error('일정 데이터를 찾지 못했어요');
    var res = {};
    try { res = r ? (new Function('return (' + r[1] + ')'))() : {}; } catch (e) { res = {}; }
    return { ev: JSON.parse(a[1]), res: res };
  }
  function build(data, m) {
    var days = [], keys = [], total = 0;
    for (var i = 0; i < 7; i++) {
      var d = add(m, i), es = data.ev.filter(function (e) { return e.d === d; }).map(function (e) {
        var x = e.key ? data.res[e.d + '-' + e.cat + '-' + e.c] : null;
        return { d: e.d, t: e.t, cat: e.cat, c: e.c, title: e.title, note: e.note, key: e.key, r: x && x.r ? x.r : '', u: x && /^https:\/\//.test(x.u || '') ? x.u : '' };
      }).sort(function (p, q) { return (p.t || '') < (q.t || '') ? -1 : (p.t || '') > (q.t || '') ? 1 : 0; });
      if (i > 4 && !es.length) continue;
      total += es.length; es.forEach(function (e) { if (e.key) keys.push(e); });
      days.push({ d: d, w: WD[wd(d)], es: es });
    }
    var f = add(m, 4);
    return { m: m, days: days, keys: keys, total: total, range: ko(m) + '~' + (m.slice(5, 7) === f.slice(5, 7) ? +f.slice(8) + '일' : ko(f)) };
  }
  function lead(k) {
    if (!k.total) return '이 주에는 등록된 큰 일정이 없어요.';
    if (!k.keys.length) return '금리 결정이나 물가·고용 발표는 없고, 아래 일정만 확인하면 돼요.';
    return '꼭 볼 것은 ' + k.keys.map(function (e) { return ko(e.d) + '(' + WD[wd(e.d)] + ') ' + e.title; }).join(', ') + '입니다.';
  }
  function html(k, t) {
    return k.days.map(function (x) {
      return '<div class="wday' + (x.d === t ? ' now' : '') + '"><div class="wdate"><b>' + x.w + '</b>' + +x.d.slice(5, 7) + '.' + +x.d.slice(8) + (x.d === t ? '<i>오늘</i>' : '') + '</div><div class="wev">' +
        (x.es.length ? x.es.map(function (e) {
          return '<div class="we"><span class="dot" style="background:' + COLOR[e.cat] + '"></span><div><b>' + FLAG[e.c] + ' ' + esc(e.title) + '</b><span>' + (e.t ? '<em>' + e.t + '</em> · ' : '') + esc(e.note) + '</span>' +
            (e.r ? '<div class="wr"><b>결과</b> ' + esc(e.r) + (e.u ? ' <a href="' + esc(e.u) + '" target="_blank" rel="noopener">공식 발표 →</a>' : '') + '</div>' : '') + '</div></div>';
        }).join('') : '<p class="none">큰 일정 없음</p>') + '</div></div>';
    }).join('');
  }
  function text(k, url) {
    var L = ['📅 ' + k.range + ' 증시 일정 (한국 시간)', ''];
    k.days.forEach(function (x) { x.es.forEach(function (e) { L.push(+x.d.slice(5, 7) + '.' + +x.d.slice(8) + '(' + x.w + ') ' + (e.t ? e.t + ' ' : '') + FLAG[e.c] + ' ' + e.title + (e.r ? ' → ' + e.r : '')); }); });
    if (!k.total) L.push('등록된 큰 일정이 없어요.');
    return L.concat('', url).join('\n');
  }
  // 1080px 너비 공유 이미지
  function draw(cv, k) {
    var W = 1080, P = 64, F = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif', g = cv.getContext('2d');
    var font = function (w, s) { g.font = w + ' ' + s + 'px ' + F; };
    function wrap(t, w) { var o = [], l = ''; t.split(' ').forEach(function (x) { var n = l ? l + ' ' + x : x; if (l && g.measureText(n).width > w) { o.push(l); l = x; } else l = n; }); o.push(l); return o; }
    var TX = P + 168, TW = W - P - 40 - TX, y = 330, rows = [];
    k.days.forEach(function (x) {
      var h = 0, items = x.es.map(function (e) {
        font(700, 37); var a = wrap(NAT[e.c] === e.title.slice(0, 2) ? e.title : NAT[e.c] + ' · ' + e.title, TW - 30);
        font(500, 29); var s = (e.t ? [e.t] : []).concat(e.r ? ['결과 ' + e.r] : []).join(' · '), b = s ? wrap(s, TW - 30) : [];
        var it = { e: e, a: a, b: b, h: a.length * 50 + b.length * 40 + 16 }; h += it.h; return it;
      });
      h = Math.max(104, h + 40); rows.push({ x: x, items: items, y: y, h: h }); y += h + 14;
    });
    cv.width = W; cv.height = Math.max(1080, y + 116);
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#F5F6F8'; g.fillRect(0, 0, W, cv.height);
    g.fillStyle = '#164E63'; g.fillRect(0, 0, W, 290);
    g.fillStyle = '#A5D8E6'; font(700, 34); g.fillText('증시 일정 · 한국 시간', P, 96);
    g.fillStyle = '#fff'; font(900, 82); g.fillText(k.range, P, 196);
    font(500, 32); g.fillStyle = '#D5EBF2'; g.fillText(k.keys.length ? '꼭 볼 일정 ' + k.keys.length + '건 · 전체 일정 ' + k.total + '건' : '전체 일정 ' + k.total + '건', P, 250);
    function box(x, yy, w, h, r) { g.beginPath(); g.moveTo(x + r, yy); g.arcTo(x + w, yy, x + w, yy + h, r); g.arcTo(x + w, yy + h, x, yy + h, r); g.arcTo(x, yy + h, x, yy, r); g.arcTo(x, yy, x + w, yy, r); g.fill(); }
    rows.forEach(function (r) {
      g.fillStyle = '#fff'; box(P - 24, r.y, W - 2 * (P - 24), r.h, 26);
      g.fillStyle = r.x.w === '일' ? '#E11D48' : '#155E75'; font(800, 40); g.fillText(r.x.w, P + 8, r.y + 64);
      g.fillStyle = '#6B7684'; font(500, 32); g.fillText(+r.x.d.slice(5, 7) + '.' + +r.x.d.slice(8), P + 56, r.y + 63);
      if (!r.items.length) { g.fillStyle = '#8B95A1'; font(500, 32); g.fillText('큰 일정 없음', TX, r.y + 63); }
      var yy = r.y + 26;
      r.items.forEach(function (it) {
        g.fillStyle = COLOR[it.e.cat]; g.beginPath(); g.arc(TX + 9, yy + 25, 9, 0, 7); g.fill();
        it.a.forEach(function (l, i) { g.fillStyle = '#191F28'; font(it.e.key ? 800 : 700, 37); g.fillText(l, TX + 32, yy + 38 + i * 50); });
        it.b.forEach(function (l, i) { g.fillStyle = '#155E75'; font(500, 29); g.fillText(l, TX + 32, yy + it.a.length * 50 + 29 + i * 40); });
        yy += it.h;
      });
    });
    g.fillStyle = '#155E75'; font(800, 32); g.fillText('개미달력', P, cv.height - 46);
    g.fillStyle = '#6B7684'; font(500, 28); g.fillText('don-dal.github.io/stock', P + 142, cv.height - 47);
    g.textAlign = 'right'; g.fillText('투자 권유 아님', W - P, cv.height - 47); g.textAlign = 'left';
  }
  root.StockWeek = { parse: parse, build: build, lead: lead, html: html, text: text, draw: draw, pick: pick, label: label, today: today, monday: monday, add: add, clamp: clamp, MIN: MIN, MAX: MAX };
})(typeof window === 'undefined' ? globalThis : window);
