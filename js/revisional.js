// Aba Revisional bancária
{
const $=id=>document.getElementById(id);
const TAR=[['cad','Tarifa de cadastro'],['ava','Avaliação do bem'],['reg','Registro do contrato'],['seg','Seguro prestamista'],['cap','Título de capitalização'],['out','Outras tarifas']];
$('tars').innerHTML=TAR.map(([k,l])=>`<div class="tar"><span>${l}</span><input type="text" inputmode="decimal" id="t_${k}" aria-label="${l} (R$)" placeholder="R$ 0,00"><label class="chk"><input type="checkbox" id="x_${k}"> Excluir</label></div>`).join('');

const SAMPLE={mod:'Financiamento de veículo — PF',dt:'2024-03-15',pv:'52.000,00',n:'48',pmt:'2.031,90',k:'14',im:'2,89',ia:'40,76',tm:'1,79',met:'price',apl:'abus',lim:'1,5',cm:'0,4',dob:false,
  t_cad:'850,00',t_ava:'450,00',t_reg:'280,00',t_seg:'1.900,00',t_cap:'',t_out:'',x_cad:false,x_ava:true,x_reg:false,x_seg:true,x_cap:false,x_out:false};
const DEF={mod:'Financiamento de veículo — PF',dt:'',pv:'',n:'',pmt:'',k:'',im:'',ia:'',tm:'',met:'price',apl:'abus',lim:'1,5',cm:'0',dob:false,t_cad:'',t_ava:'',t_reg:'',t_seg:'',t_cap:'',t_out:'',x_cad:false,x_ava:false,x_reg:false,x_seg:false,x_cap:false,x_out:false};
const KEYS=Object.keys(DEF);
const KS='revisional-bancaria-v1';

function put(o){for(const k of KEYS){const e=$(k);if(!e)continue;if(e.type==='checkbox')e.checked=!!o[k];else e.value=o[k]??''}}
function get(){const o={};for(const k of KEYS){const e=$(k);o[k]=e.type==='checkbox'?e.checked:e.value}return o}
function num(s){s=String(s||'').trim().replace(/[R$\s%]/g,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return Number(s)}
const brl=v=>isFinite(v)?v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'—';
const pct=(v,d=2)=>isFinite(v)?(v*100).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})+'%':'—';
const price=(pv,i,n)=>i===0?pv/n:pv*i/(1-Math.pow(1+i,-n));
const gauss=(pv,i,n)=>pv*(1+i*n)/(n*(1+i*(n-1)/2));
function irr(pv,p,n){if(p*n<=pv)return NaN;let lo=0,hi=1;for(let j=0;j<200;j++){const m=(lo+hi)/2;if(price(pv,m,n)>p)hi=m;else lo=m}return (lo+hi)/2}
function pDate(s){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null}
function addM(d,k){const r=new Date(d.getFullYear(),d.getMonth()+k,1);const last=new Date(r.getFullYear(),r.getMonth()+1,0).getDate();r.setDate(Math.min(d.getDate(),last));return r}
function mBetween(a,b){let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(b.getDate()<a.getDate())m--;return Math.max(0,m)}
const fd=d=>d?d.toLocaleDateString('pt-BR'):'—';
function bar(lab,val,w,cls,mk){return `<div class="bar"><div class="t"><span>${lab}</span><b>${val}</b></div><div class="tr"><div class="fl ${cls||''}" style="width:${Math.max(0,Math.min(100,w)).toFixed(1)}%"></div>${mk!=null?`<div class="mk" style="left:${Math.min(100,mk).toFixed(1)}%" title="Limite"></div>`:''}</div></div>`}

let last=null;
function calc(){
  const o=get();
  try{localStorage.setItem(KS,JSON.stringify(o))}catch(e){}
  const pv=num(o.pv),n=Math.round(num(o.n)),k0=Math.round(num(o.k)),im=num(o.im)/100,ia=num(o.ia)/100,tm=num(o.tm)/100,lim=num(o.lim)||1.5,cm=(num(o.cm)||0)/100;
  let pmtC=num(o.pmt);
  const k=isFinite(k0)?Math.max(0,Math.min(k0,n||0)):0;
  if(!(pv>0&&n>0)){blank('Informe o valor financiado e o prazo.');return}
  if(!(pmtC>0)){if(im>=0&&isFinite(im))pmtC=price(pv,im,n);else{blank('Informe a parcela ou a taxa contratada.');return}}
  const iImp=irr(pv,pmtC,n);
  const iC=isFinite(im)?im:iImp;
  let exc=0;const excl=[];
  for(const [key,l] of TAR){const v=num(o['t_'+key]);if(o['x_'+key]&&v>0){exc+=v;excl.push(l+' ('+brl(v)+')')}}
  const pvR=pv-exc;
  const ratio=(isFinite(iC)&&tm>0)?iC/tm:NaN;
  const abus=isFinite(ratio)&&ratio>lim;
  const useM=tm>0&&(o.apl==='sempre'||(o.apl==='abus'&&abus));
  const iR=useM?tm:iC;
  const pmtR=o.met==='gauss'?gauss(pvR,iR,n):price(pvR,iR,n);
  const dif=pmtC-pmtR;
  const d0=pDate(o.dt),today=new Date();today.setHours(0,0,0,0);
  const rows=[];let sN=0,sA=0;
  for(let j=1;j<=n;j++){
    const dv=d0?addM(d0,j):null;const paid=j<=k;
    const at=paid?dif*Math.pow(1+cm,dv?mBetween(dv,today):0):0;
    if(paid){sN+=dif;sA+=at}
    rows.push({j,dv,paid,at});
  }
  const mult=o.dob?2:1;
  const credit=sA*mult;
  const restC=(n-k)*pmtC,restR=(n-k)*pmtR;
  last={o,pv,n,k,pmtC,pmtR,dif,iC,iImp,tm,iR,useM,abus,ratio,lim,exc,excl,pvR,sN,sA,credit,mult,restC,restR,cm,rows,ia,im};

  $('kLab').textContent=o.dob?'Pago a maior até agora — em dobro':'Pago a maior até agora';
  $('kVal').textContent=brl(credit);
  $('kSub').textContent=k>0?`${k} de ${n} parcelas pagas · nominal ${brl(sN*mult)}${cm>0?` · corrigido a ${pct(cm)} a.m.`:''}`:'Informe as parcelas já pagas.';
  $('kDif').textContent=brl(dif);
  $('kEco').textContent=brl(dif*n);

  let ab='';
  if(isFinite(ratio)){
    ab=`<span class="ver ${abus?'no':'ok'}">${abus?'Acima do limite':'Dentro do limite'} · ${ratio.toLocaleString('pt-BR',{maximumFractionDigits:2})}× a média</span>`;
  }else ab='<p>Informe a taxa média do Bacen para avaliar a abusividade.</p>';
  $('vAb').innerHTML=ab;
  const mx=Math.max(iC||0,iImp||0,(tm||0)*lim)*1.08||1;
  $('bTx').innerHTML=
    (isFinite(iC)?bar('Contratada',pct(iC)+' a.m. · '+pct(Math.pow(1+iC,12)-1)+' a.a.',iC/mx*100,abus?'r':'c',tm>0?tm*lim/mx*100:null):'')+
    (isFinite(iImp)&&isFinite(im)&&Math.abs(iImp-im)>0.00005?bar('Efetiva implícita na parcela',pct(iImp)+' a.m.',iImp/mx*100,'c'):'')+
    (tm>0?bar('Média de mercado (Bacen)',pct(tm)+' a.m. · '+pct(Math.pow(1+tm,12)-1)+' a.a.',tm/mx*100,''):'');
  let cap='';
  if(isFinite(im)&&isFinite(ia)){cap=ia>im*12+1e-9?`Taxa anual (${pct(ia)}) maior que 12× a mensal (${pct(im*12)}): capitalização pactuada (Súmula 541/STJ).`:`Taxa anual não supera 12× a mensal: não há pactuação expressa de capitalização pela Súmula 541/STJ.`}
  else cap='Informe as taxas mensal e anual para conferir a capitalização.';
  if(isFinite(iImp)&&isFinite(im)&&iImp-im>0.0005)cap+=` A parcela embute ${pct(iImp)} a.m., acima da taxa informada — confira encargos não declarados.`;
  $('pCap').textContent=cap;

  const pm=Math.max(pmtC,pmtR)||1;
  $('bPm').innerHTML=bar('Contratada',brl(pmtC),pmtC/pm*100,'c')+bar(`Recalculada (${o.met==='gauss'?'Gauss':'Price'} a ${pct(iR)} a.m.)`,brl(pmtR),pmtR/pm*100,'');

  const kv=[
    ['Base contratada',brl(pv)],
    ['Tarifas excluídas',exc>0?'− '+brl(exc):'nenhuma'],
    ['Base recalculada',brl(pvR)],
    ['Taxa aplicada no recálculo',pct(iR)+' a.m.'+(useM?' (média)':' (contrato)')],
    ['Saldo a vencer — contrato',brl(restC)],
    ['Saldo a vencer — recálculo',brl(restR)],
    ['Crédito do cliente',brl(credit)],
    ['Saldo líquido para quitar',brl(restR-credit),'tot']
  ];
  $('sit').innerHTML=kv.map(([a,b,c])=>`<span class="${c||''}">${a}</span><b class="${c||''}">${b}</b>`).join('');

  $('tb').innerHTML=rows.map(r=>`<tr class="${r.paid?'':'fut'}"><td>${r.j}</td><td>${fd(r.dv)}${r.paid?'':' · a vencer'}</td><td>${brl(pmtC)}</td><td>${brl(pmtR)}</td><td>${brl(dif)}</td><td>${r.paid?brl(r.at):'—'}</td></tr>`).join('');
  $('tf').innerHTML=`<tr><td>Total</td><td>${k} pagas</td><td>${brl(pmtC*n)}</td><td>${brl(pmtR*n)}</td><td>${brl(sN)}</td><td>${brl(sA)}</td></tr>`+(o.dob?`<tr><td>Em dobro</td><td></td><td></td><td></td><td>${brl(sN*2)}</td><td>${brl(sA*2)}</td></tr>`:'');
}
function blank(m){last=null;$('kVal').textContent='—';$('kSub').textContent=m;$('kDif').textContent='—';$('kEco').textContent='—';$('vAb').innerHTML='';$('bTx').innerHTML='';$('pCap').textContent='';$('bPm').innerHTML='';$('sit').innerHTML='';$('tb').innerHTML='';$('tf').innerHTML=''}

function resumo(){
  const L=last;if(!L)return '';
  const o=L.o;
  let t=`Contrato de ${o.mod.toLowerCase()}${o.dt?', firmado em '+fd(pDate(o.dt)):''}, no valor financiado de ${brl(L.pv)}, em ${L.n} parcelas de ${brl(L.pmtC)}, à taxa de ${pct(L.iC)} a.m. (${pct(Math.pow(1+L.iC,12)-1)} a.a.).`;
  if(L.tm>0)t+=` A taxa média de mercado divulgada pelo Bacen para a modalidade era de ${pct(L.tm)} a.m. (${pct(Math.pow(1+L.tm,12)-1)} a.a.), de modo que a taxa contratada corresponde a ${L.ratio.toLocaleString('pt-BR',{maximumFractionDigits:2})} vezes a média.`;
  if(L.excl.length)t+=` Foram excluídos da base de cálculo: ${L.excl.join('; ')}, totalizando ${brl(L.exc)}.`;
  t+=` Recalculado o contrato pelo método ${o.met==='gauss'?'Gauss':'Price'} à taxa de ${pct(L.iR)} a.m., sobre a base de ${brl(L.pvR)}, a parcela devida é de ${brl(L.pmtR)}, com diferença de ${brl(L.dif)} por parcela.`;
  t+=` Considerando as ${L.k} parcelas pagas, o valor pago a maior é de ${brl(L.sN)} (nominal)${L.cm>0?` e ${brl(L.sA)} corrigido`:''}${o.dob?`, que em dobro (art. 42, parágrafo único, do CDC) totaliza ${brl(L.sA*2)}`:''}.`;
  return t;
}
function tsv(){
  const L=last;if(!L)return '';
  const f=v=>v.toFixed(2).replace('.',',');
  const h=['Nº','Vencimento','Parcela contratada','Parcela recalculada','Diferença','Diferença atualizada'].join('\t');
  return h+'\n'+L.rows.map(r=>[r.j,fd(r.dv),f(L.pmtC),f(L.pmtR),f(L.dif),r.paid?f(r.at):''].join('\t')).join('\n')+`\nTotal\t${L.k} pagas\t${f(L.pmtC*L.n)}\t${f(L.pmtR*L.n)}\t${f(L.sN)}\t${f(L.sA)}`;
}
async function copy(txt,ok){
  const m=$('msg');if(!txt){m.textContent='Preencha o cálculo primeiro.';return}
  try{await navigator.clipboard.writeText(txt);m.textContent=ok}
  catch(e){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();let done=false;try{done=document.execCommand('copy')}catch(_){}ta.remove();m.textContent=done?ok:'Não foi possível copiar neste navegador.'}
  setTimeout(()=>{m.textContent=''},3000);
}

$('cpTxt').addEventListener('click',()=>copy(resumo(),'Resumo copiado.'));
$('cpTab').addEventListener('click',()=>copy(tsv(),'Tabela copiada — cole no Excel ou no Word.'));
$('bSample').addEventListener('click',()=>{if(location.hash==='#pronampe')return;put(SAMPLE);$('sampleNote').hidden=false;calc()});
$('bReset').addEventListener('click',()=>{if(location.hash==='#pronampe')return;put(DEF);$('sampleNote').hidden=true;calc()});
$('f').addEventListener('input',()=>{$('sampleNote').hidden=true;calc()});
$('f').addEventListener('change',calc);
$('f').addEventListener('submit',e=>e.preventDefault());

let saved=null;try{saved=JSON.parse(localStorage.getItem(KS)||'null')}catch(e){}
if(saved){put(Object.assign({},DEF,saved));$('sampleNote').hidden=true}else put(SAMPLE);
calc();
}
