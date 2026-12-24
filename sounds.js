// 소리: 가나를 박(拍) 단위로 끊고, 소리가 달라지는 곳을 규칙으로 찾는다. 손으로 적은 표시는 없다.
const ROMA = {}; 'あaいiうuえeおoかkaきkiくkuけkeこkoさsaしshiすsuせseそsoたtaちchiつtsuてteとtoなnaにniぬnuねneのnoはhaひhiふfuへheほhoまmaみmiむmuめmeもmoやyaゆyuよyoらraりriるruれreろroわwaをoんnがgaぎgiぐguげgeごgoざzaじjiずzuぜzeぞzoだdaぢjiづzuでdeどdoばbaびbiぶbuべbeぼboぱpaぴpiぷpuぺpeぽpo'.replace(/([ぁ-ん])([a-z]+)/g, (_, k, r) => { ROMA[k] = r; }); Object.assign(ROMA, { ゃ: 'ya', ゅ: 'yu', ょ: 'yo' });
const hira = t => t.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
const SMALL = { ゃ: 'a', ゅ: 'u', ょ: 'o', ぃ: 'i', ぇ: 'e' };
const roma = u => { const h = hira(u), v = SMALL[h[1]], b = ROMA[h[0]] || ''; return !v ? b : 'ぃぇ'.includes(h[1]) ? b.slice(0, -1) + v : /^(sh|ch|j)/.test(b) ? b.slice(0, -1) + v : b.slice(0, -1) + 'y' + v; };
const BAR = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' }, LONG = { a: 'あ', i: 'い', u: 'う', e: 'いえ', o: 'うお' };
// 조사 は, へ, を는 글자와 소리가 다르다. 덩어리 안에서 - 로 떼어 둔 조각이 이것과 똑같을 때만 바꾼다
const PART = { は: ['wa'], には: ['ni', 'wa'], では: ['de', 'wa'], とは: ['to', 'wa'], へ: ['e'], を: ['o'] };
const APART = ['ソウル'];// 장음처럼 보이지만 외국 이름이라 나눠 읽는다
// 덩어리마다 [{k 가나, r 로마자, n 박의 수, mark 표시}]
const morae = e => {
  const all = [], out = e.map(([, t]) => { const row = []; let first = true;
    for (const seg of t.split('-')) {
      const over = PART[seg]; let i = 0, last = null;
      // 한자 읽기와 그 밖의 가나를 나눈다. 장음은 한 조각 안에서만 생긴다: 思[おも]う는 '오모우'이지 '오모-'가 아니다
      for (const m of seg.matchAll(/[一-龯々〆ヶ]+\[([ぁ-んー]+)\]|[^一-龯々〆ヶ\[\]]+/g)) {
        const y = m[1] || m[0], join1 = !!last && !m[1]; let fresh = true;
        for (const u of y.match(/[、…]|.[ゃゅょャュョィェ]?/g)) {
          if ('、…'.includes(u)) { if (row.length) { row.at(-1).stop = true; } last = null; fresh = false; continue; }
          const h = hira(u), v = last && last.r.at(-1);
          const same = u == 'ー' || (LONG[v]?.includes(h) && (!fresh || (join1 && h == 'い' && v == 'i')) && !APART.includes(y));
          if (last && same && last.n == 1 && BAR[v]) { last.k += u; last.r = last.r.slice(0, -1) + BAR[v]; last.n = 2; last.mark = '길게'; }
          else if (h == 'う' && last?.k == 'い' && m.input.includes('言[い]う')) { last.k = 'いう'; last.r = 'yū'; last.n = 2; last.mark = '길게'; }
          else { last = { k: u, r: over ? over[i++] : h == 'っ' ? '' : roma(u), n: 1, mark: '', head: first }; if (over && seg != 'に' && h != 'に' && h != 'で' && h != 'と') last.part = h; row.push(last); all.push(last); first = false; }
          fresh = false;
        } } }
    return row; });
  all.forEach((a, i) => { const b = a.stop ? null : all[i + 1], n = b ? b.r || (hira(b.k) == 'っ' ? 'k' : '') : '', h = hira(a.k);
    if (h == 'っ') { a.r = n.startsWith('ch') ? 't' : n[0] || '·'; a.mark = '멈춤'; }
    // ん은 다음 소리를 낼 입 모양을 미리 만들면서 소리가 바뀐다
    else if (h == 'ん') a.mark = /^[mbp]/.test(n) ? 'ㅁ받침' : /^[kg]/.test(n) ? 'ㅇ받침' : /^[tdnrzjc]/.test(n) ? 'ㄴ받침' : '콧소리';
    // 떨지 않는 자음 사이에 낀 i, u와 です, ます 끝의 u는 목청이 떨 틈이 없어 거의 사라진다
    else if (a.n == 1 && /^(ki|ku|shi|su|chi|tsu|hi|fu|shu|pi|pu)$/.test(a.r) && !(all[i - 1]?.mark == '약하게') && (/^(k|s|t|ch|p)/.test(n) || (!n && h == 'す' && /[でま]$/.test(hira(all[i - 1]?.k || ''))))) { a.full = a.r; a.r = a.r.slice(0, -1); a.mark = '약하게'; } });
  return out; };
// 낱말 하나만 적을 때는 표시가 없으니 약해진 모음도 살려 적는다
const reading = t => roTo(morae([['', t]])[0]);
// 읽기를 한글로 적는다. 로마자를 자음과 모음으로 나눠 한글 자모로 다시 짜 맞춘다. す, つ, ず의 u는 '으'에 가까워 스, 츠, 즈로 적는다
let READ = 'ko';// 화면에 보일 읽기: ko 한글, en 로마자
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = { ㄴ: 4, ㅁ: 16, ㅅ: 19, ㅇ: 21 };
const FIRST = { '': 'ㅇ', k: 'ㅋ', s: 'ㅅ', sh: 'ㅅ', t: 'ㅌ', ch: 'ㅊ', ts: 'ㅊ', n: 'ㄴ', h: 'ㅎ', f: 'ㅎ', m: 'ㅁ', r: 'ㄹ', w: 'ㅇ', g: 'ㄱ', z: 'ㅈ', j: 'ㅈ', d: 'ㄷ', b: 'ㅂ', p: 'ㅍ' };
const block = (c, v, j = 0) => String.fromCharCode(0xAC00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + j);
// 한 박의 한글. っ와 ん은 앞 글자의 받침이 될 자음만 돌려준다
const hangul = a => { const h = hira(a.k); if (h == 'っ') return 'ㅅ'; if (h == 'ん') return { ㅁ받침: 'ㅁ', ㅇ받침: 'ㅇ' }[a.mark] || 'ㄴ';
  let [, c, y, v] = (a.full || a.r).normalize('NFD').replace('\u0304', '').match(/^([^aiueoy]*)(y?)([aiueo])$/) || []; if (!v) return ''; if (/^(sh|ch|j)$/.test(c) && 'auo'.includes(v)) y = 'y';
  const first = c == 'f' && v == 'e' ? 'ㅍ' : FIRST[c], jung = c == 'w' ? 'ㅘ' : y ? { a: 'ㅑ', u: 'ㅠ', o: 'ㅛ' }[v] : /^(s|ts|z)$/.test(c) && v == 'u' ? 'ㅡ' : { a: 'ㅏ', i: 'ㅣ', u: 'ㅜ', e: 'ㅔ', o: 'ㅗ' }[v];
  return block(first, jung) + (a.n > 1 ? '-' : ''); };
const hangulRow = row => { let s = ''; for (const a of row) { const t = hangul(a), last = s.at(-1);
    if (!JONG[t]) { s += a.part ? ` ${t} ` : t; continue; }
    // 길게 끈 소리 뒤의 받침은 끌던 모음에 붙인다: おいしいって → 오이시잇테
    if (last == '-') { const v = JUNG[Math.floor((s.charCodeAt(s.length - 2) - 0xAC00) % 588 / 28)], base = { ㅑ: 'ㅏ', ㅠ: 'ㅜ', ㅛ: 'ㅗ', ㅘ: 'ㅏ' }[v] || v; s = s.slice(0, -1) + block('ㅇ', base, JONG[t]); }
    else if (/[가-힣]/.test(last || '') && (last.charCodeAt(0) - 0xAC00) % 28 == 0) s = s.slice(0, -1) + String.fromCharCode(last.charCodeAt(0) + JONG[t]);
    else s += row.length == 1 && t != 'ㅅ' ? '응' : t; }
  return s.replace(/ +/g, ' ').trim(); };
// 덩어리 하나의 읽기. 조사는 띄어서 자리가 보이게 한다
const roTo = row => READ == 'ko' ? hangulRow(row) : row.map(a => a.part ? ` ${a.r} ` : a.full || a.r).join('').trim();
// 조각 표시(-)가 없는 글에서 조사 は와, 이어 붙어도 장음이 아닌 곳(て|いる, の|お)을 찾아 끊는다. 대괄호 안(予定[よてい])은 한 낱말이라 끊지 않는다
const apart = t => t.replace(/(\]|これ|それ|あれ|[でにとのらンー])は(?![ぁ-ん]*\[)/g, '$1-は-').replace(/を/g, '-を-').replace(/([てで])(?=い)|の(?=お)|に(?=い)|が(?=あ)/g, (m, _, i, s) => /^[ぁ-んー]*\]/.test(s.slice(i + 1)) ? m : m + '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
// 글 속의 일본어마다 바로 밑에 읽기를 단다. 긴 말은 한자가 시작되는 곳에서 나눠 줄이 바뀔 수 있게 한다
const TOKEN = /[おご]?[一-龯々〆ヶ]+\[[ぁ-んー]+\]|[ぁ-んァ-ヶー]/g, RUN = /(?:[一-龯々〆ヶ]+\[[ぁ-んー]+\]|[ぁ-んァ-ヶー])(?:[一-龯々〆ヶ]+\[[ぁ-んー]+\]|[ぁ-んァ-ヶー]|-)*/g, TAIL = new RegExp(`(${RUN.source})([가-힣’,.)、。？！…]{0,5})`, 'g');
// 뒤에 붙은 우리말 조사나 문장 부호는 줄이 바뀔 때 떨어지지 않게 마지막 조각과 묶는다
const yomi = t => t.replace(TAIL, (_, run, tail) => {
  const units = morae([['', apart(run)]])[0], groups = [];
  for (const k of run.match(TOKEN)) { const g = groups.at(-1); if (!g || k.includes('[')) groups.push(k); else groups[groups.length - 1] += k; }
  let p = 0, end = 0;
  return groups.map((g, i) => { const row = []; end += kana(g).length; while (units.length && p < end) { const a = units.shift(); p += a.k.length; row.push(a); }
    const h = `<span class="y"><span lang="ja">${ruby(g)}</span><i lang="${READ}">${roTo(row)}</i></span>`;
    return tail && i == groups.length - 1 ? `<span class="nb">${h}${tail}</span>` : h; }).join(''); });
// 소리 내는 법. 표시|이름|방법과 이유|보기(글=뜻, ;로 나눔)|이 문장에서 찾는 법
const SOUND = [
  ['ー', '길게(장음)', '앞 모음을 한 박 더 끌어요. 우리말은 길이로 뜻을 가르지 않아서 짧게 끊기 쉬운데, 일본어는 길이가 다르면 다른 말이 돼요.', 'おばさん=아주머니;おばあさん=할머니', a => a.mark == '길게'],
  ['っ', '멈춤(촉음)', '다음 자음의 입 모양을 미리 만들고 숨을 막은 채 한 박을 기다려요. 우리말 된소리처럼 바로 터뜨리면 박자가 하나 모자라요.', '来[き]て=와 줘;切[き]って=잘라 줘', a => a.mark == '멈춤'],
  ['ん', '콧소리 받침', '한 박을 꽉 채우는 콧소리예요. 다음 소리의 입 모양을 미리 만드느라 ㅁ, ㄴ, ㅇ으로 바뀌고, 뒤가 모음이나 말끝이면 혀를 어디에도 대지 않아요.', 'さんぽ=산책(ㅁ);さんか=참가(ㅇ);ほん=책(콧소리)', a => hira(a.k) == 'ん'],
  ['약', '약해지는 모음', 'k, s, t처럼 목청이 떨지 않는 소리 사이에 낀 i와 u는 떨 틈이 없어 거의 사라져요. 입 모양만 만들고 바람만 내보내되 박자는 지켜요.', '好[す]き=좋아함;です=입니다', a => a.mark == '약하게'],
  ['は', '조사 は는 ‘와’', '글자는 ha지만 조사일 때는 wa예요. 옛날에는 글자대로 읽던 소리가 변했는데 조사만 옛 글자를 지켰어요.', '私[わたし]は=나는;花[はな]=꽃', a => a.part == 'は'],
  ['を', '조사 を는 ‘오’', '지금은 お와 소리가 같아요. 목적어를 알려 주는 조사로만 써서, 이 글자가 보이면 바로 앞이 목적어예요.', '水[みず]を=물을', a => a.part == 'を'],
  ['つ', 'つ', '혀끝을 앞니 뒤 잇몸에 댔다가 떼면서 ‘츠’와 ‘쯔’ 사이를 짧게 내요. ‘쓰’는 혀가 닿지 않아서 す처럼 들려요.', '月[つき]=달;好[す]き=좋아함', a => hira(a.k)[0] == 'つ'],
  ['ざ', 'ざ・ず・ぜ・ぞ', 'さ를 내는 혀 자리에서 목청을 떨어요. ‘자’로 내면 혀가 뒤로 가서 じゃ처럼 들려요. 벌이 윙윙거리는 소리를 떠올려 보세요.', '全然[ぜんぜん]=전혀;無事[ぶじ]=무사함', a => /^[ざずぜぞづ]/.test(hira(a.k))],
  ['が', '첫소리의 떨림', '말 첫머리의 が, だ, ば는 터뜨리기 전부터 목청이 떨려요. 우리말 첫소리 ㄱ, ㄷ, ㅂ은 떨지 않아서 か, た, ぱ로 들리기 쉬워요. 앞에 짧은 ‘으’를 붙이는 느낌으로 시작해 보세요.', '学校[がっこう]=학교;カッコ=괄호', a => a.head && /^[がぎぐげごだでどばびぶべぼ]/.test(hira(a.k))],
  ['か', '첫소리의 바람', '말 첫머리의 か, た는 ㄱ보다 세고 ㅋ보다 바람이 적어요. 우리말 ㅋ으로 내도 알아듣지만 바람을 조금 줄이면 더 자연스러워요.', '傘[かさ]=우산;高[たか]い=높다', a => a.head && /^[かきくけこたてと]/.test(hira(a.k)) && a.mark != '약하게'],
  ['ふ', 'ふ', '윗니를 입술에 대지 않아요. 두 입술을 가까이 모으고 촛불을 끄듯 바람을 내요. 영어 f와 다른 소리예요.', '服[ふく]=옷;降[ふ]る=내리다', a => hira(a.k)[0] == 'ふ'],
  ['ょ', '작은 ゃ・ゅ・ょ', '앞 글자와 합쳐서 한 박이에요. 큰 글자로 쓴 や, ゆ, よ는 따로 한 박이라 빠르기가 달라져요.', '客[きゃく]=손님;規約[きやく]=규약', a => /[ゃゅょ]/.test(hira(a.k))],
  ['ら', 'ら・り・る・れ・ろ', '혀끝으로 잇몸을 한 번 톡 치는 소리예요. ‘나라’의 ㄹ과 같아요. 혀를 말거나 ㄹㄹ로 굳히지 않아요.', '桜[さくら]=벚꽃;鳥[とり]=새', a => /^[らりるれろ]/.test(hira(a.k))],
  ['う', 'う', '입술을 쭉 내밀지 않고 ‘우’와 ‘으’ 사이로 내요. す, つ에서는 ‘으’에 더 가까워요.', '歌[うた]=노래;馬[うま]=말', a => /u$/.test(a.r) && a.n == 1],
].map(([s, name, how, ex, is]) => ({ s, name, how, is, ex: ex.split(';').map(y => y.split('=')) }));
