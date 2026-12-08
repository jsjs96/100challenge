const CACHE = 'sky-v1';
const SHELL = ['./', 'index.html', 'sky.js', 'manifest.json', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
// 화면을 그리는 데 꼭 필요한 외부 파일(글꼴·폭죽·Firebase 라이브러리)도 저장해둠 → 오프라인에서도 화면이 깨지지 않음
// 동기화(firestore.googleapis.com)와 알림(ntfy.sh)은 저장하지 않음
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'];

self.addEventListener('install', e => {
  // 파일 하나가 없어도(예: icon.svg 빠짐) 설치가 통째로 실패하지 않도록 하나씩 저장
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 항상 최신본을 먼저 받고, 오프라인일 때만 저장본 사용
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin && !CDN.includes(u.hostname)) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
      return r;
    }).catch(() => caches.match(e.request))
  );
});

// 예약 알림 (GitHub Actions → Firebase Cloud Messaging → 이 폰)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  const m = d.data || d.notification || d;
  e.waitUntil(self.registration.showNotification(m.title || '우리 하늘', {
    body: m.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: m.tag || 'squat-remind', renotify: true
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : clients.openWindow('./')));
});
