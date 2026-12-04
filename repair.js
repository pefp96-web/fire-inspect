(function(){
/* 4단계 보수 관리. 점검 기록(rec)의 X 항목을 보수 작업 목록으로 보여 주고
   rec.rep[점검번호] = {st:'미조치'|'조치중'|'완료', m:조치 내용, s:조치 시작일, d:조치일(완료일), after:[사진 id]} 로 같은 기록에 저장.
   보수 후 사진은 photos 저장소에 kind:'after' 로 넣는다(보수 전 사진 = 점검 때 rec.res[점검번호].photos).
   상태는 직접 누른 값만 저장한다. 자동 완료·자동 양호 없음. */
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var EQ={}; INSP_EQ.forEach(function(e){EQ[e.k]=e;});
var TYPE={act:'작동점검',comp:'종합점검'};
var ST=['미조치','조치중','완료'];
var SVG={cam:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  del:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  s0:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>',
  s1:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/></svg>',
  s2:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>'};

/* ---------- IndexedDB(2·3단계와 같은 저장소, 버전 1 그대로) ---------- */
var dbp=null;
function db(){ if(dbp) return dbp; dbp=new Promise(function(res,rej){ var r=indexedDB.open('fire-inspect',1);
  r.onupgradeneeded=function(){ var d=r.result; if(!d.objectStoreNames.contains('records')) d.createObjectStore('records',{keyPath:'id'});
    if(!d.objectStoreNames.contains('photos')){ var p=d.createObjectStore('photos',{keyPath:'id'}); p.createIndex('rec','rec'); } };
  r.onsuccess=function(){res(r.result);}; r.onerror=function(){rej(r.error);}; }); return dbp; }
function tx(store,mode,fn){ return db().then(function(d){ return new Promise(function(res,rej){ var t=d.transaction(store,mode), s=t.objectStore(store), out=fn(s);
  t.oncomplete=function(){res(out&&out.result!==undefined?out.result:out);}; t.onerror=function(){rej(t.error);}; }); }); }
function allRecs(){ return tx('records','readonly',function(s){return s.getAll();}); }
function getRec(id){ return tx('records','readonly',function(s){return s.get(id);}); }
function putRec(r){ return tx('records','readwrite',function(s){s.put(r);}); }
function putPhoto(p){ return tx('photos','readwrite',function(s){s.put(p);}); }
function getPhoto(id){ return tx('photos','readonly',function(s){return s.get(id);}); }
function delPhoto(id){ return tx('photos','readwrite',function(s){s.delete(id);}); }

function defsOf(rec){ var out=[]; rec.eq.forEach(function(k){ EQ[k].units.forEach(function(u){ u.i.forEach(function(it){ if(rec.type==='act'&&it[2]===1) return;
  var r=rec.res[it[0]]; if(r&&r.v==='X') out.push({k:k,c:it[0],t:it[1],note:r.note||'',ph:r.photos||[]}); }); }); }); return out; }
function repOf(rec,c){ rec.rep=rec.rep||{}; return rec.rep[c]||{}; }
function stOf(rec,c){ var p=(rec.rep||{})[c]; return p&&p.st?p.st:'미조치'; }

var recs=[], cur=null, saveT=null, urls=[];
function save(){ cur.updated=new Date().toISOString(); $('saveState').textContent='저장 중…'; clearTimeout(saveT);
  saveT=setTimeout(function(){ putRec(cur).then(function(){ $('saveState').textContent='기기에 저장됨 '+new Date().toLocaleTimeString('ko-KR'); }); },250); }

function updProg(){
  var defs=defsOf(cur), n={미조치:0,조치중:0,완료:0}; defs.forEach(function(d){ n[stOf(cur,d.c)]++; });
  var pct=defs.length?Math.round(n.완료/defs.length*100):0;
  $('progBar').style.width=pct+'%';
  $('prog').innerHTML='완료 <strong>'+n.완료+' / '+defs.length+'</strong> ('+pct+'%) · 조치중 <strong>'+n.조치중+'</strong> · 미조치 <strong class="'+(n.미조치?'bad':'')+'">'+n.미조치+'</strong>';
}
function thumb(id,alt,delBtn){ return getPhoto(id).then(function(p){ if(!p) return ''; var u=URL.createObjectURL(p.blob); urls.push(u);
  return '<figure><img alt="'+esc(alt)+'" src="'+u+'">'+(delBtn?'<button type="button" class="btn btn-danger btn-sm" data-delp="'+esc(id)+'">'+SVG.del+'사진 삭제</button>':'')+'</figure>'; }); }
function renderAfter(li){
  var c=li.dataset.c, ids=repOf(cur,c).after||[], box=li.querySelector('.after');
  Promise.all(ids.map(function(id,i){ return thumb(id,c+' 보수 후 사진 '+(i+1),true); })).then(function(a){ box.innerHTML=a.join('')||'<p class="muted small">보수 후 사진 없음</p>'; });
}
function paint(li){
  var c=li.dataset.c, p=repOf(cur,c), st=p.st||'미조치';
  li.querySelectorAll('.st-b').forEach(function(b){ b.setAttribute('aria-pressed',b.dataset.st===st?'true':'false'); });
  li.dataset.st=st; li.querySelector('.rep-st').textContent=st;
  var w=li.querySelector('.rep-warn'); w.hidden=!(st==='완료'&&!p.d); 
}
function render(){
  urls.forEach(function(u){URL.revokeObjectURL(u);}); urls=[];
  if(!cur){ $('secList').hidden=true; return; }
  var defs=defsOf(cur); $('secList').hidden=false;
  $('btnDone').href='report.html?r='+encodeURIComponent(cur.id)+'#f11';
  $('repList').innerHTML=defs.map(function(d,i){ var p=repOf(cur,d.c), id='rp'+i;
    return '<li class="card rep" data-c="'+esc(d.c)+'">'+
      '<div class="row-between"><h3 class="rep-h">'+(i+1)+'. '+esc(EQ[d.k].name)+' <span class="it-no">점검번호 '+esc(d.c)+'</span></h3><span class="rep-st tag"></span></div>'+
      '<p class="rep-t">'+esc(d.t)+'</p>'+
      '<p class="small"><strong>불량 내용:</strong> '+(d.note?esc(d.note):'<span class="mi-t">미입력</span>')+'</p>'+
      '<div class="seg" role="group" aria-label="'+esc(d.c)+' 보수 상태">'+ST.map(function(s,j){ return '<button type="button" class="seg-b st-b st-'+j+'" data-st="'+s+'" aria-pressed="false">'+SVG['s'+j]+esc(s)+'</button>'; }).join('')+'</div>'+
      '<p class="err rep-warn" hidden>완료로 바꿨지만 조치일이 비어 있습니다. 보고서에는 \'미입력\'으로 나옵니다.</p>'+
      '<div class="field rep-f"><label for="'+id+'m">조치 내용</label><textarea id="'+id+'m" data-f="m" rows="2" placeholder="예: 감지기 교체, 제어반 퓨즈 교체 후 작동 확인">'+esc(p.m||'')+'</textarea></div>'+
      '<div class="grid rep-f"><div class="field"><label for="'+id+'s">조치 시작일(선택)</label><input id="'+id+'s" data-f="s" type="date" value="'+esc(p.s||'')+'"></div>'+
      '<div class="field"><label for="'+id+'d">조치일(완료일)</label><input id="'+id+'d" data-f="d" type="date" value="'+esc(p.d||'')+'"></div></div>'+
      '<div class="ba"><div><h4>보수 전 사진 <span class="muted small">(점검 때 사진)</span></h4><div class="thumbs before"></div></div>'+
      '<div><h4>보수 후 사진</h4><div class="thumbs after"></div><div class="btn-row"><label class="btn" for="'+id+'p">'+SVG.cam+'보수 후 사진 추가</label><input type="file" id="'+id+'p" class="sr-only a-in" accept="image/*" capture="environment"></div></div></div>'+
      '</li>'; }).join('');
  $('repList').querySelectorAll('.rep').forEach(function(li,i){ var d=defs[i]; paint(li); renderAfter(li);
    Promise.all(d.ph.map(function(id,j){ return thumb(id,d.c+' 보수 전 사진 '+(j+1),false); })).then(function(a){ li.querySelector('.before').innerHTML=a.join('')||'<p class="muted small">점검 때 찍은 사진 없음</p>'; }); });
  updProg(); $('saveState').textContent='기기에 저장됨';
}
$('repList').addEventListener('click',function(e){
  var b=e.target.closest('.st-b');
  if(b){ var li=b.closest('.rep'), c=li.dataset.c; cur.rep=cur.rep||{}; var p=cur.rep[c]||{}; p.st=b.dataset.st; cur.rep[c]=p; paint(li); updProg(); save(); return; }
  var dp=e.target.closest('[data-delp]');
  if(dp&&confirm('이 보수 후 사진을 삭제할까요?')){ var li2=dp.closest('.rep'), p2=repOf(cur,li2.dataset.c); p2.after=(p2.after||[]).filter(function(x){return x!==dp.dataset.delp;}); cur.rep[li2.dataset.c]=p2; delPhoto(dp.dataset.delp); save(); renderAfter(li2); }
});
$('repList').addEventListener('input',function(e){ var f=e.target.dataset.f; if(!f) return; var li=e.target.closest('.rep'), c=li.dataset.c;
  cur.rep=cur.rep||{}; var p=cur.rep[c]||{}; p[f]=e.target.value; cur.rep[c]=p; paint(li); save(); });
$('repList').addEventListener('change',function(e){
  if(!e.target.classList.contains('a-in')) return; var f=e.target.files[0], li=e.target.closest('.rep'), c=li.dataset.c; if(!f) return;
  $('saveState').textContent='사진 줄이는 중…';
  shrink(f).then(function(blob){ var id='a'+Date.now()+Math.random().toString(36).slice(2,6);
    return putPhoto({id:id,rec:cur.id,code:c,kind:'after',blob:blob,at:new Date().toISOString()}).then(function(){ cur.rep=cur.rep||{}; var p=cur.rep[c]||{}; (p.after=p.after||[]).push(id); cur.rep[c]=p; save(); renderAfter(li); });
  }).catch(function(){ $('saveState').textContent='사진을 읽지 못했습니다. 다시 찍어 주세요.'; });
  e.target.value='';
});
function shrink(file){ return new Promise(function(res,rej){ var img=new Image(), u=URL.createObjectURL(file);
  img.onload=function(){ var M=1280, w=img.naturalWidth, h=img.naturalHeight, s=Math.min(1,M/Math.max(w,h)); var cv=document.createElement('canvas'); cv.width=Math.round(w*s); cv.height=Math.round(h*s);
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); URL.revokeObjectURL(u); cv.toBlob(function(b){ b?res(b):rej(); },'image/jpeg',0.7); };
  img.onerror=function(){URL.revokeObjectURL(u); rej();}; img.src=u; }); }

function pick(id){ clearTimeout(saveT); getRec(id).then(function(r){ cur=r||null; render(); }); }
allRecs().then(function(list){
  recs=(list||[]).filter(function(r){ return defsOf(r).length>0; }).sort(function(a,b){return (b.updated||'').localeCompare(a.updated||'');});
  $('noRec').hidden=recs.length>0;
  $('p_rec').innerHTML=recs.map(function(r){ var d=defsOf(r), n=d.filter(function(x){return stOf(r,x.c)==='완료';}).length;
    return '<option value="'+esc(r.id)+'">'+esc(r.bname)+' · '+esc(r.date)+' · '+TYPE[r.type]+' · 완료 '+n+'/'+d.length+'</option>'; }).join('');
  var q=new URLSearchParams(location.search).get('r'); if(q&&recs.some(function(r){return r.id===q;})) $('p_rec').value=q;
  if(recs.length) pick($('p_rec').value);
});
$('p_rec').addEventListener('change',function(){ if(cur){ clearTimeout(saveT); putRec(cur); } pick(this.value); });
window.addEventListener('pagehide',function(){ if(cur&&saveT){ clearTimeout(saveT); putRec(cur); } });
})();
