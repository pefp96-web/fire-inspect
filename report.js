(function(){
/* 3단계 보고서 초안. 서식 근거:
   - 소방시설 설치 및 관리에 관한 법률 시행규칙 별지 제9호서식(법제처 첨부 flSeq=121925859, 8쪽) 칸 구성
   - 소방시설 자체점검사항 등에 관한 고시 별지 제4호서식 점검표(점검번호·항목)
   입력하지 않은 값은 모두 '미입력'. 자동으로 양호를 채우지 않는다. */
var BKEY='fire-inspect-buildings-v1', PKEY='fiPro', SALT='fi26|';
var PRO_HASH=["aab71a50cb86f5f76d8387f34fd6d7ddd291519a87135f3d839034362e39cc21","0734c4bdb02c5ce4a7934e9b2cb24709d45c013af2d60b17268a8824bd4e7373","f6f29f9198eb61becd97159fbf53bcbffbfb7100a8eeaf6f81e3c051e63f98bb","cd7ea9570f0f3237600e6beac53ca1bf8cdb2b422cfc587ce2c902466594a1e3","ada8443c2f54b7cb186af33e96cc5bd39a5c4a394734c81b88fb72c5f26b93ba","31ad63d29e6ab042f61c635a7765a93decc4c497e35f58773ff85ad5540551f9","c0cd6c40d573513a7f83f247b96120ca2e47969f2dc94cc3b60f6c921cbfd7f2","d237730093562ebd52ac5971a00ad8c027870c77421a3d781ba9261429406f41","8ed24116de36c1e4cf420723c3f374ec0d7b1e97851ac837724b041fdc16992a","e90f7d33b75f90a56e48f22ac0df8f647d1bbfca05fccee4373b989211d656e2","62bd4370757cc072c06373c0fec8535b3450d30a946d4db3d199bbf51ba8d461","c8a94aa170f5b7763f9de85564fbb7e71bdffd6eeb44267a55e4a5b64af62355","7126310a414863c12ac92c254c2e79e0853e560c0a075e2ed4403998299b6d71","997e6e2faecdb07b69b3424e8b691d8b82c45c580a1de7fd5ec89af525714d43","7feb6e2da178559cb9bfbb60a12665e72a1bc748bbf83bbf418fe813dbd6291d","d2728eaae969f4bd0f6b7f138caa74a1f71585def9c51b26d3d4e8cd083f859a","aa6300771411119d168e4162b3fbeee2d8ede46813452af4e91b3b1b6fd84278","3f8168d5f4a3969fe74f8c3fe0362f18ce529862936c2502454a46205dbfeb83","d1e3c5a10ca993a0052330c72431cba1cf904ff845bf066f7705c3025597536b","7fc8b00e55bb2bb193b831bcb02ed5106ff3012ffa7b1a786944a81084a3ab7a","c830f2e0d9246e966efb8d3e808027b226f2c4d7229265d680cf9c02cfed8cd1","ceff2c6488bd02ce87a9656a1e6fe7a81ff14c01ddcb439df66021dce3080a98","50d465016988f9133bfece15454653f2979dc9a343189d12776f8a5e7591e517","b4c0b866df6e8422696af10abb01288b942d45fc48306895e7c097c103ea1b9e","1d3b982097c3105e94ce0f5ff1a410c1682b71d2c4660f92c6bde3196284d0b4","a4ab5ab6be8a7e8850dc48f40bfdad6e8dd539b2919044c5b210feee2d301a58","9601ee33d93846e9e55fe5ed9bdd795911cc4fe2f13714d96042b73fb55fcf05","2f306f500188dc0f6625a5e15262dcf0c0ea0a436216344754ebba040a2b56ee","2ed7ebe3bf859648e9fb8ea1a6f9e488f661792497496bd3c1f133497b666e24","2b4dd1dfa5c7f22324c687e39653088cc2a1762e6865b575f865cdb0d0996eec","8f74d556ec9b8b248e2cd960f9acc3fb3c09bcea4e1d3d07befef22b00282373"];
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function blds(){try{return JSON.parse(localStorage.getItem(BKEY))||[];}catch(e){return [];}}
function useName(u){var x=(typeof USES!=='undefined'?USES:[]).filter(function(a){return a[0]===u;})[0];return x?x[1]:'';}
var EQ={}; INSP_EQ.forEach(function(e){EQ[e.k]=e;});
var TYPE={act:'작동점검',comp:'종합점검'};
var MI='<span class="mi">미입력</span>';
function v(x){ return (x==null||x==='')?MI:esc(x); }
function box(on){ return on?'[√]':'[&nbsp;&nbsp;]'; }

/* ---------- IndexedDB(2단계와 같은 저장소) ---------- */
var dbp=null;
function db(){ if(dbp) return dbp; dbp=new Promise(function(res,rej){ var r=indexedDB.open('fire-inspect',1);
  r.onupgradeneeded=function(){ var d=r.result; if(!d.objectStoreNames.contains('records')) d.createObjectStore('records',{keyPath:'id'});
    if(!d.objectStoreNames.contains('photos')){ var p=d.createObjectStore('photos',{keyPath:'id'}); p.createIndex('rec','rec'); } };
  r.onsuccess=function(){res(r.result);}; r.onerror=function(){rej(r.error);}; }); return dbp; }
function get(store,key){ return db().then(function(d){ return new Promise(function(res,rej){ var q=d.transaction(store,'readonly').objectStore(store)[key===undefined?'getAll':'get'](key); q.onsuccess=function(){res(q.result);}; q.onerror=function(){rej(q.error);}; }); }); }

/* ---------- 설비 구분(별지 제9호서식 제8쪽 '불량 세부 사항' 구분) ---------- */
function group(code){ var n=parseInt(code,10);
  if(n<=13) return '소화설비'; if(n<=19) return '경보설비'; if(n<=22) return '피난구조설비'; if(n===23) return '소화용수설비';
  if(n<=30) return '소화활동설비'; if(n===31) return '기타'; return '안전시설등'; }
function itemsOf(rec,k){ var out=[]; EQ[k].units.forEach(function(u){ u.i.forEach(function(it){ if(rec.type==='act'&&it[2]===1) return; out.push({c:it[0],t:it[1],sub:it[3]||'',u:u.c+'. '+u.n}); }); }); return out; }
function mark(r){ return !r||!r.v?MI:r.v==='O'?'○':r.v==='X'?'<span class="bad">×</span>':'/'; }
function roll(rec,k){ var its=itemsOf(rec,k), x=0, m=0, o=0;
  its.forEach(function(it){ var r=rec.res[it.c]; if(!r||!r.v) m++; else if(r.v==='X') x++; else if(r.v==='O') o++; });
  if(x) return '<span class="bad">× (불량 '+x+')</span>'+(m?' · '+MI+' '+m:'');
  if(m) return MI+' '+m+'개 항목';
  return o?'○':'/'; }

/* ---------- 정식 이용 코드 ---------- */
var isPro=false;
function sha(s){ return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(function(b){ return [].map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2);}).join(''); }); }
function setPro(on){ isPro=on; $('proState').innerHTML=on?'<strong class="ok">정식 이용 중</strong> · 보고서에 체험본 표시가 들어가지 않습니다.':'무료 체험본 · 보고서 모든 쪽에 \'무료 체험본 · 안전관리자노트\' 표시가 들어갑니다.'; }
function checkCode(code){ code=(code||'').trim().toUpperCase(); if(!/^FI-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return Promise.resolve(false);
  return sha(SALT+code).then(function(h){ if(PRO_HASH.indexOf(h)>=0){ localStorage.setItem(PKEY,h); return true; } return false; }); }
setPro(PRO_HASH.indexOf(localStorage.getItem(PKEY)||'')>=0);
$('btnCode').addEventListener('click',function(){ checkCode($('r_code').value).then(function(ok){ $('e_code').hidden=ok; if(ok){ setPro(true); $('r_code').value=''; build(); } }); });
var qc=new URLSearchParams(location.search).get('code'); if(qc) checkCode(qc).then(function(ok){ if(ok){ setPro(true); build(); } });

/* ---------- 입력값(기기 저장) ---------- */
var recs=[], cur=null, urls=[];
function extraKey(){ return 'fi-rep-'+(cur?cur.id:''); }
function loadExtra(){ try{return JSON.parse(localStorage.getItem(extraKey()))||{};}catch(e){return {};} }
function saveExtra(){ var who=document.querySelector('input[name=r_who]:checked');
  localStorage.setItem(extraKey(),JSON.stringify({addr:$('r_addr').value,end:$('r_end').value,days:$('r_days').value,who:who?who.value:''})); }
function fillExtra(){ var x=loadExtra(); $('r_addr').value=x.addr||''; $('r_end').value=x.end||''; $('r_days').value=x.days||'';
  var w=document.querySelector('input[name=r_who][value="'+(x.who||'')+'"]'); if(w) w.checked=true; }

function defsOf(rec){ var defs=[]; rec.eq.forEach(function(k){ itemsOf(rec,k).forEach(function(it){ var r=rec.res[it.c]; if(r&&r.v==='X') defs.push({k:k,c:it.c,t:it.t,note:r.note||'',ph:r.photos||[]}); }); }); return defs; }

/* ---------- 이행계획서(시행규칙 별지 제10호서식) 입력값: 사용자가 직접 넣은 값만, 기기에만 저장 ---------- */
function planKey(){ return 'fi-plan-'+(cur?cur.id:''); }
function loadPlan(){ try{return JSON.parse(localStorage.getItem(planKey()))||{};}catch(e){return {};} }
function ymd(s){ var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||''); return m?m[1]+'. '+m[2]+'. '+m[3]+'.':''; }
function renderPlanForm(){
  var box=$('planList'); if(!box) return;
  if(!cur){ box.innerHTML=''; return; }
  var defs=defsOf(cur), P=loadPlan();
  if(!defs.length){ box.innerHTML='<p class="muted">이 점검 기록에는 불량(X) 항목이 없습니다. 2단계에서 X로 입력한 항목이 여기에 나옵니다.</p>'; return; }
  box.innerHTML=defs.map(function(d,i){ var p=P[d.c]||{}, id='pl'+i;
    return '<fieldset class="plan-it" data-c="'+esc(d.c)+'"><legend>'+(i+1)+'. '+esc(EQ[d.k].name)+' · 점검번호 '+esc(d.c)+'</legend>'+
      '<p class="small plan-def">불량 내용: '+(d.note?esc(d.note):'미입력 (항목: '+esc(d.t)+')')+'</p>'+
      '<div class="field"><label for="'+id+'m">이행 방법(이행조치 사항)</label><textarea id="'+id+'m" data-f="m" rows="2" placeholder="예: 감지기 교체, 배관 밸브 개방 정비">'+esc(p.m||'')+'</textarea></div>'+
      '<div class="grid plan-dates"><div class="field"><label for="'+id+'s">조치 시작일</label><input id="'+id+'s" data-f="s" type="date" value="'+esc(p.s||'')+'"></div>'+
      '<div class="field"><label for="'+id+'e">완료 예정일</label><input id="'+id+'e" data-f="e" type="date" value="'+esc(p.e||'')+'"></div></div>'+
      '<p class="err" data-err hidden>완료 예정일이 조치 시작일보다 빠릅니다.</p></fieldset>'; }).join('');
  checkPlanErr();
}
function checkPlanErr(){ document.querySelectorAll('.plan-it').forEach(function(fs){ var s=fs.querySelector('[data-f=s]').value, e=fs.querySelector('[data-f=e]').value; fs.querySelector('[data-err]').hidden=!(s&&e&&e<s); }); }
function planSheet(rec,b,x){
  var defs=defsOf(rec), P=loadPlan(), minS='', maxE='';
  var rows=defs.map(function(d){ var p=P[d.c]||{};
    if(p.s&&(!minS||p.s<minS)) minS=p.s; if(p.e&&(!maxE||p.e>maxE)) maxE=p.e;
    return '<tr><td>['+esc(EQ[d.k].name)+' · 점검번호 '+esc(d.c)+'] 불량: '+(d.note?esc(d.note):MI)+'<br>이행 방법: '+(p.m?esc(p.m):MI)+'</td>'+
      '<td class="pd">'+(p.s?esc(ymd(p.s)):MI)+' ~<br>'+(p.e?esc(ymd(p.e)):MI)+'</td></tr>'; }).join('');
  if(!defs.length) rows='<tr><td colspan="2">불량(×)으로 입력한 항목이 없습니다.</td></tr>';
  var allIn=defs.length&&defs.every(function(d){ var p=P[d.c]||{}; return p.s&&p.e; });
  var period;
  if(allIn&&minS&&maxE&&maxE>=minS){ var n=Math.round((Date.parse(maxE)-Date.parse(minS))/864e5), a=minS.split('-'), z=maxE.split('-');
    period=a[0]+' 년 '+a[1]+' 월 '+a[2]+' 일 ~ '+z[0]+' 년 '+z[1]+' 월 '+z[2]+' 일(총 '+n+' 일) <span class="muted small">← 위 일자에서 계산, 확인 후 고치세요</span>'; }
  else period=MI+' 년 월 일 ~ '+MI+' 년 월 일(총 &nbsp;&nbsp; 일) <span class="muted small">← 모든 행의 일자를 넣으면 채워집니다</span>';
  return sheet('소방시설등의 자체점검 결과 이행계획서','별지 제10호서식 구성',
    '<div class="draft">초안 · 관계인 확인·서명 전에는 제출하지 마세요.</div>'+
    '<p class="src">「소방시설 설치 및 관리에 관한 법률 시행규칙」 별지 제10호서식 칸 기준 · 이행 방법·일자는 입력한 값만 옮겼습니다</p>'+
    tw('<tr><th rowspan="3" class="c">특정소방<br>대상물</th><th>대상물 명칭(상호)</th><td>'+v(rec.bname)+'</td><th>대상물 구분(용도)</th><td>'+v(useName(rec.buse))+'</td></tr>'+
      '<tr><td colspan="2">관계인 (성명: <span class="blank"></span> 전화번호: <span class="blank"></span>)</td><td colspan="2">소방안전관리자 (성명: <span class="blank"></span> 전화번호: <span class="blank"></span>)</td></tr>'+
      '<tr><th>소재지</th><td colspan="3">'+v(x.addr)+'</td></tr>')+
    tw('<tr><th rowspan="'+((defs.length||1)+1)+'" class="c" style="width:4.5em">이행조치<br>계획사항</th><th>이행조치 사항</th><th class="pd">이행조치 일자</th></tr>'+rows)+
    '<p class="foot">서식 원문의 예) 칸: 소화펌프(가압송수장치 포함)·동력·감시 제어반 또는 소방시설용 전원(비상전원 포함)의 고장 / 화재 수신기 고장으로 경보음이 자동으로 울리지 않거나 연동 소방시설 작동 불량 / 소화배관 등이 폐쇄·차단되어 소화수 또는 소화약제 자동 방출 불량 / 기타 사항. 해당하면 이행 방법에 적으세요.</p>'+
    tw('<tr><th class="c" style="width:4.5em">이행조치<br>필요기간</th><td>'+period+'</td></tr>')+
    '<p class="small">「소방시설 설치 및 안전관리에 관한 법률」 제23조제3항 및 같은 법 시행규칙 제23조제2항에 따라 위와 같이 소방시설등의 수리ㆍ교체ㆍ정비에 대한 이행계획서를 제출합니다.</p>'+
    '<div class="sign">년 &nbsp;&nbsp;&nbsp; 월 &nbsp;&nbsp;&nbsp; 일<br>관계인: <span class="blank" style="min-width:140px"></span> (서명 또는 인)<br>○○ 소방본부장ㆍ소방서장 귀하</div>'+
    tw('<tr><th colspan="2" class="c">유의 사항</th></tr><tr><td class="small law">「소방시설 설치 및 관리에 관한 법률」 제61조제1항 제8호 및 제9호</td><td class="small">1. 특정소방대상물의 관계인이 법 제22조에 따른 소방시설등의 자체점검 결과에 따른 수리ㆍ조치ㆍ정비사항의 발생 시 이행계획서를 첨부하지 않거나 거짓으로 제출한 경우 300만원 이하의 과태료를 부과합니다.<br>2. 특정소방대상물의 관계인이 소방시설등의 수리ㆍ조치ㆍ정비 이행계획을 별도의 연기신청 없이 기간 내에 완료하지 않은 경우 300만원 이하의 과태료를 부과합니다.</td></tr>')+
    '<p class="foot">완료 기간은 소방본부장·소방서장이 정해 통보합니다(시행규칙 제23조제5항: 수리·정비 보고일부터 10일, 철거·교체 20일 이내). 완료하면 10일 이내 별지 제11호서식 이행완료 보고서에 건별 전·후 사진을 첨부해 보고합니다(같은 조 제6항).</p>');
}

/* ---------- 이행완료 보고서(시행규칙 별지 제11호서식)
   대조 원문: 법제처 국가법령정보센터 「소방시설 설치 및 관리에 관한 법률 시행규칙」
   [시행 2026. 12. 4.] [행정안전부령 제656호, 2026. 12. 4., 일부개정] 별지 제11호서식(첨부 PDF flSeq=172270211), 대조일 2026-12-04.
   칸: 특정소방대상물(명칭·구분·관계인·소방안전관리자·소재지) / 소방공사업체(업체명·사업자번호·대표이사·소재지) /
   이행완료사항(이행조치 내용·이행조치 일자) / 제출 문구(원문대로 법 제23조제4항·시행규칙 제23조제6항) / 첨부서류 2개 / 유의 사항.
   4단계에서 '완료'로 누른 항목만 옮긴다. 빈 값은 '미입력'. */
var F11='「소방시설 설치 및 관리에 관한 법률 시행규칙」 별지 제11호서식(시행 2026. 12. 4., 행정안전부령 제656호 수록본, 법제처 국가법령정보센터 체부 원문 2026-12-04 대조)';
function repOf(rec,c){ var p=(rec.rep||{})[c]; return p||{}; }
function stOf(rec,c){ return repOf(rec,c).st||'미조치'; }
function doneSheet(rec,b,x){
  var defs=defsOf(rec), P=loadPlan(), done=defs.filter(function(d){ return stOf(rec,d.c)==='완료'; }), left=defs.length-done.length;
  var rows=done.map(function(d){ var p=repOf(rec,d.c), s=p.s||(P[d.c]||{}).s||'';
    return '<tr><td>['+esc(EQ[d.k].name)+' · 점검번호 '+esc(d.c)+'] 불량: '+(d.note?esc(d.note):MI)+'<br>이행조치 내용: '+(p.m?esc(p.m):MI)+'</td>'+
      '<td class="pd">'+(s?esc(ymd(s)):MI)+' ~<br>'+(p.d?esc(ymd(p.d)):MI)+'</td></tr>'; }).join('');
  if(!done.length) rows='<tr><td colspan="2">'+(defs.length?'아직 \'완료\'로 바꾼 보수 항목이 없습니다. 4단계 보수 관리에서 상태를 바꾸세요.':'불량(×)으로 입력한 항목이 없습니다.')+'</td></tr>';
  return sheet('소방시설등의 자체점검 결과 이행완료 보고서','별지 제11호서식 구성',
    '<div class="draft">초안 · 관계인 확인·서명 전에는 제출하지 마세요.</div>'+
    '<p class="src">'+F11+' 칸 기준 · 4단계에서 \'완료\'로 누른 항목과 입력한 값만 옮겼습니다</p>'+
    tw('<tr><th rowspan="3" class="c">특정소방<br>대상물</th><th>대상물 명칭(상호)</th><td>'+v(rec.bname)+'</td><th>대상물 구분(용도)</th><td>'+v(useName(rec.buse))+'</td></tr>'+
      '<tr><td colspan="2">관계인 (성명: <span class="blank"></span> 전화번호: <span class="blank"></span>)</td><td colspan="2">소방안전관리자 (성명: <span class="blank"></span> 전화번호: <span class="blank"></span>)</td></tr>'+
      '<tr><th>소재지</th><td colspan="3">'+v(x.addr)+'</td></tr>')+
    tw('<tr><th rowspan="3" class="c">소방공사<br>업체</th><th>업체명(상호)</th><td>'+MI+'</td><th>사업자번호</th><td>'+MI+'</td></tr>'+
      '<tr><td colspan="4">대표이사 (성명: <span class="blank"></span> 전화번호: <span class="blank"></span>)</td></tr>'+
      '<tr><th>소재지</th><td colspan="3">'+MI+'</td></tr>')+
    tw('<tr><th rowspan="'+((done.length||1)+1)+'" class="c" style="width:4.5em">이행완료<br>사항</th><th>이행조치 내용</th><th class="pd">이행조치 일자</th></tr>'+rows)+
    (left?'<p class="foot"><span class="mi">미완료 '+left+'건</span>(미조치·조치중)은 넣지 않았습니다. 완료한 뒤 다시 출력하세요.</p>':'')+
    '<p class="foot">서식 원문의 예) 칸: 소화펌프(가압송수장치 포함)·동력·감시 제어반 또는 소방시설용 전원(비상전원 포함)의 고장사항 수리 / 화재 수신기 고장으로 경보음이 자동으로 울리지 않거나 연동 소방시설 작동 불량사항 수리 / 소화배관 등이 폐쇄·차단되어 소화수 또는 소화약제 자동 방출 불량사항 수리 / 기타 사항 수리.</p>'+
    '<p class="small">「소방시설 설치 및 안전관리에 관한 법률」 제23조제4항 및 같은 법 시행규칙 제23조제6항에 따라 위와 같이 소방시설등의 수리ㆍ교체ㆍ정비에 대한 이행완료 보고서를 제출합니다. <span class="muted">(법률 이름은 서식 원문 표기 그대로)</span></p>'+
    '<div class="sign">년 &nbsp;&nbsp;&nbsp; 월 &nbsp;&nbsp;&nbsp; 일<br>관계인: <span class="blank" style="min-width:140px"></span> (서명 또는 인)<br>○○ 소방본부장ㆍ소방서장 귀하</div>'+
    tw('<tr><th class="c" style="width:4.5em">첨부서류</th><td class="small">1. 이행계획 건별 이행 전ㆍ후 사진 증명자료 1부 <span class="muted">(다음 쪽 보수 전·후 사진대장)</span><br>2. 소방시설공사 계약서(이행조치 내용과 관련됩니다) 1부</td></tr>')+
    tw('<tr><th colspan="2" class="c">유의 사항</th></tr><tr><td class="small law">「소방시설 설치 및 관리에 관한 법률」 제61조제1항 제8호 및 제9호</td><td class="small">1. 특정소방대상물의 관계인이 법 제22조에 따른 소방시설등의 자체점검 결과에 따른 수리ㆍ조치ㆍ정비사항의 발생 시 이행계획서를 첨부하지 않거나 거짓으로 제출한 경우 300만원 이하의 과태료를 부과합니다.<br>2. 특정소방대상물의 관계인이 소방시설등의 수리ㆍ조치ㆍ정비 이행계획을 별도의 연기신청 없이 기간 내에 완료하지 않은 경우 300만원 이하의 과태료를 부과합니다.</td></tr>')+
    '<p class="foot">시행규칙 제23조제6항: 이행계획을 완료한 날부터 10일 이내에 이 보고서에 서류를 첨부해 소방본부장·소방서장에게 보고합니다. 서식 출처: '+F11+'.</p>');
}
/* 보수 전·후 사진대장: 항목마다 전 n번째·후 n번째를 한 쌍으로, 한 쪽에 3쌍 */
function pairSheets(rec){
  var pairs=[]; defsOf(rec).forEach(function(d){ var p=repOf(rec,d.c), af=p.after||[], n=Math.max(d.ph.length,af.length); if(!af.length&&stOf(rec,d.c)!=='완료') return;
    for(var i=0;i<Math.max(n,1);i++) pairs.push({d:d,st:stOf(rec,d.c),m:p.m||'',dd:p.d||'',b:d.ph[i]||'',a:af[i]||''}); });
  if(!pairs.length) return sheet('보수 전·후 사진대장','이행완료 보고서 첨부 1','<p>완료했거나 보수 후 사진을 넣은 항목이 없습니다.</p>');
  function im(id,alt){ return id?'<img data-pid="'+esc(id)+'" alt="'+esc(alt)+'">':'<span class="mi">사진 미입력</span>'; }
  var h=''; for(var i=0;i<pairs.length;i+=3){ var part=pairs.slice(i,i+3);
    h+=sheet('보수 전·후 사진대장','이행완료 보고서 첨부 1 · '+(i+1)+'~'+(i+part.length)+' / '+pairs.length,
      '<p class="small">건물: '+v(rec.bname)+' · 점검일 '+v(rec.date)+' · 이행계획 건별 이행 전·후 사진 증명자료</p>'+part.map(function(p,j){
        return '<div class="pair"><div class="pair-h">'+(i+j+1)+'. '+esc(EQ[p.d.k].name)+' · 점검번호 '+esc(p.d.c)+' · 보수 '+esc(p.st)+'</div>'+
          '<div class="pair-g"><figure class="ph" style="margin:0"><div class="im">'+im(p.b,p.d.c+' 보수 전 사진')+'</div><figcaption>보수 전 · '+(p.d.note?esc(p.d.note):MI)+'</figcaption></figure>'+
          '<figure class="ph" style="margin:0"><div class="im">'+im(p.a,p.d.c+' 보수 후 사진')+'</div><figcaption>보수 후 · '+(p.m?esc(p.m):MI)+' · '+(p.dd?esc(ymd(p.dd)):MI)+'</figcaption></figure></div></div>'; }).join('')); }
  return h;
}
function doneInfo(){ var el=$('doneState'); if(!el) return; if(!cur){ el.textContent=''; return; }
  var defs=defsOf(cur), n=defs.filter(function(d){return stOf(cur,d.c)==='완료';}).length;
  el.innerHTML='불량 '+defs.length+'건 중 보수 완료 <strong>'+n+'</strong>건'+(defs.length-n?' · <span class="bad">미완료 '+(defs.length-n)+'건</span>':'');
  $('btnRepair').href='repair.html?r='+encodeURIComponent(cur.id); }

/* ---------- 보고서 만들기 ---------- */
function sheet(title,pg,body){
  return '<section class="sheet">'+(isPro?'':'<div class="wm" aria-hidden="true"><span>무료 체험본 · 안전관리자노트</span></div>')+
    '<p class="pg">'+esc(pg)+'</p>'+(title?'<h2>'+esc(title)+'</h2>':'')+body+
    '<div class="sfoot">프로그램 초안, 확인 후 제출 · 점검 결과는 점검자가 입력한 값만 옮겼습니다</div></section>'; }
function tw(t){ return '<div class="tw"><table>'+t+'</table></div>'; }

function build(){
  var out=$('report'); urls.forEach(function(u){URL.revokeObjectURL(u);}); urls=[];
  if(!cur){ out.innerHTML=''; return; }
  var rec=cur, b=blds().filter(function(x){return x.id===rec.bid;})[0]||{}, x=loadExtra();
  var G=null; try{ if(b.area) G=judge(b).grade; }catch(e){}
  var h='';
  /* 1) 별지 제9호서식 제1쪽 */
  h+=sheet('소방시설등 자체점검 실시결과 보고서','별지 제9호서식 (8쪽 중 제1쪽) 구성',
    '<div class="draft">초안 · 점검자 확인·서명 전에는 제출하지 마세요.</div>'+
    '<p class="src">「소방시설 설치 및 관리에 관한 법률 시행규칙」 별지 제9호서식 칸 기준 · ※ [ ]에는 해당되는 곳에 √표</p>'+
    '<p>'+box(rec.type==='act')+' 작동점검, '+box(rec.type==='comp')+' 종합점검('+box(false)+' 최초점검, '+box(false)+' 그 밖의 종합점검) <span class="muted small">← 종합점검이면 최초 여부를 직접 √</span></p>'+
    tw('<tr><th rowspan="2" class="c">특정소방<br>대상물</th><th>명칭(상호)</th><td>'+v(rec.bname)+'</td><th>대상물 구분(용도)</th><td>'+v(useName(rec.buse))+'</td></tr>'+
      '<tr><th>소재지</th><td colspan="3">'+v(x.addr)+'</td></tr>'+
      '<tr><th class="c">점검기간</th><td colspan="4">'+v(rec.date)+' ~ '+v(x.end)+' (총 점검일수: '+v(x.days)+'일)</td></tr>'+
      '<tr><th class="c">점검자</th><td colspan="4">'+box(x.who==='관계인')+' 관계인 (성명: <span class="blank"></span>, 전화번호: <span class="blank"></span>)<br>'+
        box(x.who==='소방안전관리자')+' 소방안전관리자 (성명: <span class="blank"></span>, 전화번호: <span class="blank"></span>)<br>'+
        box(x.who==='소방시설관리업자')+' 소방시설관리업자 (업체명: <span class="blank"></span>, 전화번호: <span class="blank"></span>)</td></tr>'+
      '<tr><th class="c">전자우편<br>송달 동의</th><td colspan="4">「행정절차법」 제14조에 따라 정보통신망을 이용한 문서 송달에 동의합니다. '+box(false)+' 동의함 '+box(false)+' 동의하지 않음<br>관계인 <span class="blank"></span> (서명 또는 인) · 전자우편 주소 <span class="blank"></span></td></tr>')+
    '<h3>점검인력</h3>'+
    tw('<tr><th>구분</th><th>성명</th><th>자격구분</th><th>자격번호</th><th>점검참여일(기간)</th></tr>'+
      ['주된 기술인력','보조 기술인력','보조 기술인력','보조 기술인력','보조 기술인력','보조 기술인력'].map(function(s){return '<tr><td>'+s+'</td><td></td><td></td><td></td><td></td></tr>';}).join(''))+
    '<p class="small">「소방시설 설치 및 관리에 관한 법률」 제23조제3항 및 같은 법 시행규칙 제23조제1항 및 제2항에 따라 위와 같이 소방시설등 자체점검 실시결과 보고서를 제출합니다.</p>'+
    '<div class="sign">년 &nbsp;&nbsp;&nbsp; 월 &nbsp;&nbsp;&nbsp; 일<br>소방시설관리업자ㆍ소방안전관리자ㆍ관계인: <span class="blank" style="min-width:140px"></span> (서명 또는 인)<br>관계인ㆍ○○ 소방본부장ㆍ소방서장 귀하</div>'+
    '<div class="foot">첨부서류 — 관리업자·소방안전관리자 제출: 소방청장이 정하여 고시하는 소방시설등점검표 / 관계인 제출: 1. 점검인력 배치확인서(관리업자 점검 시) 2. 별지 제10호서식 이행계획서.<br>'+
      '관리업자 등이 점검한 경우 끝난 날부터 10일 이내 관계인에게 제출, 관계인은 15일 이내 이행계획서를 첨부해 소방본부장·소방서장에게 보고(작성방법 5·6). '+
      '유의: 점검 결과를 보고하지 않거나 거짓으로 보고하면 300만원 이하 과태료(법 제61조제1항제8호).</div>');
  /* 2) 제2쪽 건축물 정보(1단계 입력값만) */
  h+=sheet('특정소방대상물 정보','별지 제9호서식 (8쪽 중 제2쪽) 중 건축물 정보',
    '<p class="small">1단계에 입력한 값만 옮겼습니다. 소방안전정보(대표자·소방안전관리자·소방계획서·전년도 점검·교육훈련·화재보험·다중이용업소 현황)는 서식 원본에 직접 적으세요.</p>'+
    tw('<tr><th>사용승인일</th><td>'+v(b.approval)+'</td><th>연 면 적</th><td>'+(b.area?esc(b.area)+' ㎡':MI)+'</td></tr>'+
      '<tr><th>층수</th><td>지상 '+v(b.above)+'층 / 지하 '+v(b.below)+'층</td><th>높 이</th><td>'+(b.height?esc(b.height)+' m':MI)+'</td></tr>'+
      '<tr><th>건축허가일</th><td>'+MI+'</td><th>건축면적</th><td>'+MI+'</td></tr>'+
      '<tr><th>소방안전<br>관리등급</th><td colspan="3">'+box(false)+'특급, '+box(false)+'1급, '+box(false)+'2급, '+box(false)+'3급'+(G?' <span class="muted small">(1단계 프로그램 판정 참고: '+esc(G.g)+' — 확인 후 직접 √)</span>':'')+'</td></tr>'));
  /* 3) 제3쪽 소방시설등 점검 결과 */
  var rows=''; rec.eq.forEach(function(k){ var first=EQ[k].units[0].i[0][0]; rows+='<tr><td class="c">'+group(first)+'</td><td>[√] '+esc(EQ[k].name)+'</td><td class="c">'+roll(rec,k)+'</td></tr>'; });
  h+=sheet('소방시설등의 현황 — 1. 소방시설등 점검 결과','별지 제9호서식 (8쪽 중 제3쪽) 구성',
    '<p class="small">점검 결과란: 양호 ○, 불량 ×, 해당없는 항목 /. 점검하지 않았거나 누르지 않은 항목이 남으면 \'미입력\'으로 표시합니다. 이번 기록에서 점검한 설비만 √.</p>'+
    tw('<tr><th class="c">구분</th><th>해당 설비</th><th class="c">점검결과</th></tr>'+rows));
  /* 4) 제8쪽 불량 세부 사항 */
  var defs=defsOf(rec);
  h+=sheet('4. 소방시설등 불량 세부 사항','별지 제9호서식 (8쪽 중 제8쪽) 구성',
    (defs.length?tw('<tr><th class="c">설비 구분</th><th>설비명</th><th class="c">점검번호</th><th>불량내용</th></tr>'+
      defs.map(function(d){ return '<tr><td class="c">'+group(d.c)+'</td><td>'+esc(EQ[d.k].name)+'</td><td class="c">'+esc(d.c)+'</td><td>'+(d.note?esc(d.note):MI+' <span class="small">(항목: '+esc(d.t)+')</span>')+'</td></tr>'; }).join('')):'<p>불량(×)으로 입력한 항목이 없습니다.</p>')+
    '<p class="foot">점검번호는 소방시설등 자체점검표의 점검항목별 번호(고시 별지 제4호서식). 점검번호 순·설비별로 적습니다(작성방법 12).</p>');
  /* 5) 점검표 결과(별지 제4호서식) */
  var ch=''; rec.eq.forEach(function(k){ var its=itemsOf(rec,k), lastU='';
    ch+='<h3>'+esc(EQ[k].name)+' <span class="small">('+roll(rec,k)+')</span></h3>';
    var t='<tr><th class="c">점검번호</th><th>점검항목</th><th class="c">결과</th></tr>';
    its.forEach(function(it){ if(it.u!==lastU){ t+='<tr><th colspan="3">'+esc(it.u)+'</th></tr>'; lastU=it.u; } var r=rec.res[it.c];
      t+='<tr><td class="c">'+esc(it.c)+'</td><td>'+esc(it.t)+(r&&r.v==='X'&&r.note?'<br><span class="bad small">불량: '+esc(r.note)+'</span>':'')+'</td><td class="c">'+mark(r)+'</td></tr>'; });
    ch+=tw(t); });
  h+=sheet('소방시설등 ('+TYPE[rec.type]+') 점검표 결과','소방시설 자체점검사항 등에 관한 고시 별지 제4호서식 항목',
    '<p class="small">점검 결과: 양호 ○, 불량 ×, 해당없음 /, 누르지 않은 항목 미입력. '+(rec.type==='act'?'작동점검이라 ● 종합점검 전용 항목은 뺐습니다.':'')+'</p>'+ch);
  /* 6) 불량 사진대장(한 장 6칸) */
  var ph=[]; defs.forEach(function(d){ d.ph.forEach(function(id){ ph.push({id:id,d:d}); }); });
  if(ph.length){ for(var i=0;i<ph.length;i+=6){ var part=ph.slice(i,i+6);
    h+=sheet('불량 사진대장','사진 '+(i+1)+'~'+(i+part.length)+' / '+ph.length,
      '<p class="small">건물: '+v(rec.bname)+' · 점검일 '+v(rec.date)+'</p><div class="photos">'+part.map(function(p,j){
        return '<figure class="ph" style="margin:0"><div class="im"><img data-pid="'+esc(p.id)+'" alt="'+esc(p.d.c)+' 불량 사진"></div>'+
          '<table><tr><th>번호</th><td>'+(i+j+1)+'</td></tr><tr><th>위치</th><td>'+esc(EQ[p.d.k].name)+' · '+esc(p.d.c)+'<br>세부 위치: <span class="blank" style="min-width:60px"></span></td></tr><tr><th>내용</th><td>'+(p.d.note?esc(p.d.note):MI)+'</td></tr></table></figure>'; }).join('')+'</div>'); } }
  else h+=sheet('불량 사진대장','','<p>불량 항목에 찍은 사진이 없습니다.</p>');
  /* 7) 별지 제10호서식 이행계획서 */
  h+=planSheet(rec,b,x);
  /* 8) 별지 제11호서식 이행완료 보고서 + 보수 전·후 사진대장 */
  h+='<div id="f11"></div>'+doneSheet(rec,b,x)+pairSheets(rec);
  out.innerHTML=h; doneInfo();
  if(location.hash==='#f11'&&!build.jumped){ build.jumped=1; setTimeout(function(){ var t=$('f11'); if(t) t.scrollIntoView(); },50); }
  out.querySelectorAll('img[data-pid]').forEach(function(img){ get('photos',img.dataset.pid).then(function(p){ if(!p) return; var u=URL.createObjectURL(p.blob); urls.push(u); img.src=u; }); });
}

/* ---------- 기록 고르기 ---------- */
function pick(id){ cur=recs.filter(function(r){return r.id===id;})[0]||null; fillExtra(); renderPlanForm(); build(); }
$('planList').addEventListener('input',function(e){ var f=e.target.dataset.f, fs=e.target.closest('.plan-it'); if(!f||!fs||!cur) return;
  var P=loadPlan(), c=fs.dataset.c; P[c]=P[c]||{}; P[c][f]=e.target.value; localStorage.setItem(planKey(),JSON.stringify(P));
  checkPlanErr(); build(); $('planState').textContent='이 기기에 저장됨 · 이행계획서 쪽에 반영'; });
get('records').then(function(list){
  recs=(list||[]).sort(function(a,b){return (b.updated||'').localeCompare(a.updated||'');});
  $('noRec').hidden=recs.length>0;
  $('r_rec').innerHTML=recs.map(function(r){return '<option value="'+esc(r.id)+'">'+esc(r.bname)+' · '+esc(r.date)+' · '+TYPE[r.type]+'</option>';}).join('');
  var q=new URLSearchParams(location.search).get('r'); if(q&&recs.some(function(r){return r.id===q;})) $('r_rec').value=q;
  if(recs.length) pick($('r_rec').value);
});
$('r_rec').addEventListener('change',function(){ pick(this.value); });
$('repForm').addEventListener('input',function(e){ if(e.target.id==='r_rec') return; if(!cur) return; saveExtra(); build(); $('repState').textContent='이 기기에 저장됨'; });
$('repForm').addEventListener('change',function(e){ if(e.target.name==='r_who'&&cur){ saveExtra(); build(); } });
$('btnPrint').addEventListener('click',function(){ if(!cur){ $('repState').textContent='점검 기록을 먼저 고르세요.'; return; } window.print(); });
})();
