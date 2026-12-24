// Anki 덱 파일(.apkg) 만들기. .apkg는 카드가 든 SQLite 데이터베이스를 zip으로 묶은 것이다.
// 문장마다 guid가 고정이라 다시 가져와도 카드가 늘지 않는다. 아래 번호를 바꾸면 Anki에 다른 덱과 카드 종류로 생긴다.
// 밝은 화면과 어두운 화면에서 모두 읽히는 중간 밝기 색
const INK = {s:"#3b82d6",v:"#d9382c",o:"#1f9a63",c:"#a35fd0",p:"#c07a10",a:"#12919a",t:"#cf4a94",l:"#9a8210",r:"#9a8210",e:"#808590"};
const inked = (e, k) => e.map(([c, t]) => `<span style="color:${INK[c]};font-weight:700">${ruby(t.replace(/-/g, ''))}</span>`).join('') + endOf(k);
const ankiFront = x => `<div style="font-size:26px;font-weight:700">${x.k}</div><div style="font-size:16px;opacity:.75">${x.w}</div>`;
const ankiBack = x => `<div style="font-size:30px;line-height:1.7">${inked(x.e, x.k)}</div><div style="font-size:13px;opacity:.7">${morae(x.e).map(roTo).join(" ")}</div>`
  + `<div>${x.e.map(([c, t], i) => `<span style="color:${INK[c]}">${x.m[i]} <small>${role(c, t)}</small></span>`).join(" / ")}</div><div>${x.k}</div>`
  + `<div style="text-align:left;margin:14px auto;max-width:560px;font-size:17px"><p>${x.b.map(([a, b]) => `${ruby(a)} <small>${b}</small>`).join(" → ")}</p>`
  + `${[x.x, x.gr].map(([h, t, tag]) => `<p style="border-left:3px solid ${/예외|주의/.test(tag) ? "#c07a10" : "#808590"};padding-left:10px"><small>[${tag}]</small> <b>${ruby(h)}</b><br>${ruby(t)}</p>`).join("")}<p><b>${x.y[0]}</b> ${ruby(x.y[1])}</p>`
  + `<p>${[...new Map([...x.v, ...x.u, ...x.q].map(w => [w.j, w])).values()].map(w => `<b>${ruby(w.j)}</b> ${w.m}${w.h ? ` <small>${w.h}</small>` : ""}`).join("<br>")}</p>`
  + `<p>${x.r.map(r => `${inked(r.e, r.k)}<br><small>${morae(r.e).map(roTo).join(" ")}<br>${r.k}</small>`).join("<br>")}</p></div>`;
const ANKI_MODEL = 1803000000332, ANKI_DECK = 1803000000331;
// {{tts}}는 Anki가 기기의 음성으로 읽게 하는 표시. 일본어로 읽는다
const ANKI_FIELDS = ["우리말", "일본어", "뒷면"], ANKI_FRONT = "{{우리말}}", ANKI_BACK = "{{FrontSide}}<hr id=answer>{{tts ja_JP:일본어}}{{뒷면}}";
const ANKI_CSS = ".card{font-family:sans-serif;font-size:20px;line-height:1.5;text-align:center;color:black;background-color:white}.nightMode.card,.night_mode.card{color:#eee;background-color:#222}";
// 노트 번호를 고정 이름에서 만든다(FNV-1a). 문장 순서가 바뀌어도 번호는 그대로다
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
async function makeApkg(list, SQL, JSZip){
  const now = Date.now(), sec = Math.floor(now / 1000);
  const zip = new JSZip();
  const db = new SQL.Database();
  db.run(`CREATE TABLE col(id integer primary key,crt integer not null,mod integer not null,scm integer not null,ver integer not null,dty integer not null,usn integer not null,ls integer not null,conf text not null,models text not null,decks text not null,dconf text not null,tags text not null);
CREATE TABLE notes(id integer primary key,guid text not null,mid integer not null,mod integer not null,usn integer not null,tags text not null,flds text not null,sfld integer not null,csum integer not null,flags integer not null,data text not null);
CREATE TABLE cards(id integer primary key,nid integer not null,did integer not null,ord integer not null,mod integer not null,usn integer not null,type integer not null,queue integer not null,due integer not null,ivl integer not null,factor integer not null,reps integer not null,lapses integer not null,left integer not null,odue integer not null,odid integer not null,flags integer not null,data text not null);
CREATE TABLE revlog(id integer primary key,cid integer not null,usn integer not null,ease integer not null,ivl integer not null,lastIvl integer not null,factor integer not null,time integer not null,type integer not null);
CREATE TABLE graves(usn integer not null,oid integer not null,type integer not null);
CREATE INDEX ix_notes_usn on notes(usn);CREATE INDEX ix_cards_usn on cards(usn);CREATE INDEX ix_revlog_usn on revlog(usn);
CREATE INDEX ix_cards_nid on cards(nid);CREATE INDEX ix_cards_sched on cards(did,queue,due);CREATE INDEX ix_revlog_cid on revlog(cid);CREATE INDEX ix_notes_csum on notes(csum);`);
  const deck = (id, name) => ({id, name, mod: sec, usn: -1, desc: "", dyn: 0, conf: 1, collapsed: false, browserCollapsed: false,
    extendNew: 10, extendRev: 50, newToday: [0, 0], revToday: [0, 0], lrnToday: [0, 0], timeToday: [0, 0]});
  const model = {id: ANKI_MODEL, name: "Kumiki", type: 0, mod: sec, usn: -1, sortf: 0, did: ANKI_DECK, css: ANKI_CSS,
    latexPre: "\\documentclass[12pt]{article}\n\\begin{document}\n", latexPost: "\\end{document}", tags: [], vers: [], req: [[0, "any", [0]]],
    flds: ANKI_FIELDS.map((name, ord) => ({name, ord, sticky: false, rtl: false, font: "Arial", size: 20, media: []})),
    tmpls: [{name: "우리말 → 일본어", ord: 0, qfmt: ANKI_FRONT, afmt: ANKI_BACK, bqfmt: "", bafmt: "", did: null}]};
  const dconf = {id: 1, name: "Default", mod: 0, usn: 0, maxTaken: 60, autoplay: true, timer: 0, replayq: true, dyn: false,
    new: {bury: false, delays: [1, 10], initialFactor: 2500, ints: [1, 4, 0], order: 1, perDay: 20},
    rev: {bury: false, ease4: 1.3, ivlFct: 1, maxIvl: 36500, perDay: 200, hardFactor: 1.2},
    lapse: {delays: [10], leechAction: 1, leechFails: 8, minInt: 1, mult: 0}};
  const conf = {nextPos: 1, estTimes: true, activeDecks: [1], sortType: "noteFld", timeLim: 0, sortBackwards: false, addToCur: true,
    curDeck: 1, newBury: true, newSpread: 0, dueCounts: true, curModel: String(ANKI_MODEL), collapseTime: 1200};
  db.run("INSERT INTO col VALUES(1,?,?,?,11,0,0,0,?,?,?,?,'{}')", [sec, now, now, JSON.stringify(conf),
    JSON.stringify({[ANKI_MODEL]: model}), JSON.stringify({1: deck(1, "Default"), [ANKI_DECK]: deck(ANKI_DECK, "Kumiki")}), JSON.stringify({1: dconf})]);

  list.forEach((x, i) => {
    const id = ANKI_DECK + hash(x.id);       // 노트 번호도 문장마다 고정
    db.run("INSERT INTO notes VALUES(?,?,?,?,-1,'',?,?,0,0,'')", [id, "kumiki-" + x.id, ANKI_MODEL, sec, [ankiFront(x), spoken(join(x.e, x.k)), ankiBack(x)].join("\x1f"), x.k]);
    db.run("INSERT INTO cards VALUES(?,?,?,0,?,-1,0,0,?,0,0,0,0,0,0,0,0,'')", [id, id, ANKI_DECK, sec, i + 1]);
  });
  zip.file("collection.anki2", db.export()); db.close();
  zip.file("media", "{}");
  return zip.generateAsync({type: "uint8array", compression: "DEFLATE"});
}
