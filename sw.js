/* 오프라인용 서비스워커: 지하 기계실처럼 인터넷이 끊겨도 1~4단계 화면이 열리게 한다.
   화면·스크립트는 '인터넷 먼저, 안 되면 저장본', 글꼴 같은 외부 파일은 '저장본 먼저'. */
var CACHE='fi-v7';
var CORE=['./','index.html','inspect.html','report.html','repair.html','app.css?v=4','report.css?v=7',
  'rules.js','app.js?v=3','inspect-data.js?v=2','inspect.js?v=5','report.js?v=6','repair.js?v=1',
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(CORE.map(function(u){ return c.add(new Request(u,{cache:'reload'})).catch(function(){}); }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);})); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch',function(e){
  var req=e.request; if(req.method!=='GET') return;
  var url=new URL(req.url), same=url.origin===self.location.origin;
  if(same){
    e.respondWith(fetch(req).then(function(res){
      if(res&&res.ok){ var cp=res.clone(); caches.open(CACHE).then(function(c){ c.put(req,cp); }); }
      return res;
    }).catch(function(){
      return caches.match(req).then(function(m){ return m||caches.match(req,{ignoreSearch:true}); }).then(function(m){
        return m||(req.mode==='navigate'?caches.match('index.html'):undefined)||Response.error(); });
    }));
  } else {
    e.respondWith(caches.match(req).then(function(m){ return m||fetch(req).then(function(res){
      if(res&&(res.ok||res.type==='opaque')){ var cp=res.clone(); caches.open(CACHE).then(function(c){ c.put(req,cp); }); }
      return res; }); }));
  }
});
