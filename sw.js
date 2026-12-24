// 화면, 문장 자료를 폰에 저장해 두어 인터넷 없이도 열리게 한다.
// 화면(index.html)은 새것을 먼저 받고(network-first), 1.5초 안에 안 오면 저장본을 쓴다(지하철처럼 신호가 약할 때 대비).
// ?v= 번호가 붙은 파일은 번호가 같으면 내용도 같으니, 저장본이 있으면 바로 쓴다(cache-first).
// 고칠 때마다 이 번호와 index.html의 ?v= 번호를 함께 올린다. 다르면 node check.js가 알려 준다.
const N = 8, V = `kumiki-v${N}`;
// Anki 파일을 만드는 부품(0.8MB)은 거의 바뀌지 않아 따로 저장한다. 새 판이 나와도 다시 받지 않는다. 부품을 바꾸면 이 번호를 올린다
const LIB = "kumiki-vendor-1", PARTS = ["./vendor/sql-wasm.js", "./vendor/sql-wasm.wasm", "./vendor/jszip.min.js"];
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png",
  ...["data", "sounds", "anki"].map(f => `./${f}.js?v=${N}`)];
const fresh = u => new Request(u, { cache: "reload" });
self.addEventListener("install", e => {
  e.waitUntil(Promise.all([caches.open(V).then(c => c.addAll(SHELL.map(fresh))),
    caches.open(LIB).then(c => Promise.all(PARTS.map(async u => await c.match(u) || c.add(fresh(u)))))]));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kumiki-") && k !== V && k !== LIB).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const lib = url.pathname.includes("/vendor/"), box = lib ? LIB : V;
  const saved = () => caches.open(box).then(c => c.match(e.request, { ignoreSearch: true }));
  const get = async () => { const r = await fetch(e.request, { cache: "no-cache" }); if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(box).then(c => c.put(e.request, copy)).catch(() => {})); } return r; };
  if (lib || url.searchParams.has("v")) {
    e.respondWith(caches.open(box).then(c => c.match(e.request)).then(r => r || get()).catch(async () => (await saved()) || Response.error()));
    return;
  }
  const net = get();
  e.waitUntil(net.catch(() => {}));
  const late = new Promise(res => setTimeout(async () => { const r = await saved(); if (r) res(r); }, 1500));
  e.respondWith(Promise.race([net, late]).catch(async () => (await saved()) || Response.error()));
});
