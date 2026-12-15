// Aba Pronampe — negociação (também controla a troca de abas)
{
const $=id=>document.getElementById(id);
const IDS=['p_dt','p_pv','p_n','p_c','p_sp','p_sel','p_k','p_sd','p_at','p_sit','p_nc','p_jc','p_nt','p_max','p_ds','p_fm','p_an','p_ar'];
const SAMPLE={p_dt:'2023-05-10',p_pv:'150.000,00',p_n:'48',p_c:'12',p_sp:'6',p_sel:'13,75',p_k:'18',p_sd:'',p_at:'9.800,00',p_sit:'atraso',p_nc:'6',p_jc:'cap',p_nt:'48',p_max:'72',p_ds:'50',p_fm:'parc',p_an:'24',p_ar:'1,2'};
const DEF={p_dt:'',p_pv:'',p_n:'',p_c:'',p_sp:'6',p_sel:'13,75',p_k:'',p_sd:'',p_at:'',p_sit:'dia',p_nc:'0',p_jc:'cap',p_nt:'',p_max:'72',p_ds:'',p_fm:'vista',p_an:'',p_ar:''};
const KS='pronampe-negociacao-v1';
const put=o=>{for(const k of IDS)$(k).value=o[k]??''};
const get=()=>{const o={};for(const k of IDS)o[k]=$(k).value;return o};
function num(s){s=String(s||'').trim().replace(/[R$\s%]/g,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return Number(s)}
const brl=v=>isFinite(v)?v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'—';
const pct=(v,d=2)=>isFinite(v)?(v*100).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})+'%':'—';
const price=(pv,i,n)=>n<=0?NaN:i===0?pv/n:pv*i/(1-Math.pow(1+i,-n));
function pDate(s){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null}
function addM(d,k){const r=new Date(d.getFullYear(),d.getMonth()+k,1);const l=new Date(r.getFullYear(),r.getMonth()+1,0).getDate();r.setDate(Math.min(d.getDate(),l));return r}
function mBetween(a,b){let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(b.getDate()<a.getDate())m--;return Math.max(0,m)}
const fd=d=>d?d.toLocaleDateString('pt-BR'):'—';
function bar(lab,val,w,cls){return `<div class="bar"><div class="t"><span>${lab}</span><b>${val}</b></div><div class="tr"><div class="fl ${cls||''}" style="width:${Math.max(0,Math.min(100,w)).toFixed(1)}%"></div></div></div>`}

let L=null;
function calc(){
  const o=get();
  try{localStorage.setItem(KS,JSON.stringify(o))}catch(e){}
  const pv=num(o.p_pv),n=Math.round(num(o.p_n)),c=Math.max(0,Math.round(num(o.p_c))||0),k=Math.max(0,Math.round(num(o.p_k))||0);
  const sp=num(o.p_sp)/100,sel=num(o.p_sel)/100,at=num(o.p_at)||0;
  const nc=Math.max(0,Math.round(num(o.p_nc))||0),nt=Math.round(num(o.p_nt)),mx=Math.round(num(o.p_max))||72;
  const ds=Math.min(100,Math.max(0,num(o.p_ds)||0))/100,an=Math.round(num(o.p_an)),ar=(num(o.p_ar)||0)/100;
  const ia=sel+sp,i=Math.pow(1+ia,1/12)-1;
  if(!(pv>0&&n>0&&isFinite(ia))){return blank('Informe valor contratado, prazo, spread e Selic.')}
  const m=Math.max(1,n-c);
  let sd=num(o.p_sd),est=false;
  if(!(sd>0)){const s0=pv*Math.pow(1+i,c),p0=price(s0,i,m),kk=Math.min(k,m);sd=Math.max(0,s0*Math.pow(1+i,kk)-p0*(Math.pow(1+i,kk)-1)/i);est=true}
  const nrest=Math.max(1,m-k);
  const pAt=price(sd,i,nrest);
  const B=sd+at;
  const T=nt>0?nt:nrest;
  const Bc=o.p_jc==='cap'?B*Math.pow(1+i,nc):B;
  const pAl=price(Bc,i,T);
  const jCar=o.p_jc==='pag'?B*i:0;
  const totAl=jCar*nc+pAl*T;
  const totAt=pAt*nrest+at;
  const V=B*(1-ds);
  const acParc=o.p_fm==='parc'&&an>0;
  const pAc=acParc?price(V,ar,an):V;
  const totAc=acParc?pAc*an:V;
  const d0=pDate(o.p_dt),today=new Date();today.setHours(0,0,0,0);
  const decorr=d0?mBetween(d0,today):NaN;
  const totPrazo=isFinite(decorr)?decorr+nc+T:NaN;
  const honra=o.p_sit==='honra';

  const rows=[];let s=B;
  for(let j=1;j<=nc+T&&j<=600;j++){
    const dv=addM(today,j),jur=s*i;let pr,am;
    if(j<=nc){if(o.p_jc==='pag'){pr=jur;am=0}else{pr=0;am=-jur}}
    else{pr=pAl;am=pr-jur}
    s=Math.max(0,s-am);
    rows.push({j,dv,f:j<=nc?'Carência':'Amortização',pr,jur,am,s});
  }
  L={o,pv,n,c,k,sp,sel,ia,i,sd,est,at,B,nrest,pAt,nc,T,pAl,jCar,totAl,totAt,ds,V,acParc,an,ar,pAc,totAc,decorr,totPrazo,mx,honra,rows};

  if(honra){
    $('pkLab').textContent='Acordo após a honra do FGO';
    $('pkVal').textContent=acParc?brl(pAc)+'/mês':brl(V);
    $('pkSub').textContent=`${pct(ds,0)} de desconto sobre ${brl(B)}${acParc?` · ${an}× a ${pct(ar)} a.m. · total ${brl(totAc)}`:' · pagamento à vista'}`;
  }else{
    $('pkLab').textContent='Nova parcela no alongamento';
    $('pkVal').textContent=brl(pAl);
    const red=pAt>0?1-pAl/pAt:NaN;
    $('pkSub').textContent=`${T} parcelas${nc?` após ${nc} meses de carência`:''} · ${isFinite(red)?(red>=0?'redução de '+pct(red,0):'aumento de '+pct(-red,0))+' sobre a parcela atual':''}`;
  }
  $('pkAt').textContent=brl(pAt);
  $('pkB').textContent=brl(B);

  const over=sp>0.06+1e-9;
  $('pTeto').innerHTML=`<span class="ver ${over?'no':'ok'}">${over?'Spread acima do teto legal':'Dentro do teto legal'}</span>`+
    bar('Taxa do contrato hoje',`${pct(sel)} + ${pct(sp)} = ${pct(ia)} a.a. · ${pct(i)} a.m.`,ia/Math.max(ia,sel+0.06)*100,over?'r':'c')+
    bar('Teto (Selic + 6%)',pct(sel+0.06)+' a.a.',(sel+0.06)/Math.max(ia,sel+0.06)*100,'')+
    `<p>${over?'O spread excedente pode ser questionado à parte, além da negociação.':'Juros dentro do programa: a negociação é sobre prazo, carência e, após a honra, desconto.'}</p>`;

  const pm=Math.max(pAt,pAl,acParc?pAc:0)||1, tm=Math.max(totAt,totAl,totAc)||1;
  $('pBars').innerHTML=
    '<p style="margin:0 0 4px;font-weight:700;font-size:14px">Parcela mensal</p>'+
    bar('Contrato atual',brl(pAt),pAt/pm*100,'c')+
    bar('Alongamento',brl(pAl),pAl/pm*100,'')+
    (acParc?bar('Acordo pós-honra',brl(pAc),pAc/pm*100,''):'')+
    '<p style="margin:14px 0 4px;font-weight:700;font-size:14px">Total a pagar daqui em diante</p>'+
    bar('Contrato atual (+ atraso)',brl(totAt),totAt/tm*100,'c')+
    bar('Alongamento',brl(totAl),totAl/tm*100,'')+
    bar('Acordo pós-honra'+(acParc?'':' (à vista)'),brl(totAc),totAc/tm*100,'');

  const kv=[
    ['Saldo devedor'+(est?' (estimado)':''),brl(sd)],
    ['Valor em atraso',brl(at)],
    ['Parcelas restantes no contrato',String(nrest)],
    ['Juros na carência',nc?(o.p_jc==='cap'?'capitalizados: '+brl(Bc-B):brl(jCar)+'/mês'):'sem carência'],
    ['Saldo ao fim da carência',brl(Bc)],
    ['Custo extra do alongamento',brl(totAl-totAt)],
    ['Valor do acordo com desconto',brl(V)],
    ['Prazo total desde a contratação',isFinite(totPrazo)?totPrazo+' meses':'informe a data','tot']
  ];
  $('pKv').innerHTML=kv.map(([a,b,c])=>`<span class="${c||''}">${a}</span><b class="${c||''}">${b}</b>`).join('');
  let w=[];
  if(isFinite(totPrazo)&&totPrazo>mx)w.push(`O alongamento leva o contrato a ${totPrazo} meses desde a contratação, acima do máximo de ${mx}. Reduza a carência ou o prazo, ou confirme a regra aplicável à operação.`);
  if(honra)w.push('Contrato honrado: o banco normalmente não alonga, apenas negocia com desconto.');
  if(est)w.push('Saldo estimado pela Price com juros capitalizados na carência original; use o valor do extrato quando tiver.');
  $('pWarn').textContent=w.join(' ');

  $('ptb').innerHTML=rows.map(r=>`<tr><td>${r.j}</td><td>${fd(r.dv)}</td><td>${r.f}</td><td>${brl(r.pr)}</td><td>${brl(r.jur)}</td><td>${brl(r.am)}</td><td>${brl(r.s)}</td></tr>`).join('');
  const sj=rows.reduce((a,r)=>a+r.jur,0),spr=rows.reduce((a,r)=>a+r.pr,0);
  $('ptf').innerHTML=`<tr><td>Total</td><td></td><td>${rows.length} meses</td><td>${brl(spr)}</td><td>${brl(sj)}</td><td></td><td></td></tr>`;
}
function blank(msg){L=null;$('pkVal').textContent='—';$('pkSub').textContent=msg;for(const id of ['pkAt','pkB'])$(id).textContent='—';for(const id of ['pTeto','pBars','pKv','ptb','ptf'])$(id).innerHTML='';$('pWarn').textContent=''}

function proposta(){
  if(!L)return '';
  const o=L.o,d=pDate(o.p_dt);
  let t=`Operação Pronampe${d?' contratada em '+fd(d):''}, no valor de ${brl(L.pv)}, prazo de ${L.n} meses com ${L.c} de carência, à taxa de Selic + ${pct(L.sp)} a.a. (hoje ${pct(L.ia)} a.a., ${pct(L.i)} a.m.). Saldo devedor ${L.est?'estimado ':''}de ${brl(L.sd)}${L.at>0?`, com ${brl(L.at)} em atraso`:''}, e parcela atual de ${brl(L.pAt)}.`;
  if(L.honra){t+=` Considerando a honra da garantia pelo FGO, propõe-se a quitação com desconto de ${pct(L.ds,0)}, no valor de ${brl(L.V)}${L.acParc?`, em ${L.an} parcelas de ${brl(L.pAc)}`:' à vista'}.`}
  else{t+=` Propõe-se o alongamento do saldo de ${brl(L.B)}${L.nc?`, com carência de ${L.nc} meses (juros ${o.p_jc==='cap'?'capitalizados':'pagos mensalmente'})`:''}, em ${L.T} parcelas de ${brl(L.pAl)}, mantida a taxa do programa.`}
  if(L.sp>0.06+1e-9)t+=` Registre-se que o spread contratado supera o limite de 6% a.a. do art. 3º, I, da Lei 13.999/2020.`;
  return t;
}
function tsv(){
  if(!L)return '';
  const f=v=>v.toFixed(2).replace('.',',');
  return ['Mês','Vencimento','Fase','Prestação','Juros','Amortização','Saldo'].join('\t')+'\n'+L.rows.map(r=>[r.j,fd(r.dv),r.f,f(r.pr),f(r.jur),f(r.am),f(r.s)].join('\t')).join('\n');
}
async function copy(txt,ok){
  const m=$('pMsg');if(!txt){m.textContent='Preencha o cálculo primeiro.';return}
  try{await navigator.clipboard.writeText(txt);m.textContent=ok}
  catch(e){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();let d=false;try{d=document.execCommand('copy')}catch(_){}ta.remove();m.textContent=d?ok:'Não foi possível copiar neste navegador.'}
  setTimeout(()=>{m.textContent=''},3000);
}
$('pcTxt').addEventListener('click',()=>copy(proposta(),'Proposta copiada.'));
$('pcTab').addEventListener('click',()=>copy(tsv(),'Tabela copiada — cole no Excel ou no Word.'));
$('fp').addEventListener('input',()=>{$('pNote').hidden=true;calc()});
$('fp').addEventListener('change',calc);
$('fp').addEventListener('submit',e=>e.preventDefault());
$('bSample').addEventListener('click',()=>{if(location.hash!=='#pronampe')return;put(SAMPLE);$('pNote').hidden=false;calc()});
$('bReset').addEventListener('click',()=>{if(location.hash!=='#pronampe')return;put(DEF);$('pNote').hidden=true;calc()});

const HEAD={rev:['Revisional bancária','Compare a taxa do contrato com a média do Bacen, retire tarifas indevidas e veja quanto o cliente pagou a mais, parcela a parcela.'],
  pro:['Negociação Pronampe','Simule o alongamento com nova carência, confira o teto Selic + 6% e calcule o acordo com desconto depois da honra do FGO.']};
function route(){
  const pro=location.hash==='#pronampe';
  $('v-rev').hidden=pro;$('v-pro').hidden=!pro;
  $('tbRev').setAttribute('aria-selected',String(!pro));$('tbPro').setAttribute('aria-selected',String(pro));
  const h=HEAD[pro?'pro':'rev'];$('hT').textContent=h[0];$('hP').textContent=h[1];
}
window.addEventListener('hashchange',route);

let saved=null;try{saved=JSON.parse(localStorage.getItem(KS)||'null')}catch(e){}
if(saved){put(Object.assign({},DEF,saved));$('pNote').hidden=true}else put(SAMPLE);
calc();route();
}
