// 자료 검사: node check.js (소리 분석까지 보려면 node check.js 소리)
const fs = require('fs'); const { K, G, SOUND, NAME, RAW, plain, kana, morae, reading, join, yomi } = new Function(['data', 'sounds'].map(f => fs.readFileSync(__dirname + `/${f}.js`, 'utf8')).join('\n') + ';return {K,G,SOUND,NAME,RAW,plain,kana,morae,reading,join,yomi}')();
let bad = 0; const err = (x, m) => { bad++; console.log(x.id, m); }, ids = new Set(), mean = new Map();
const HAN = /[一-龯々]/g;
// 불규칙하게 바뀌어 글자만으로는 찾을 수 없는 말
const FORM = { する: 'し', ある: 'あり', これ: 'これ', いい: 'よかっ' };
for (const x of K) {
  if (ids.has(x.id)) err(x, '번호 중복'); ids.add(x.id);
  for (const f of ['e', 'm', 'k', 'w', 'b', 'x', 'gr', 'y', 'd']) if (!x[f]) err(x, f + ' 없음');
  for (const y of [x, x.d, ...x.r]) {
    if (y.e.length != y.m.length || y.m.some(t => !t)) err(x, `덩어리 ${y.e.length} ≠ 뜻 ${y.m.length}: ${y.k}`);
    for (const [c, t] of y.e) { if (!NAME[c] || !t || /[가-힣a-z.]/.test(t)) err(x, '성분 ' + c + t); }
    if (morae(y.e).flat().some(a => !a.r)) err(x, '소리를 모르는 글자 ' + join(y.e, y.k)); }
  if (x.r.length != 3 || x.q.length != 3) err(x, '응용은 셋, 단어도 셋');
  if (x.b.length < 2 || [...x.b, x.x, x.gr, x.y].some(([a, b]) => !a || !b)) err(x, '조립, 표현, 문법, 말투');
  // 단어는 그 칸에 보이는 문장에 있는 것만
  for (const [ws, y] of [[x.v, x], [x.u, x.d], ...x.r.map((r, i) => [[x.q[i]].filter(Boolean), r])]) { const s = plain(join(y.e, y.k)), sk = kana(join(y.e, y.k));
    for (const w of ws) { const p = plain(w.j), han = p.match(HAN);
      if (!w.m) err(x, '단어 뜻 ' + w.j);
      if (!(han ? han.every(c => s.includes(c)) : sk.includes(kana(w.j).slice(0, Math.max(1, p.length - 1))) || (FORM[p] && sk.includes(FORM[p])))) err(x, `문장에 없는 단어 ${p}: ${s}`);
      const m = JSON.stringify(w); if (mean.has(w.j) && mean.get(w.j) != m) err(x, '같은 단어, 다른 풀이 ' + w.j); mean.set(w.j, m); if (/undefined/.test(reading(w.j))) err(x, w.j);
      const seen = [...yomi(w.j).matchAll(/<i[^>]*>(.*?)<\/i>/g)].map(m => m[1]).join(''); if (seen != reading(w.j)) err(x, `화면 읽기가 다름 ${p}: ${seen} ≠ ${reading(w.j)}`); } } }
// 읽기를 빠뜨린 한자: 조립, 말투, 문장, 단어에서는 모든 한자에 읽기가 있어야 한다
for (const l of RAW.split('\n')) if ('eybrdvuqxgw#'.includes(l[0]) && l) { const t = l.replace(/[一-龯々]+\[[ぁ-ん]+\]/g, ''); if (/[一-龯々]/.test(t)) { bad++; console.log('읽기 없는 한자', l); } }
for (const [m, k, r] of RAW.matchAll(/([一-龯々]+)\[([^\]]*)\]/g)) { if (!/^[ぁ-ん]+$/.test(r)) { bad++; console.log('읽기', m); } }
{ const R = new Map(); for (const [, k, r] of RAW.matchAll(/([一-龯々]+)\[([^\]]*)\]/g)) (R.get(k) || R.set(k, new Set()).get(k)).add(r); if (process.argv[2]) console.log([...R].map(([k, s]) => k + ':' + [...s].join(',')).join(' ')); }
if (process.argv[2]) for (const x of K) for (const y of [x, x.d, ...x.r]) console.log(join(y.e, y.k).replace(/\[[^\]]+\]/g, ''), '→', morae(y.e).map(r => r.map(a => a.r + (a.mark ? `<${a.mark}>` : '')).join('')).join(' '));
// 판 번호: sw.js의 N과 index.html의 ?v=가 다르면 폰에 옛 파일이 남는다
{ const n = fs.readFileSync(__dirname + '/sw.js', 'utf8').match(/const N = (\d+)/)?.[1], vs = [...fs.readFileSync(__dirname + '/index.html', 'utf8').matchAll(/\?v=(\d+)"/g)].map(m => m[1]); if (vs.length != 3 || vs.some(v => v != n)) { bad++; console.log('판 번호가 다름', n, vs); } }
const hard = K.filter(x => SOUND.filter(o => morae(x.e).flat().some(o.is)).length < 1); for (const x of hard) err(x, '소리 설명 없음');
console.log(`${G.length}묶음 ${K.length}문장, 단어 ${mean.size}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0);
