(function(){
var BKEY='fire-inspect-buildings-v1';
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function blds(){try{return JSON.parse(localStorage.getItem(BKEY))||[];}catch(e){return [];}}
function useName(u){var x=(typeof USES!=='undefined'?USES:[]).filter(function(a){return a[0]===u;})[0];return x?x[1]:'';}
var EQ={}; INSP_EQ.forEach(function(e){EQ[e.k]=e;});
var SVG={ok:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>',
  ng:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  na:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  cam:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  del:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  doc:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8"/></svg>',
  go:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'};

/* ---------- IndexedDB ---------- */
var dbp=null;
function db(){ if(dbp) return dbp; dbp=new Promise(function(res,rej){ var r=indexedDB.open('fire-inspect',1);
  r.onupgradeneeded=function(){ var d=r.result; if(!d.objectStoreNames.contains('records')) d.createObjectStore('records',{keyPath:'id'});
    if(!d.objectStoreNames.contains('photos')){ var p=d.createObjectStore('photos',{keyPath:'id'}); p.createIndex('rec','rec'); } };
  r.onsuccess=function(){res(r.result);}; r.onerror=function(){rej(r.error);}; }); return dbp; }
function tx(store,mode,fn){ return db().then(function(d){ return new Promise(function(res,rej){ var t=d.transaction(store,mode), s=t.objectStore(store), out=fn(s);
  t.oncomplete=function(){res(out&&out.result!==undefined?out.result:out);}; t.onerror=function(){rej(t.error);}; }); }); }
function allRecs(){ return tx('records','readonly',function(s){return s.getAll();}); }
function putRec(r){ return tx('records','readwrite',function(s){s.put(r);}); }
function getRec(id){ return tx('records','readonly',function(s){return s.get(id);}); }
function delRec(id){ return db().then(function(d){ return new Promise(function(res,rej){ var t=d.transaction(['records','photos'],'readwrite');
  t.objectStore('records').delete(id); var ix=t.objectStore('photos').index('rec').openCursor(IDBKeyRange.only(id));
  ix.onsuccess=function(){var c=ix.result; if(c){c.delete(); c.continue();}}; t.oncomplete=res; t.onerror=function(){rej(t.error);}; }); }); }
function putPhoto(p){ return tx('photos','readwrite',function(s){s.put(p);}); }
function getPhoto(id){ return tx('photos','readonly',function(s){return s.get(id);}); }
function delPhoto(id){ return tx('photos','readwrite',function(s){s.delete(id);}); }

/* ---------- 항목 목록 ---------- */
function itemsOf(k,type){ var out=[]; EQ[k].units.forEach(function(u){ u.i.forEach(function(it){ if(type==='act'&&it[2]===1) return; out.push(it[0]); }); }); return out; }
function stat(rec,k){ var ids=itemsOf(k,rec.type), n=0, x=0; ids.forEach(function(c){var r=rec.res[c]; if(r&&r.v){n++; if(r.v==='X') x++;}}); return {n:n,t:ids.length,x:x}; }
function statAll(rec){ var a={n:0,t:0,x:0}; rec.eq.forEach(function(k){var s=stat(rec,k);a.n+=s.n;a.t+=s.t;a.x+=s.x;}); return a; }
var TYPE={act:'작동점검',comp:'종합점검'};

/* ---------- 출처 ---------- */
$('srcList').innerHTML='<li>'+esc(INSP_SRC.name)+' ['+esc(INSP_SRC.form)+'] ['+esc(INSP_SRC.no)+', 시행 '+esc(INSP_SRC.ef)+']</li><li>법제처 국가법령정보센터(law.go.kr) 행정규칙 별지 원문 대조일: '+esc(INSP_SRC.checked)+' · 수록 항목 '+INSP_SRC.count.toLocaleString()+'개(32개 설비)</li><li>● 표시 항목은 원문대로 종합점검에만 해당합니다. 작동점검을 고르면 빼고 보여 줍니다.</li>';

/* ---------- 시작 화면 ---------- */
function fillStart(){
  var list=blds(), sel=$('s_bld');
  $('noBld').hidden=list.length>0;
  sel.innerHTML=list.map(function(b){return '<option value="'+esc(b.id)+'">'+esc(b.name)+' · '+esc(useName(b.use))+'</option>';}).join('');
  if(!$('s_date').value) $('s_date').value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  fillEq();
}
function fillEq(){
  var b=blds().filter(function(x){return x.id===$('s_bld').value;})[0], own=(b&&b.owned)||[];
  $('s_eq').innerHTML=INSP_EQ.map(function(e){ return '<label class="check"><input type="checkbox" value="'+e.k+'"'+(own.indexOf(e.k)>=0?' checked':'')+'> '+esc(e.name)+' <span class="muted small">('+e.units.reduce(function(a,u){return a+u.i.length;},0)+')</span></label>'; }).join('');
}
$('s_bld').addEventListener('change',fillEq);
$('startForm').addEventListener('submit',function(ev){
  ev.preventDefault();
  var b=blds().filter(function(x){return x.id===$('s_bld').value;})[0]; if(!b){ $('noBld').hidden=false; return; }
  var eq=[].slice.call(document.querySelectorAll('#s_eq input:checked')).map(function(i){return i.value;});
  $('e_eq').hidden=eq.length>0; if(!eq.length) return;
  var rec={id:'r'+Date.now(),bid:b.id,bname:b.name,buse:b.use,type:document.querySelector('input[name=s_type]:checked').value,date:$('s_date').value,who:$('s_who').value.trim(),eq:eq,res:{},created:new Date().toISOString()};
  rec.updated=rec.created;
  putRec(rec).then(function(){ openRun(rec); });
});

/* ---------- 기록 목록 ---------- */
function renderRecs(){
  allRecs().then(function(list){
    list.sort(function(a,b){return (b.updated||'').localeCompare(a.updated||'');});
    $('recEmpty').hidden=list.length>0;
    $('recList').innerHTML=list.map(function(r){ var s=statAll(r);
      return '<li><div class="rec-info"><strong>'+esc(r.bname)+'</strong><span class="small">'+esc(r.date)+' · '+TYPE[r.type]+' · 입력 '+s.n+'/'+s.t+' · <span class="'+(s.x?'bad':'')+'">불량 '+s.x+'</span></span></div>'+
        '<div class="rec-btns"><button type="button" class="btn btn-primary" data-open="'+r.id+'">'+SVG.go+'이어 하기</button><a class="btn" href="report.html?r='+encodeURIComponent(r.id)+'">'+SVG.doc+'보고서</a><button type="button" class="btn btn-danger" data-del="'+r.id+'" aria-label="'+esc(r.bname)+' '+esc(r.date)+' 기록 삭제">'+SVG.del+'삭제</button></div></li>'; }).join('');
  });
}
$('recList').addEventListener('click',function(e){
  var o=e.target.closest('[data-open]'), d=e.target.closest('[data-del]');
  if(o) getRec(o.dataset.open).then(function(r){ if(r) openRun(r); });
  if(d && confirm('이 점검 기록과 사진을 삭제할까요? 되돌릴 수 없습니다.')) delRec(d.dataset.del).then(renderRecs);
});

/* ---------- 점검 화면 ---------- */
var cur=null, saveT=null;
function save(){ cur.updated=new Date().toISOString(); $('saveState').textContent='저장 중…'; clearTimeout(saveT);
  saveT=setTimeout(function(){ putRec(cur).then(function(){ $('saveState').textContent='기기에 저장됨 '+new Date().toLocaleTimeString('ko-KR'); }); },250); }
function openRun(rec){
  cur=rec; $('secHome').hidden=true; $('startForm').hidden=true; $('secRun').hidden=false;
  $('runInfo').innerHTML='<strong>'+esc(rec.bname)+'</strong> · '+esc(useName(rec.buse))+' · '+TYPE[rec.type]+' · 점검일 '+esc(rec.date)+(rec.who?' · '+esc(rec.who):'');
  $('eqChips').innerHTML=rec.eq.map(function(k){return '<a class="chip" href="#eq-'+k+'" data-k="'+k+'">'+esc(EQ[k].name)+' <span id="chip-'+k+'"></span></a>';}).join('');
  $('eqWrap').innerHTML=rec.eq.map(function(k,ix){ return '<details class="card eq" id="eq-'+k+'" data-k="'+k+'"'+(ix===0?' open':'')+'><summary><span class="eq-name">'+esc(EQ[k].name)+'</span><span class="eq-st" id="st-'+k+'"></span></summary><div class="eq-body"></div></details>'; }).join('');
  rec.eq.forEach(function(k,ix){ if(ix===0) fillEqBody(k); });
  updProg(); $('saveState').textContent='기기에 저장됨'; $('btnReport').href='report.html?r='+encodeURIComponent(rec.id); window.scrollTo(0,0);
}
function fillEqBody(k){
  var el=document.querySelector('#eq-'+k+' .eq-body'); if(el.dataset.done) return; el.dataset.done=1;
  var h='';
  EQ[k].units.forEach(function(u){
    var its=u.i.filter(function(it){return !(cur.type==='act'&&it[2]===1);}); if(!its.length) return;
    h+='<div class="unit"><div class="row-between unit-h"><h3>'+esc(u.c)+'. '+esc(u.n)+'</h3><button type="button" class="btn btn-sm" data-na-unit="'+esc(u.c)+'">미입력 항목 해당없음</button></div><ul class="items">';
    var lastSub='';
    its.forEach(function(it){ if(it[3]&&it[3]!==lastSub){ h+='<li class="sub">'+esc(it[3])+'</li>'; lastSub=it[3]; } h+=itemHtml(k,it); });
    h+='</ul></div>';
  });
  el.innerHTML=h;
  el.querySelectorAll('.it').forEach(function(li){ paintItem(li); });
}
function itemHtml(k,it){
  var c=it[0];
  return '<li class="it" data-c="'+c+'" data-k="'+k+'"><div class="it-h"><span class="it-no">'+c+'</span>'+(it[2]===1?'<span class="tag t-chk">● 종합</span>':'')+'<span class="it-st"></span></div><p class="it-t" id="t-'+c+'">'+esc(it[1])+'</p>'+
    '<div class="seg" role="group" aria-labelledby="t-'+c+'"><button type="button" class="seg-b v-o" data-v="O" aria-pressed="false">'+SVG.ok+'O 양호</button><button type="button" class="seg-b v-x" data-v="X" aria-pressed="false">'+SVG.ng+'X 불량</button><button type="button" class="seg-b v-na" data-v="NA" aria-pressed="false">'+SVG.na+'해당없음</button></div>'+
    '<div class="defect" hidden><label for="d-'+c+'">불량 내용</label><input type="text" id="d-'+c+'" class="d-note" list="dlDefect" placeholder="눌러서 자주 쓰는 문구 고르기 또는 직접 입력">'+
    '<div class="btn-row"><label class="btn" for="p-'+c+'">'+SVG.cam+'사진 찍기</label><input type="file" id="p-'+c+'" class="sr-only p-in" accept="image/*" capture="environment"></div><div class="thumbs"></div></div></li>';
}
function paintItem(li){
  var c=li.dataset.c, r=cur.res[c]||{}, v=r.v||'';
  li.querySelectorAll('.seg-b').forEach(function(b){ b.setAttribute('aria-pressed',b.dataset.v===v?'true':'false'); });
  li.querySelector('.it-st').textContent=v?'':'미입력'; li.classList.toggle('is-x',v==='X'); li.classList.toggle('is-empty',!v);
  var d=li.querySelector('.defect'); d.hidden=v!=='X';
  if(v==='X'){ var inp=li.querySelector('.d-note'); if(document.activeElement!==inp) inp.value=r.note||''; renderThumbs(li); }
}
function renderThumbs(li){
  var c=li.dataset.c, r=cur.res[c]||{}, box=li.querySelector('.thumbs'), ids=r.photos||[];
  box.innerHTML=''; ids.forEach(function(id,ix){ getPhoto(id).then(function(p){ if(!p) return; var u=URL.createObjectURL(p.blob);
    var f=document.createElement('figure'); f.innerHTML='<img alt="'+c+' 불량 사진 '+(ix+1)+'" src="'+u+'"><button type="button" class="btn btn-danger btn-sm" data-delp="'+id+'">'+SVG.del+'사진 삭제</button>'; box.appendChild(f); }); });
}
function updProg(){
  var a=statAll(cur), pct=a.t?Math.round(a.n/a.t*100):0;
  $('progBar').style.width=pct+'%';
  $('runProg').innerHTML='전체 입력 <strong>'+a.n+' / '+a.t+'</strong> ('+pct+'%) · 불량 <strong class="'+(a.x?'bad':'')+'">'+a.x+'</strong>';
  cur.eq.forEach(function(k){ var s=stat(cur,k), t=s.n+'/'+s.t+(s.x?' · 불량 '+s.x:''); var e=$('st-'+k); if(e){ e.textContent=t; e.className='eq-st'+(s.x?' bad':(s.n===s.t?' done':'')); } var ch=$('chip-'+k); if(ch) ch.textContent=t; });
}
$('eqWrap').addEventListener('toggle',function(e){ if(e.target.open) fillEqBody(e.target.dataset.k); },true);
$('eqChips').addEventListener('click',function(e){ var a=e.target.closest('[data-k]'); if(!a) return; var d=$('eq-'+a.dataset.k); d.open=true; fillEqBody(a.dataset.k); });
$('eqWrap').addEventListener('click',function(e){
  var b=e.target.closest('.seg-b');
  if(b){ var li=b.closest('.it'), c=li.dataset.c, r=cur.res[c]||{}; r.v=(r.v===b.dataset.v)?'':b.dataset.v; if(!r.v&&!r.note&&!(r.photos&&r.photos.length)) delete cur.res[c]; else cur.res[c]=r;
    paintItem(li); updProg(); save(); if(r.v==='X') li.querySelector('.d-note').focus(); return; }
  var u=e.target.closest('[data-na-unit]');
  if(u){ var ul=u.closest('.unit'), n=0; ul.querySelectorAll('.it').forEach(function(li){ var c=li.dataset.c; if(!cur.res[c]||!cur.res[c].v){ cur.res[c]=cur.res[c]||{}; cur.res[c].v='NA'; n++; paintItem(li);} });
    updProg(); save(); $('saveState').textContent=n+'개 항목을 해당없음으로 저장'; return; }
  var dp=e.target.closest('[data-delp]');
  if(dp&&confirm('이 사진을 삭제할까요?')){ var li2=dp.closest('.it'), r2=cur.res[li2.dataset.c]; r2.photos=(r2.photos||[]).filter(function(x){return x!==dp.dataset.delp;}); delPhoto(dp.dataset.delp); save(); renderThumbs(li2); }
});
$('eqWrap').addEventListener('input',function(e){ if(!e.target.classList.contains('d-note')) return; var c=e.target.closest('.it').dataset.c; cur.res[c]=cur.res[c]||{}; cur.res[c].note=e.target.value; save(); });
$('eqWrap').addEventListener('focusin',function(e){ if(!e.target.classList.contains('d-note')) return; var k=e.target.closest('.it').dataset.k;
  var list=(INSP_DEFECTS[k]||[]).concat(INSP_DEFECTS._common); $('dlDefect').innerHTML=list.map(function(s){return '<option value="'+esc(s)+'">';}).join(''); });
$('eqWrap').addEventListener('change',function(e){
  if(!e.target.classList.contains('p-in')) return; var f=e.target.files[0], li=e.target.closest('.it'), c=li.dataset.c; if(!f) return;
  $('saveState').textContent='사진 줄이는 중…';
  shrink(f).then(function(blob){ var id='p'+Date.now()+Math.random().toString(36).slice(2,6);
    return putPhoto({id:id,rec:cur.id,code:c,blob:blob,at:new Date().toISOString()}).then(function(){ cur.res[c]=cur.res[c]||{}; (cur.res[c].photos=cur.res[c].photos||[]).push(id); save(); renderThumbs(li); });
  }).catch(function(){ $('saveState').textContent='사진을 읽지 못했습니다. 다시 찍어 주세요.'; });
  e.target.value='';
});
function shrink(file){ return new Promise(function(res,rej){ var img=new Image(), u=URL.createObjectURL(file);
  img.onload=function(){ var M=1280, w=img.naturalWidth, h=img.naturalHeight, s=Math.min(1,M/Math.max(w,h)); var cv=document.createElement('canvas'); cv.width=Math.round(w*s); cv.height=Math.round(h*s);
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); URL.revokeObjectURL(u); cv.toBlob(function(b){ b?res(b):rej(); },'image/jpeg',0.7); };
  img.onerror=function(){URL.revokeObjectURL(u); rej();}; img.src=u; }); }
$('btnClose').addEventListener('click',function(){ clearTimeout(saveT); putRec(cur).then(function(){ cur=null; $('secRun').hidden=true; $('secHome').hidden=false; $('startForm').hidden=false; renderRecs(); window.scrollTo(0,0); }); });
$('btnExportRec').addEventListener('click',function(){
  var rows=[]; cur.eq.forEach(function(k){ EQ[k].units.forEach(function(u){ u.i.forEach(function(it){ if(cur.type==='act'&&it[2]===1) return; var r=cur.res[it[0]]||{};
    rows.push({설비:EQ[k].name,점검번호:it[0],점검항목:it[1],결과:r.v==='O'?'O':r.v==='X'?'X':r.v==='NA'?'/':'미입력',불량내용:r.note||'',사진수:(r.photos||[]).length}); }); }); });
  var blob=new Blob([JSON.stringify({app:'fire-inspect',kind:'inspection',version:1,source:INSP_SRC,building:cur.bname,type:TYPE[cur.type],date:cur.date,exported:new Date().toISOString(),items:rows},null,2)],{type:'application/json'});
  var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='소방점검_'+cur.bname+'_'+cur.date+'.json'; a.click(); setTimeout(function(){URL.revokeObjectURL(a.href);},1000);
});

fillStart(); renderRecs();
var q=new URLSearchParams(location.search).get('b'); if(q){ $('s_bld').value=q; fillEq(); }
})();
