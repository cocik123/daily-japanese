// 화면, 문장 자료를 폰에 저장해 두어 인터넷 없이도 열리게 한다.
// 연결되면 새 파일을 먼저 받고(network-first), 4초 안에 안 오면 저장본을 쓴다(지하철처럼 신호가 약할 때 대비).
// 고칠 때마다 이 번호와 index.html의 ?v= 번호를 함께 올린다. 주소가 달라져야 새 화면이 옛 파일과 섞이지 않는다.
const V = "kumiki-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png",
  "./data.js", "./sounds.js", "./anki.js",
  "./vendor/sql-wasm.js", "./vendor/sql-wasm.wasm", "./vendor/jszip.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kumiki-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.open(V).then(c => c.match(e.request, { ignoreSearch: true }));
  const net = fetch(e.request, { cache: "no-cache" }).then(async r => { if (r.ok) (await caches.open(V)).put(e.request, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  const late = new Promise(res => setTimeout(async () => { const r = await saved(); if (r) res(r); }, 4000));
  e.respondWith(Promise.race([net, late]).catch(async () => (await saved()) || Response.error()));
});
