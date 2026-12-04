(function(){
var KEY='fire-inspect-buildings-v1';
var $=function(id){return document.getElementById(id);};
var form=$('bldForm'), cur=null;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||[];}catch(e){return [];}}
function save(list){localStorage.setItem(KEY,JSON.stringify(list));}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

var sel=$('f_use');
USES.forEach(function(u){var o=document.createElement('option');o.value=u[0];o.textContent=u[1];sel.appendChild(o);});
sel.value='office';

function readForm(){
  var b={};
  ['name','use','area','height','above','below','fmax','bsum','people','approval'].forEach(function(k){b[k]=form.elements[k].value;});
  ['uniform','public','multi','watch24'].forEach(function(k){b[k]=form.elements[k].checked;});
  b.owned=[].slice.call(document.querySelectorAll('#ownList input:checked')).map(function(i){return i.value;});
  return b;
}
function fillForm(b){
  ['name','use','area','height','above','below','fmax','bsum','people','approval'].forEach(function(k){form.elements[k].value=b[k]==null?'':b[k];});
  ['uniform','public','multi','watch24'].forEach(function(k){form.elements[k].checked=!!b[k];});
}
function tagCls(s){return s==='의무'||s==='대상'?'t-yes':(s==='해당 없음'||s==='제외')?'t-no':'t-chk';}

function render(owned){
  var b=readForm();
  if(!b.area||b.above===''){ $('result').hidden=true; return; }
  if(owned) b.owned=owned;
  var r=judge(b), G=r.grade, I=r.insp;
  $('summary').innerHTML=
    '<div class="sum-box"><b>소방안전관리대상물 등급</b><span class="big">'+esc(G.g)+'</span><p>'+esc(G.why)+'</p><p class="muted">'+esc(G.basis)+'</p></div>'+
    '<div class="sum-box"><b>자체점검 구분</b><p><span class="tag '+tagCls(I.act.s)+'">작동점검 '+esc(I.act.s)+'</span> <span class="tag '+tagCls(I.comp.s)+'">종합점검 '+esc(I.comp.s)+'</span></p><p>'+esc(I.act.why)+'</p><p>'+esc(I.comp.why)+'</p><p class="muted">'+esc(I.basis)+'</p></div>'+
    '<div class="sum-box"><b>올해 점검 예정</b><ul class="small" style="margin:4px 0 0;padding-left:18px">'+I.sched.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ul></div>'+
    '<div class="sum-box"><b>점검할 수 있는 사람</b><p>'+esc(I.who)+'</p></div>';
  var html='', own='', keep=b.owned||[], keys=[];
  FAC.forEach(function(k){
    var f=r.fac[k];
    html+='<li><div class="fac-head"><strong>'+FAC_NAME[k]+'</strong><span class="tag '+tagCls(f.s)+'">'+f.s+'</span></div><p class="fac-basis">'+esc(f.basis)+'</p><p class="fac-why">'+esc(f.why)+'</p></li>';
    var checked=keep.indexOf(k)>=0;
    if(f.s!=='해당 없음'||checked){ keys.push(k); own+='<label class="check"><input type="checkbox" value="'+k+'"'+(checked?' checked':'')+'> '+FAC_NAME[k]+' <span class="tag '+tagCls(f.s)+'">'+f.s+'</span></label>'; }
  });
  $('facList').innerHTML=html;
  // 버그 고침(29회차): 칸에서 나오며 생기는 change 때 체크 목록을 통째로 다시 그리면
  // 그 순간 누른 체크(예: 맨 앞 소화기구)가 사라짐 → 보이는 설비 목록이 같으면 다시 그리지 않고 표시만 바꿈
  var box=$('ownList'), now=[].slice.call(box.querySelectorAll('input[type=checkbox]')).map(function(i){return i.value;});
  if(keys.length && now.join(',')===keys.join(',')){
    keys.forEach(function(k){ var inp=box.querySelector('input[value="'+k+'"]'); inp.checked=keep.indexOf(k)>=0; var t=inp.parentNode.querySelector('.tag'); var s=r.fac[k].s; t.className='tag '+tagCls(s); t.textContent=s; });
  } else {
    box.innerHTML=own||'<p class="muted">판정된 설비가 없습니다.</p>';
  }
  $('result').hidden=false;
}

function renderList(){
  var list=load(), ul=$('bldList');
  ul.innerHTML=list.map(function(b){
    return '<li'+(b.id===cur?' class="active"':'')+'><button type="button" class="btn open" data-id="'+b.id+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V5l8-3 8 3v16M9 21v-5h6v5"/></svg><span>'+esc(b.name)+' · '+esc((USES.filter(function(u){return u[0]===b.use;})[0]||['',''])[1])+' · '+esc(b.area)+'㎡</span></button></li>';
  }).join('');
  $('emptyMsg').hidden=list.length>0;
  $('btnDelete').hidden=!cur;
}

form.addEventListener('input',function(e){ if(e.target.closest('#ownList')) return; render(readForm().owned); });
form.addEventListener('change',function(e){ if(e.target.closest('#ownList')) return; render(readForm().owned); });
form.addEventListener('submit',function(e){
  e.preventDefault();
  var b=readForm(), ok=true;
  $('e_name').hidden=!!b.name.trim(); if(!b.name.trim()) ok=false;
  $('e_area').hidden=!!b.area; if(!b.area) ok=false;
  if(!ok){ $('saveMsg').textContent=''; (b.name.trim()?$('f_area'):$('f_name')).focus(); return; }
  var list=load();
  if(!cur){ cur='b'+Date.now(); }
  b.id=cur; b.saved=new Date().toISOString();
  var i=list.findIndex(function(x){return x.id===cur;});
  if(i>=0) list[i]=b; else list.push(b);
  save(list); renderList(); $('saveMsg').textContent='저장했습니다: '+b.name;
});
$('btnNew').addEventListener('click',function(){ cur=null; form.reset(); $('ownList').innerHTML=''; sel.value='office'; $('f_below').value='0'; $('ownList').innerHTML=''; $('result').hidden=true; $('saveMsg').textContent=''; renderList(); $('f_name').focus(); });
$('bldList').addEventListener('click',function(e){
  var btn=e.target.closest('button[data-id]'); if(!btn) return;
  var b=load().filter(function(x){return x.id===btn.dataset.id;})[0]; if(!b) return;
  cur=b.id; fillForm(b); render(b.owned||[]); renderList(); $('saveMsg').textContent='불러왔습니다: '+b.name;
  form.scrollIntoView({behavior:'smooth'});
});
$('btnDelete').addEventListener('click',function(){
  if(!cur) return; var list=load(), b=list.filter(function(x){return x.id===cur;})[0];
  if(!confirm('"'+(b?b.name:'')+'" 건물을 삭제할까요? 되돌릴 수 없습니다.')) return;
  save(list.filter(function(x){return x.id!==cur;})); cur=null; form.reset(); $('result').hidden=true; renderList(); $('saveMsg').textContent='삭제했습니다.';
});
$('btnExport').addEventListener('click',function(){
  var blob=new Blob([JSON.stringify({app:'fire-inspect',version:1,exported:new Date().toISOString(),buildings:load()},null,2)],{type:'application/json'});
  var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='소방점검_건물_'+new Date().toISOString().slice(0,10)+'.json'; a.click(); setTimeout(function(){URL.revokeObjectURL(a.href);},1000);
});
$('fileImport').addEventListener('change',function(e){
  var f=e.target.files[0]; if(!f) return; var rd=new FileReader();
  rd.onload=function(){ try{ var d=JSON.parse(rd.result), arr=Array.isArray(d)?d:d.buildings; if(!Array.isArray(arr)) throw 0;
    var list=load(), n=0; arr.forEach(function(b){ if(!b||!b.name) return; b.id=b.id||('b'+Date.now()+n); var i=list.findIndex(function(x){return x.id===b.id;}); if(i>=0) list[i]=b; else list.push(b); n++; });
    save(list); renderList(); $('saveMsg').textContent=n+'개 건물을 가져왔습니다.';
  }catch(err){ $('saveMsg').textContent='가져오기 실패: 이 앱에서 내보낸 JSON 파일인지 확인하세요.'; } e.target.value=''; };
  rd.readAsText(f);
});
renderList();
})();
