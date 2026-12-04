/* 판정 규칙. 근거: 법제처 국가법령정보센터 별표 원문(2026-12-04 대조)
   - 소방시설법 시행령 별표 4 (개정 2026.9.29., 시행 2026.10.2.)
   - 화재예방법 시행령 별표 4 (개정 2024.5.7.)
   - 소방시설법 시행규칙 별표 3 (개정 2026.12.4.)
   세 값 판정: Y(해당) / N(해당 안 함) / U(입력만으로 알 수 없음) */
var USES = [
  ['apt','공동주택 - 아파트등'],['row','공동주택 - 연립·다세대주택'],['dorm','공동주택 - 기숙사'],
  ['neigh','근린생활시설'],['culture','문화 및 집회시설'],['religion','종교시설'],['sales','판매시설'],
  ['transport','운수시설'],['medical','의료시설(종합병원·병원·요양병원 등)'],['edu','교육연구시설'],
  ['elder','노유자 시설'],['training','수련시설'],['sports','운동시설'],['office','업무시설'],
  ['lodging','숙박시설'],['amuse','위락시설'],['factory','공장'],['warehouse','창고시설'],['complex','복합건축물']
];
var USE_NAME = {}; USES.forEach(function(u){USE_NAME[u[0]]=u[1];});

var FAC = ['ext','hyd','sp','ssp','ohyd','adet','alarm','tel','bcast','visual','exitlight','emlight','escape','smoke','standpipe','sprinkle','outlet','radio'];
var FAC_NAME = {ext:'소화기구',hyd:'옥내소화전설비',sp:'스프링클러설비',ssp:'간이스프링클러설비',ohyd:'옥외소화전설비',
  adet:'자동화재탐지설비',alarm:'비상경보설비',tel:'자동화재속보설비',bcast:'비상방송설비',visual:'시각경보기',
  exitlight:'유도등·유도표지',emlight:'비상조명등',escape:'피난기구',smoke:'제연설비',standpipe:'연결송수관설비',
  sprinkle:'연결살수설비',outlet:'비상콘센트설비',radio:'무선통신보조설비'};

function or3(){var u=false;for(var i=0;i<arguments.length;i++){if(arguments[i]==='Y')return 'Y';if(arguments[i]==='U')u=true;}return u?'U':'N';}
function num(v){v=parseFloat(v);return isNaN(v)?null:v;}

function judge(b){
  var A=num(b.area)||0, NF=parseInt(b.above)||0, NB=parseInt(b.below)||0, H=num(b.height), FM=num(b.fmax), BS=num(b.bsum), P=num(b.people);
  var use=b.use, uni=!!b.uniform, NT=NF+NB;
  if (BS===null) BS = NB>0 ? null : 0;
  /* 지하층 중 바닥면적 X 이상인 층이 있는가 */
  function bFloor(X){
    if(NB<=0) return 'N';
    if(BS===null) return 'U';
    var hi=Math.min(BS, FM===null?BS:FM), lo=BS/NB;
    if(lo>=X) return 'Y'; if(hi<X) return 'N'; return 'U';
  }
  /* 4층 이상인 층 중 바닥면적 X 이상인 층 */
  function f4Floor(X){
    if(NF<4) return 'N';
    if(FM===null) return A/NT>=X?'Y':(A<X?'N':'U');
    if(FM<X) return 'N';
    return uni?'Y':'U';
  }
  var R={}, why=function(k,s,basis,t){R[k]={s:s,basis:basis,why:t||''};};
  var SY='의무', SN='해당 없음', SU='확인 필요';
  var pre='소방시설법 시행령 별표 4 ';

  /* 1 소화기구 */
  if(A>=33) why('ext',SY,pre+'제1호가목1)','연면적 33㎡ 이상'+(use==='elder'?' (노유자시설은 투척용소화용구로 일부 대체 가능)':''));
  else why('ext',SN,pre+'제1호가목1)','연면적 33㎡ 미만');

  /* 2 옥내소화전 제1호다목 */
  var G2=['neigh','sales','transport','medical','elder','office','lodging','amuse','factory','warehouse','complex'].indexOf(use)>=0;
  var h1=or3(A>=3000?'Y':'N', bFloor(600), f4Floor(600));
  var h2=G2?or3(A>=1500?'Y':'N', bFloor(300), f4Floor(300)):'N';
  var hyd=or3(h1,h2);
  if(h1==='Y') why('hyd',SY,pre+'제1호다목1)','연면적 3천㎡ 이상 또는 지하층·4층 이상 층 바닥면적 600㎡ 이상 → 모든 층');
  else if(h2==='Y') why('hyd',SY,pre+'제1호다목2)','해당 용도로 연면적 1천5백㎡ 이상 또는 지하층·4층 이상 층 바닥면적 300㎡ 이상 → 모든 층');
  else if(hyd==='U') why('hyd',SU,pre+'제1호다목1)·2)','층별 바닥면적을 몰라 지하층·4층 이상 층 기준('+(G2?'300':'600')+'㎡)을 판정할 수 없음. 층별 면적을 확인하세요.');
  else why('hyd',SN,pre+'제1호다목','연면적·층 바닥면적 기준 미달(무창층·옥상 주차장 200㎡ 이상은 따로 확인)');

  /* 3 스프링클러 제1호라목 */
  var sp='N', spb='', spw='';
  if(NF>=6){sp='Y';spb='제1호라목1)';spw='층수 6층 이상 → 모든 층(기존 아파트 리모델링·기존 건물 용도변경 예외 있음)';}
  else if((use==='dorm'||use==='complex')&&A>=5000){sp='Y';spb='제1호라목2)';spw='기숙사·복합건축물 연면적 5천㎡ 이상 → 모든 층';}
  else if((use==='sales'||use==='transport')&&(A>=5000||(P!==null&&P>=500))){sp='Y';spb='제1호라목4)';spw='판매·운수시설 바닥면적 합계 5천㎡ 이상 또는 수용인원 500명 이상 → 모든 층';}
  else if(['medical','elder','lodging'].indexOf(use)>=0&&A>=600){sp='Y';spb='제1호라목5)';spw='해당 용도 바닥면적 합계 600㎡ 이상 → 모든 층';}
  else if(use==='warehouse'&&A>=5000){sp='Y';spb='제1호라목6)';spw='창고시설 바닥면적 합계 5천㎡ 이상 → 모든 층';}
  if(sp==='N'){
    var s7=or3(bFloor(1000), f4Floor(1000));
    if(s7==='Y'){sp='Y';spb='제1호라목7)';spw='지하층 또는 4층 이상인 층 중 바닥면적 1천㎡ 이상인 층 → 해당 층';}
    else if(s7==='U'){sp='U';spb='제1호라목7)';spw='지하층·4층 이상 층의 층별 바닥면적(1천㎡ 기준) 확인 필요';}
  }
  if(sp==='N'&&['culture','religion','sports'].indexOf(use)>=0){
    if(P===null){sp='U';spb='제1호라목3)';spw='수용인원 100명 이상이면 모든 층 의무. 수용인원을 넣거나 영화관·무대부 면적을 확인하세요.';}
    else if(P>=100){sp='Y';spb='제1호라목3)가)';spw='수용인원 100명 이상 → 모든 층';}
  }
  if(sp==='N'&&use==='training'&&A>=600){sp='U';spb='제1호라목5)마)';spw='숙박이 가능한 수련시설이면 바닥면적 합계 600㎡ 이상 → 모든 층';}
  var spNote=(use==='neigh'&&A>=600)?' (단, 조산원·산후조리원 용도 600㎡ 이상이면 의무, 제1호라목5)가))':((use==='factory'||use==='warehouse')?' (단, 랙식 창고·특수가연물·지붕/외벽 불연 여부에 따라 의무 가능, 제1호라목8)~10))':'');
    if(sp==='Y') why('sp',SY,pre+spb,spw); else if(sp==='U') why('sp',SU,pre+spb,spw); else why('sp',SN,pre+'제1호라목','층수·면적·용도 기준 미달'+spNote);

  /* 4 간이스프링클러 제1호마목 */
  var ss='N',ssb='',ssw='';
  if(use==='row'){ss='Y';ssb='제1호마목1)';ssw='연립·다세대주택 → 주택전용 간이스프링클러설비';}
  else if(use==='neigh'){ if(A>=1000){ss='Y';ssb='제1호마목2)가)';ssw='근린생활시설 바닥면적 합계 1천㎡ 이상 → 모든 층';} else {ss='U';ssb='제1호마목2)나)·다)';ssw='의원·치과의원·한의원(입원실·인공신장실), 조산원·산후조리원(600㎡ 미만)이 있으면 의무';} }
  else if(use==='medical'&&A<600){ss='Y';ssb='제1호마목3)가)';ssw='병원급 바닥면적 합계 600㎡ 미만(정신의료기관·의료재활시설은 기준 다름)';}
  else if(use==='edu'&&A>=100){ss='U';ssb='제1호마목4)';ssw='교육연구시설 안 합숙소 연면적 100㎡ 이상이면 모든 층';}
  else if(use==='elder'){ if(A>=300&&A<600){ss='Y';ssb='제1호마목5)나)';ssw='노유자 시설 바닥면적 합계 300㎡ 이상 600㎡ 미만';} else {ss='U';ssb='제1호마목5)가)·다)';ssw='노유자 생활시설이면 규모와 상관없이 의무, 300㎡ 미만은 창살 여부 확인';} }
  else if(use==='lodging'&&A>=300&&A<600){ss='Y';ssb='제1호마목6)';ssw='숙박시설 바닥면적 합계 300㎡ 이상 600㎡ 미만';}
  else if(use==='complex'&&A>=1000){ss='U';ssb='제1호마목8)';ssw='별표 2 제30호나목 복합건축물(주택+근린생활 등)이면 연면적 1천㎡ 이상 모든 층';}
  if(ss!=='N'&&sp==='Y') ssw+=' / 스프링클러설비를 설치하면 면제될 수 있음(별표 5 확인)';
  if(ss==='Y') why('ssp',SY,pre+ssb,ssw); else if(ss==='U') why('ssp',SU,pre+ssb,ssw); else why('ssp',SN,pre+'제1호마목','용도·면적 기준 미달');

  /* 5 옥외소화전 제1호사목 */
  if(use==='apt') why('ohyd',SN,pre+'제1호사목','아파트등은 제외');
  else {
    var k=Math.min(NF,2), hi=Math.min(A, FM===null?A:FM*k), lo=(uni&&FM!==null)?FM*k:(NF<=2?A-(BS||0):0);
    if(lo>=9000) why('ohyd',SY,pre+'제1호사목1)','지상 1·2층 바닥면적 합계 9천㎡ 이상');
    else if(hi<9000) why('ohyd',SN,pre+'제1호사목1)','지상 1·2층 바닥면적 합계 9천㎡ 미만(같은 구 내 연소 우려 건물은 합산)');
    else why('ohyd',SU,pre+'제1호사목1)','지상 1·2층 바닥면적 합계가 9천㎡ 이상인지 확인 필요');
  }

  /* 6 자동화재탐지 제2호다목 */
  var ad='N',adb='',adw='';
  if(['apt','dorm','lodging'].indexOf(use)>=0){ad='Y';adb='제2호다목1)';adw='아파트등·기숙사·숙박시설 → 모든 층';}
  else if(NF>=6){ad='Y';adb='제2호다목2)';adw='층수 6층 이상 → 모든 층';}
  else if(['neigh','medical','amuse','complex'].indexOf(use)>=0&&A>=600){ad='Y';adb='제2호다목3)';adw='연면적 600㎡ 이상 → 모든 층'+(use==='neigh'?'(목욕장은 1천㎡ 기준)':'')+(use==='medical'?'(정신의료기관·요양병원은 8) 기준)':'');}
  else if(['culture','religion','sales','transport','sports','office','factory','warehouse'].indexOf(use)>=0&&A>=1000){ad='Y';adb='제2호다목4)';adw='연면적 1천㎡ 이상 → 모든 층';}
  else if((use==='edu'||use==='training')&&A>=2000){ad='Y';adb='제2호다목5)';adw='연면적 2천㎡ 이상 → 모든 층(숙박시설 있는 수련시설은 7) 기준)';}
  else if(use==='elder'){ if(A>=400){ad='Y';adb='제2호다목7)';adw='노유자 시설 연면적 400㎡ 이상 → 모든 층';} else {ad='U';adb='제2호다목6)';adw='노유자 생활시설이면 규모와 상관없이 모든 층';} }
  else if(use==='medical'){ad='U';adb='제2호다목8)';adw='요양병원·정신의료기관이면 규모와 상관없이 의무가 될 수 있음';}
  else if(use==='neigh'){ad='U';adb='제2호다목12)';adw='조산원·산후조리원이면 의무';}
  else if(use==='sales'){ad='U';adb='제2호다목9)';adw='전통시장이면 의무';}
  else if(use==='training'&&P!==null&&P>=100){ad='U';adb='제2호다목7)';adw='숙박시설이 있는 수련시설로 수용인원 100명 이상이면 의무';}
  if(ad==='N'&&NB>0) {ad='U';adb='제2호다목15)';adw='지하 차고·주차장 면적 합계가 200㎡ 이상이면 건축물 모든 층 의무';}
  if(ad==='Y') why('adet',SY,pre+adb,adw); else if(ad==='U') why('adet',SU,pre+adb,adw); else why('adet',SN,pre+'제2호다목','용도·면적 기준 미달'+(use==='row'?' (연립·다세대는 연동형 단독경보형 감지기 의무, 제2호가목5))':''));

  /* 7 비상경보 제2호나목 */
  var al=or3(A>=400?'Y':'N', bFloor(use==='culture'?100:150));
  if(al==='Y') why('alarm',SY,pre+'제2호나목1)·2)','연면적 400㎡ 이상 또는 지하층·무창층 바닥면적 150㎡(공연장 100㎡) 이상 → 모든 층'+(ad==='Y'?' / 자동화재탐지설비를 설치하면 면제될 수 있음(별표 5 확인)':''));
  else if(al==='U') why('alarm',SU,pre+'제2호나목2)','지하층 층별 바닥면적 150㎡ 이상 여부 확인 필요');
  else why('alarm',SN,pre+'제2호나목','연면적 400㎡ 미만·지하층 기준 미달(근로자 50명 이상 옥내 작업장은 의무)');

  /* 8 자동화재속보 제2호사목 */
  var tl='N',tlb='',tlw='';
  if(use==='medical'){tl='Y';tlb='제2호사목6)가)';tlw='종합병원·병원·치과병원·한방병원·요양병원';}
  else if(use==='elder'){ if(FM!==null&&FM>=500){tl='Y';tlb='제2호사목2)';tlw='노유자 시설로 바닥면적 500㎡ 이상인 층이 있음';} else {tl='U';tlb='제2호사목1)·2)';tlw='노유자 생활시설이거나 바닥면적 500㎡ 이상인 층이 있으면 의무';} }
  else if(use==='training'&&(FM===null||FM>=500)){tl='U';tlb='제2호사목3)';tlw='숙박시설이 있는 수련시설로 바닥면적 500㎡ 이상인 층이 있으면 의무';}
  else if(use==='neigh'){tl='U';tlb='제2호사목5)';tlw='입원실 있는 의원·치과의원·한의원, 조산원·산후조리원이면 의무';}
  else if(use==='sales'){tl='U';tlb='제2호사목7)';tlw='전통시장이면 의무';}
  if(tl!=='N'&&b.watch24) tlw+=' / 방재실 24시간 감시 인원이 있으면 설치하지 않을 수 있음(같은 목 단서)';
  if(tl==='Y') why('tel',SY,pre+tlb,tlw); else if(tl==='U') why('tel',SU,pre+tlb,tlw); else why('tel',SN,pre+'제2호사목','해당 용도 아님');

  /* 9 비상방송 제2호바목 */
  if(A>=3500||NF>=11||NB>=3) why('bcast',SY,pre+'제2호바목',(A>=3500?'연면적 3천5백㎡ 이상':NF>=11?'층수 11층 이상':'지하층 3층 이상')+' → 모든 층'+(ad==='Y'?'':''));
  else why('bcast',SN,pre+'제2호바목','연면적 3천5백㎡ 미만, 11층 미만, 지하 3층 미만');

  /* 10 시각경보기 제2호라목 */
  var VU=['neigh','culture','religion','sales','transport','medical','elder','sports','office','lodging','amuse'];
  if(VU.indexOf(use)>=0){ if(ad==='Y') why('visual',SY,pre+'제2호라목','자동화재탐지설비 대상 + 해당 용도'); else if(ad==='U') why('visual',SU,pre+'제2호라목','자동화재탐지설비 대상이면 의무'); else why('visual',SN,pre+'제2호라목','자동화재탐지설비 대상 아님'); }
  else if(use==='warehouse'||use==='edu'||use==='complex'||use==='factory'){ why('visual',ad==='N'?SN:SU,pre+'제2호라목',ad==='N'?'자동화재탐지설비 대상 아님':(use==='warehouse'?'물류터미널이면 의무':use==='edu'?'도서관이면 의무':use==='factory'?'리튬1차 전지공장이면 의무':'복합건축물 안 해당 용도 부분 기준 적용(비고 1)')); }
  else why('visual',SN,pre+'제2호라목','시각경보기 대상 용도 아님');

  /* 11 유도등 제3호다목 */
  why('exitlight',SY,pre+'제3호다목1)','피난구유도등·통로유도등·유도표지는 모든 특정소방대상물'+(['culture','religion','sports'].indexOf(use)>=0?' / 객석유도등도 의무(제3호다목2))':'')+(use==='amuse'?' / 유흥주점(무대 있는 카바레·나이트클럽 등)은 객석유도등':''));

  /* 12 비상조명등 제3호라목 */
  if(NT>=5&&A>=3000) why('emlight',use==='warehouse'?SU:SY,pre+'제3호라목1)','지하 포함 5층 이상 + 연면적 3천㎡ 이상 → 모든 층'+(use==='warehouse'?' (창고·하역장은 제외)':''));
  else { var el=bFloor(450); if(el==='Y') why('emlight',SY,pre+'제3호라목2)','지하층 바닥면적 450㎡ 이상 → 해당 층'); else if(el==='U') why('emlight',SU,pre+'제3호라목2)','지하층 층별 바닥면적 450㎡ 이상 여부 확인 필요'); else why('emlight',SN,pre+'제3호라목','층수·면적 기준 미달(무창층 450㎡ 이상은 따로 확인)'); }

  /* 13 피난기구 제3호가목 */
  if(NB>0||NF>=3||(use==='elder'&&NF>=1)) why('escape',SY,pre+'제3호가목','모든 층에 설치하되 피난층·지상 1·2층'+(use==='elder'?'(노유자 시설은 피난층이 아닌 1·2층 포함)':'')+'·11층 이상 층은 제외'+(NF>=3?' → 3~'+Math.min(NF,10)+'층':'')+(NB>0?' 및 지하층':''));
  else why('escape',SN,pre+'제3호가목','지상 2층 이하·지하층 없음(피난층·1·2층 제외)');

  /* 14 제연 제5호가목 */
  var sm=[];
  if(['neigh','sales','transport','lodging','amuse','medical','elder'].indexOf(use)>=0&&BS!==null&&BS>=1000) sm.push('지하층을 해당 용도로 쓰는 바닥면적 합계 1천㎡ 이상이면 해당 부분(제5호가목3))');
  if(['culture','religion','sports'].indexOf(use)>=0) sm.push('무대부 200㎡ 이상·영화상영관 수용인원 100명 이상이면 해당 부분(제5호가목1)·2))');
  if(NF>=11||NB>=3||(H!==null&&H>31)) sm.push('특별피난계단·비상용(피난용) 승강기 승강장이 있으면 부속실 제연 의무(제5호가목7)'+(use==='apt'?', 갓복도형 아파트는 제외':'')+')');
  if(sm.length) why('smoke',SU,pre+'제5호가목',sm.join(' / ')); else why('smoke',SN,pre+'제5호가목','해당 조건 없음');

  /* 15 연결송수관 제5호나목 */
  if(NF>=5&&A>=6000) why('standpipe',SY,pre+'제5호나목1)','5층 이상 + 연면적 6천㎡ 이상 → 모든 층');
  else if(NT>=7) why('standpipe',SY,pre+'제5호나목2)','지하층 포함 7층 이상 → 모든 층');
  else if(NB>=3&&BS!==null&&BS>=1000) why('standpipe',SY,pre+'제5호나목3)','지하 3층 이상 + 지하층 바닥면적 합계 1천㎡ 이상 → 모든 층');
  else if(NB>=3&&BS===null) why('standpipe',SU,pre+'제5호나목3)','지하층 바닥면적 합계 확인 필요');
  else why('standpipe',SN,pre+'제5호나목','층수·면적 기준 미달');

  /* 16 연결살수 제5호다목 */
  var ls='N',lsw='',lsb='';
  if((use==='sales'||use==='transport')&&A>=1000){ls='Y';lsb='제5호다목1)';lsw='판매·운수시설 바닥면적 합계 1천㎡ 이상 → 해당 시설';}
  else if(use==='warehouse'&&A>=1000){ls='U';lsb='제5호다목1)';lsw='물류터미널이면 1천㎡ 이상 의무';}
  if(ls==='N'&&NB>0){
    if(BS===null){ls='U';lsb='제5호다목2)';lsw='지하층 바닥면적 합계 150㎡ 이상이면 지하층 모든 층';}
    else if(BS>=700){ls='Y';lsb='제5호다목2)';lsw='지하층 바닥면적 합계 '+BS+'㎡ → 지하층 모든 층(피난층으로 주출입구가 도로에 접하면 제외)';}
    else if(BS>=150){ if(use==='apt'||use==='edu'){ls='U';lsb='제5호다목2) 단서';lsw='국민주택규모 이하 아파트 대피시설 지하층·학교 지하층은 700㎡ 기준';} else {ls='Y';lsb='제5호다목2)';lsw='지하층 바닥면적 합계 150㎡ 이상 → 지하층 모든 층(피난층으로 주출입구가 도로에 접하면 제외)';} }
  }
  if(ls!=='N'&&sp!=='N') lsw+=' / 스프링클러설비 등을 설치하면 면제될 수 있음(별표 5 확인)';
  if(ls==='Y') why('sprinkle',SY,pre+lsb,lsw); else if(ls==='U') why('sprinkle',SU,pre+lsb,lsw); else why('sprinkle',SN,pre+'제5호다목','지하층 없음 또는 기준 미달');

  /* 17 비상콘센트 제5호라목 */
  var oc=[];
  if(NF>=11) oc.push('11층 이상의 층(제5호라목1))');
  if(NB>=3&&BS!==null&&BS>=1000) oc.push('지하층의 모든 층(제5호라목2))');
  if(oc.length) why('outlet',SY,pre+'제5호라목',oc.join(', '));
  else if(NB>=3&&BS===null) why('outlet',SU,pre+'제5호라목2)','지하층 바닥면적 합계 확인 필요');
  else why('outlet',SN,pre+'제5호라목','11층 미만, 지하 3층·1천㎡ 기준 미달');

  /* 18 무선통신보조 제5호마목 */
  var rc=[];
  if(BS!==null&&(BS>=3000||(NB>=3&&BS>=1000))) rc.push('지하층의 모든 층(제5호마목2))');
  if(NF>=30) rc.push('16층 이상 부분의 모든 층(제5호마목5))');
  if(rc.length) why('radio',SY,pre+'제5호마목',rc.join(', '));
  else if(NB>0&&BS===null) why('radio',SU,pre+'제5호마목2)','지하층 바닥면적 합계 확인 필요');
  else why('radio',SN,pre+'제5호마목','지하층 3천㎡ 미만, 30층 미만 등 기준 미달');

  /* 관리 등급 */
  var G=grade(b,{A:A,NF:NF,NT:NT,H:H,hyd:R.hyd.s,sp:R.sp.s,ssp:R.ssp.s,ad:R.adet.s,use:use});
  var I=inspect(b,G,R,A);
  return {fac:R,grade:G,insp:I};
}

function grade(b,c){
  var p='화재예방법 시행령 별표 4 ', apt=c.use==='apt';
  if(apt&&(c.NF>=50||(c.H!==null&&c.H>=200))) return {g:'특급',basis:p+'제1호가목1)',why:'50층 이상 또는 높이 200m 이상 아파트'};
  if(!apt&&(c.NT>=30||(c.H!==null&&c.H>=120))) return {g:'특급',basis:p+'제1호가목2)',why:'지하 포함 30층 이상 또는 높이 120m 이상'};
  if(!apt&&c.A>=100000) return {g:'특급',basis:p+'제1호가목3)',why:'연면적 10만㎡ 이상'};
  if(apt&&(c.NF>=30||(c.H!==null&&c.H>=120))) return {g:'1급',basis:p+'제2호가목1)',why:'30층 이상 또는 높이 120m 이상 아파트'};
  if(!apt&&c.use!=='row'&&c.A>=15000) return {g:'1급',basis:p+'제2호가목2)',why:'연면적 1만5천㎡ 이상'};
  if(!apt&&c.NF>=11) return {g:'1급',basis:p+'제2호가목3)',why:'지상 11층 이상'};
  var Y='의무',U='확인 필요';
  if(apt){
    if(c.hyd===Y||c.sp===Y) return {g:'2급',basis:p+'제3호가목4)',why:'옥내소화전 또는 스프링클러 설치 대상 공동주택(공동주택관리법상 의무관리 공동주택으로 한정, 확인 필요)'};
  } else if(c.hyd===Y||c.sp===Y) return {g:'2급',basis:p+'제3호가목1)',why:'옥내소화전 또는 스프링클러설비 설치 대상'};
  var two=(c.hyd===U||c.sp===U);
  if((c.ssp===Y&&c.use!=='row')||c.ad===Y) return {g:two?'3급 이상(2급 확인 필요)':'3급',basis:p+'제4호가목',why:(c.ad===Y?'자동화재탐지설비':'간이스프링클러설비')+' 설치 대상'+(two?' / 옥내소화전·스프링클러 판정이 확인 필요라 2급일 수 있음':'')};
  if(two||c.ad===U||(c.ssp===U&&c.use!=='row')) return {g:'확인 필요',basis:p+'제3호·제4호',why:'옥내소화전·스프링클러·간이스프링클러·자동화재탐지설비 판정 중 확인 필요 항목이 있어 등급을 단정하지 않음'};
  return {g:'해당 없음',basis:p,why:'특급·1급·2급·3급 범위에 들지 않음(물분무등·가스시설·지하구 등은 따로 확인)'};
}

function inspect(b,G,R,A){
  var p='소방시설법 시행규칙 별표 3 ';
  var g=G.g, isMgr=g!=='해당 없음'&&g!=='확인 필요', special=g==='특급';
  var comp='N', compWhy=[];
  if(R.sp.s==='의무'){comp='Y';compWhy.push('스프링클러설비 설치(제3호가목2))');}
  else if(R.sp.s==='확인 필요'){comp='U';compWhy.push('스프링클러설비 판정 확인 필요');}
  if(b.multi&&A>=2000){comp='Y';compWhy.push('다중이용업 영업장 + 연면적 2,000㎡ 이상(제3호가목4))');}
  else if(b.multi){compWhy.push('다중이용업 기준(연면적 2,000㎡) 미달');}
  if(b.public&&A>=1000&&(R.hyd.s==='의무'||R.adet.s==='의무')){comp='Y';compWhy.push('공공기관 연면적 1,000㎡ 이상 + 옥내소화전 또는 자동화재탐지설비(제3호가목6))');}
  if(comp!=='Y') compWhy.push('물분무등소화설비(호스릴 제외) 설치 + 연면적 5,000㎡ 이상이면 종합점검 대상(제3호가목3), 이번 단계 미판정)');
  var act;
  if(special) act={s:'제외',why:'특급 소방안전관리대상물은 작동점검 대상에서 제외, 종합점검 반기 1회(제2호가목3), 제3호다목1))'};
  else if(isMgr||comp==='Y') act={s:'대상',why:'소방안전관리자 선임 대상물(제2호가목) → 연 1회 이상'};
  else if(g==='확인 필요') act={s:'확인 필요',why:'관리 등급이 확인 필요라 작동점검 대상 여부도 확인 필요'};
  else act={s:'제외',why:'소방안전관리자를 선임하지 않는 대상은 작동점검 제외(제2호가목1))'};
  var who = (R.ssp.s==='의무'||R.adet.s==='의무')&&!(R.hyd.s==='의무'||R.sp.s==='의무')
    ? '작동점검: 관계인, 관리업 소방시설관리사, 특급점검자, 선임된 관리사·기술사(제2호나목1))'
    : '작동점검: 관리업 소방시설관리사, 소방안전관리자로 선임된 관리사·기술사(제2호나목2))';
  who += ' / 종합점검: 관리업 소방시설관리사, 선임된 관리사·기술사(제3호나목)';
  /* 점검 달 계산 */
  var sched=[], d=b.approval?new Date(b.approval+'T00:00:00'):null, now=new Date(), Y=now.getFullYear();
  if(d&&!isNaN(d)){
    var m=d.getMonth()+1, ay=d.getFullYear();
    if(ay>=Y) sched.push('사용승인 다음 해부터 정기 점검(비고 2). 새 건물은 사용 가능일부터 60일 안에 최초점검(제3호라목1))');
    else if(comp==='Y'){
      sched.push(Y+'년 '+m+'월: 종합점검(사용승인일이 속하는 달, 제3호라목2))');
      var am=((m-1+6)%12)+1;
      if(special) sched.push(Y+'년 '+am+'월 무렵: 종합점검 2회째(특급은 반기 1회, 제3호다목1))');
      else sched.push((m+6>12?Y+1:Y)+'년 '+am+'월: 작동점검(종합점검 받은 달부터 6개월이 되는 달, 제2호라목1))');
    } else if(act.s==='대상'){
      sched.push(Y+'년 '+m+'월 말일까지: 작동점검(사용승인일이 속하는 달의 말일까지, 제2호라목2))');
      if(comp==='U') sched.push('종합점검 대상이면: '+Y+'년 '+m+'월 종합점검 + '+(((m-1+6)%12)+1)+'월 작동점검');
    } else sched.push('점검 대상 여부부터 확인 필요');
  } else sched.push('사용승인일을 넣으면 올해 점검 달을 계산합니다.');
  return {act:act,comp:{s:comp==='Y'?'대상':comp==='U'?'확인 필요':'해당 없음',why:compWhy.join(' / ')},who:who,sched:sched,basis:p};
}
if(typeof module!=='undefined') module.exports={judge:judge,USES:USES,FAC:FAC,FAC_NAME:FAC_NAME};
