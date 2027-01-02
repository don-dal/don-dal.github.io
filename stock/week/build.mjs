// 검색엔진이 읽을 글을 이번 주 내용으로 갱신. 실행: node stock/week/build.mjs [YYYY-MM-DD]
// (화면은 이 작업 없이도 방문할 때마다 자동으로 이번 주로 바뀝니다)
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const at = p => new URL(p, import.meta.url), read = p => readFileSync(at(p), 'utf8');
vm.runInThisContext(read('./week.js'));
const W = globalThis.StockWeek, day = process.argv[2] || W.today();
if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new Error('날짜는 YYYY-MM-DD로 적어 주세요');
const k = W.build(W.parse(read('../index.html')), W.pick(day));
const put = (s, re, v) => { if (!re.test(s)) throw new Error('자리를 찾지 못함: ' + re); return s.replace(re, (_, a, b) => a + v + b); };
let h = read('./index.html');
const d = `${k.range} 한국·미국 증시 일정입니다. ${W.lead(k)} 모두 한국 시간 기준이에요.`.replace(/"/g, '&quot;');
h = put(h, /(<meta name="description" content=")[^"]*(")/, d);
h = put(h, /(<h1 id="wTitle">)[^]*?(<\/h1>)/, k.range + ' 증시 일정');
h = put(h, /(<p class="desc" id="wLead">)[^]*?(<\/p>)/, W.lead(k));
h = put(h, /(<div id="wDays">)[^]*?(<\/div><!--\/wDays-->)/, W.html(k, ''));
writeFileSync(at('./index.html'), h);
let m = read('../../sitemap.xml');
m = put(m, /(stock\/week\/<\/loc>\s*<lastmod>)[^<]*(<)/, day);
writeFileSync(at('../../sitemap.xml'), m);
console.log(k.range, '일정', k.total + '건');
