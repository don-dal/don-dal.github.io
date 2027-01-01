/* 돈되는달력 service worker — network-first pass-through.
   캐시를 저장하지 않아 업데이트가 항상 바로 반영됩니다. */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  // 같은 출처(same-origin)만 다룬다 — 외부 폰트·통계 요청은 건드리지 않는다.
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req).catch(function () {
      if (req.mode === 'navigate') {
        return new Response(
          '<!doctype html><html lang="ko"><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<title>오프라인</title>' +
          '<p style="font-family:sans-serif;padding:24px;line-height:1.7">' +
          '인터넷에 연결되어 있지 않아요. 연결 후 다시 열어 주세요.</p></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
      return new Response('', { status: 503 });
    })
  );
});
