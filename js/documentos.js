// Documentos anexados: leitura lado a lado e preenchimento a partir do texto (PDF, OCR de escaneados e imagens, texto colado).
// Tudo roda no navegador; nenhum arquivo é enviado para servidor.
{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Minúsculas sem acento, mantendo o mesmo comprimento do texto original (os índices batem).
const fold=s=>Array.from(s,c=>(c.normalize('NFD')[0]||c).toLowerCase()).join('');
const MESES=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

// ---------- extração ----------
const MONEY='(?:r\\$\\s*)?(\\d{1,3}(?:\\.\\d{3})+,\\d{2}|\\d{1,3},\\d{2})(?![\\d%])';
const INT='(\\d{1,3})(?![\\d.,\\/]|\\s*%)';
const PCT='(\\d{1,3}(?:,\\d{1,6})?)';
const L=s=>s.replace(/ /g,'\\s+');
const rx=(lbls,val,gap=60)=>lbls.map(l=>new RegExp('(?:'+L(l)+')[^\\d]{0,'+gap+'}?'+val,'g'));

function snip(p,i,len){
  const a=Math.max(0,i-60),b=Math.min(p.raw.length,i+len+40);
  return (a>0?'…':'')+esc(p.raw.slice(a,i))+'<mark>'+esc(p.raw.slice(i,i+len))+'</mark>'+esc(p.raw.slice(i+len,b))+(b<p.raw.length?'…':'');
}
function find(pages,res,conv){
  for(const r of res)for(let pi=0;pi<pages.length;pi++){
    r.lastIndex=0;let m;
    while((m=r.exec(pages[pi].f))){const v=conv(m);if(v)return Object.assign(v,{page:pi+1,snip:snip(pages[pi],m.index,m[0].length)})}
  }
  return null;
}
const money=lbls=>pages=>find(pages,rx(lbls,MONEY),m=>({v:m[1],show:'R$ '+m[1]}));
const int=(lbls,max=600)=>pages=>find(pages,rx(lbls,INT,40),m=>{const n=+m[1];return n>0&&n<=max?{v:String(n),show:String(n)}:null});
const pctv=lbls=>pages=>find(pages,rx(lbls,PCT+'\\s*%',40),m=>({v:m[1],show:m[1]+'%'}));

// Taxa de juros: escolhe o percentual mais perto de "juros" e longe de CET, mora, multa e IOF.
function rate(u){
  const U=u==='m'?'(?:a\\.?\\s?m\\.?|ao mes|mensal|mensais|am)\\b':'(?:a\\.?\\s?a\\.?|ao ano|anual|anuais|aa)\\b';
  const after=new RegExp(PCT+'\\s*%\\s*'+L(U),'g');
  const before=new RegExp('juros[^\\d%]{0,30}?(?:\\(\\s*%\\s*\\)\\s*)?'+L(U)+'[^\\d]{0,15}?'+PCT+'(?!\\d)','g');
  return pages=>{
    let best=null;
    pages.forEach((p,pi)=>{for(const r of [after,before]){r.lastIndex=0;let m;while((m=r.exec(p.f))){
      const ctx=p.f.slice(Math.max(0,m.index-90),m.index+(r===before?m[0].length:0));
      const near=ctx.slice(-45);
      let s=0;if(/juros/.test(ctx))s+=2;if(/remunerat/.test(ctx))s+=2;if(/taxa/.test(ctx))s+=1;
      if(/cet|custo efetivo|mora|multa|inadimpl|iof|atraso|permanencia/.test(near))s-=6;
      if(!best||s>best.s)best={s,v:m[1],show:m[1]+'%'+(u==='m'?' a.m.':' a.a.'),page:pi+1,snip:snip(p,m.index,m[0].length)};
    }}});
    return best&&best.s>=0?best:null;
  };
}
function okDate(d,mo,y){return y>=1990&&y<=2100&&mo>=1&&mo<=12&&d>=1&&d<=31}
const iso=(d,mo,y)=>`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
function date(pages){
  const lab=rx(['data (?:de |da |do )?(?:emissao|contratacao|contrato|assinatura|liberacao|celebracao)','emitid[ao] em','celebrado em','contratado em','firmado em'],'(\\d{1,2})[\\/.-](\\d{1,2})[\\/.-](\\d{4})',40);
  const r=find(pages,lab,m=>okDate(+m[1],+m[2],+m[3])?{v:iso(+m[1],+m[2],+m[3]),show:`${m[1].padStart(2,'0')}/${m[2].padStart(2,'0')}/${m[3]}`}:null);
  if(r)return r;
  // data por extenso: a última costuma ser a da assinatura
  const ext=new RegExp('(\\d{1,2})\\s+de\\s+('+MESES.join('|')+')\\s+de\\s+(\\d{4})','g');
  let best=null;
  pages.forEach((p,pi)=>{ext.lastIndex=0;let m;while((m=ext.exec(p.f))){const mo=MESES.indexOf(m[2])+1;if(okDate(+m[1],mo,+m[3]))best={v:iso(+m[1],mo,+m[3]),show:`${m[1].padStart(2,'0')}/${String(mo).padStart(2,'0')}/${m[3]}`,page:pi+1,snip:snip(p,m.index,m[0].length)}}});
  return best;
}
const MODS=[['consignad','Crédito consignado — PF'],['capital de giro','Capital de giro — PJ'],['veicul|automovel','Financiamento de veículo — PF'],['cheque especial','Cheque especial — PF'],['rotativo','Cartão de crédito rotativo — PF'],['credito pessoal|emprestimo pessoal','Crédito pessoal não consignado — PF']];
function modal(pages){
  for(const [k,v] of MODS){const r=find(pages,[new RegExp(k,'g')],()=>({v,show:v}));if(r)return r}
  return null;
}

const VALOR_OP=[
  ['valor (?:total )?financiado','total financiado','montante financiado'],
  ['valor total do credito','valor do financiamento','valor do emprestimo','valor da operacao','valor do credito','valor contratado','valor principal'],
  ['valor liquido (?:do credito|liberado)','valor liberado']
].flat();
const PRAZO=['prazo(?: total| de pagamento| do financiamento| da operacao| do contrato)?(?: em meses)?','quantidade de (?:parcelas|prestacoes)','qtde\\.? (?:de )?(?:parcelas|prestacoes)','n[ºo°.]* (?:de )?(?:parcelas|prestacoes)','numero de (?:parcelas|prestacoes)','total de (?:parcelas|prestacoes)'];

const RULES={
  rev:[
    {id:'mod',l:'Modalidade',f:modal},
    {id:'dt',l:'Data do contrato',f:date},
    {id:'pv',l:'Valor financiado',f:money(VALOR_OP)},
    {id:'n',l:'Prazo (meses)',f:pages=>int(PRAZO)(pages)||find(pages,[/(\d{1,3})\s+(?:parcelas|prestacoes)\s+(?:mensais|iguais|sucessivas|consecutivas)/g],m=>+m[1]>0?{v:m[1],show:m[1]}:null)},
    {id:'pmt',l:'Parcela contratada',f:pages=>money(['valor (?:da|de cada|das) (?:parcela|prestacao)s?','(?:parcela|prestacao) mensal','\\d{1,3} (?:parcelas|prestacoes)(?: mensais)?(?: e (?:sucessivas|consecutivas))?(?: iguais)? (?:de|no valor de)'])(pages)},
    {id:'k',l:'Parcelas já pagas',f:int(['(?:parcelas|prestacoes) pagas','(?:parcelas|prestacoes) quitadas','pagas'])},
    {id:'im',l:'Taxa contratada (% a.m.)',f:rate('m')},
    {id:'ia',l:'Taxa contratada (% a.a.)',f:rate('a')},
    {id:'t_cad',l:'Tarifa de cadastro',f:money(['tarifa de cadastro','cadastro'])},
    {id:'t_ava',l:'Avaliação do bem',f:money(['(?:tarifa de )?avaliacao (?:do |de )?bem','avaliacao'])},
    {id:'t_reg',l:'Registro do contrato',f:money(['(?:despesas? (?:de|com) |tarifa de )?registro (?:do contrato|de contrato|do gravame|de gravame|eletronico)','registro'])},
    {id:'t_seg',l:'Seguro prestamista',f:money(['seguro prestamista','seguro de protecao financeira','seguro'])},
    {id:'t_cap',l:'Título de capitalização',f:money(['titulo de capitalizacao','capitalizacao premiavel'])},
    {id:'t_out',l:'Outras tarifas (TAC, TEC, serviços de terceiros)',f:money(['tarifa de abertura de credito','\\btac\\b','tarifa de emissao de carne','\\btec\\b','servicos de terceiros'])},
  ],
  pro:[
    {id:'p_dt',l:'Data da contratação',f:date},
    {id:'p_pv',l:'Valor contratado',f:money(VALOR_OP)},
    {id:'p_n',l:'Prazo total (meses)',f:int(PRAZO)},
    {id:'p_c',l:'Carência original (meses)',f:pages=>find(pages,[/carencia[^\d]{0,40}?(\d{1,2})\s*(?:\(\s*[a-z ]+\)\s*)?mes/g],m=>+m[1]>0&&+m[1]<=48?{v:m[1],show:m[1]+' meses'}:null)},
    {id:'p_sp',l:'Spread (% a.a.)',f:pages=>find(pages,[/selic[^\d%]{0,40}?(?:\+|acrescid[ao] de|mais|adicional de|spread de|sobretaxa de)\s*(?:ate\s+)?(\d{1,2}(?:,\d{1,4})?)\s*%/g,/spread[^\d]{0,30}?(\d{1,2}(?:,\d{1,4})?)\s*%/g],m=>({v:m[1],show:m[1]+'% a.a.'}))},
    {id:'p_k',l:'Parcelas de amortização pagas',f:int(['(?:parcelas|prestacoes) pagas','(?:parcelas|prestacoes) quitadas'])},
    {id:'p_sd',l:'Saldo devedor atual',f:money(['saldo devedor (?:atual|atualizado|total)?','saldo para quitacao','valor para quitacao'])},
    {id:'p_at',l:'Valor em atraso',f:money(['(?:valor|total|saldo) (?:em atraso|vencido)','(?:parcelas|prestacoes) vencidas','debito vencido'])},
  ]
};

// Campos que o contrato normalmente não traz, mas sem os quais o resultado fica zerado.
const REQ={rev:[['tm','taxa média Bacen (% a.m.)'],['k','parcelas já pagas']],pro:[['p_k','parcelas de amortização pagas']]};

// ---------- leitura dos arquivos ----------
// Bibliotecas servidas junto com a página (pasta vendor/), sem depender de CDN.
const BASE=new URL('vendor/',document.baseURI).href;
function script(src){return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>ko(new Error('não foi possível carregar '+src.split('/').pop()));document.head.appendChild(s)})}
let pdfLib=null;
function loadPdf(){
  // o worker roda na própria página (window.pdfjsWorker): funciona também em quadros isolados
  if(!pdfLib)pdfLib=(async()=>{await script(BASE+'pdfjs/pdf.min.js');await script(BASE+'pdfjs/pdf.worker.min.js');
    const lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc=BASE+'pdfjs/pdf.worker.min.js';return lib})().catch(e=>{pdfLib=null;throw e});
  return pdfLib;
}
let ocrW=null,ocrCb=null,ocrQ=Promise.resolve();
function loadOcr(){
  // O worker é um blob: carrega o modelo de português como script (sem fetch, que quadros isolados bloqueiam)
  // e entrega esses bytes quando o Tesseract pede o arquivo .traineddata.
  if(!ocrW)ocrW=(async()=>{await script(BASE+'tesseract/tesseract.min.js');
    const boot='importScripts('+JSON.stringify(BASE+'tesseract/lang/por.js')+');'+
      'const _f=self.fetch;self.fetch=function(u){if(String(u).indexOf("por.traineddata")>=0){const b=atob(self.TESS_POR),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return Promise.resolve(new Response(a))}return _f.apply(this,arguments)};'+
      'importScripts('+JSON.stringify(BASE+'tesseract/worker.min.js')+');';
    return window.Tesseract.createWorker('por',1,{workerPath:URL.createObjectURL(new Blob([boot],{type:'text/javascript'})),workerBlobURL:false,
      corePath:BASE+'tesseract/core/',langPath:BASE+'tesseract/lang',cacheMethod:'none',
      logger:m=>{if(ocrCb)ocrCb(m)},errorHandler:e=>{if(ocrCb)ocrCb({status:'error',error:e})}})})().catch(e=>{ocrW=null;throw e});
  return ocrW;
}
// Reconhecimento de texto em imagem (OCR), um de cada vez. Desiste se ficar 60 s sem avançar.
function ocr(img,onp){
  const run=ocrQ.then(()=>new Promise((ok,ko)=>{
    let last=Date.now(),done=false;
    const stop=e=>{if(done)return;done=true;clearInterval(t);ocrCb=null;if(e){const w=ocrW;ocrW=null;if(w)w.then(x=>x.terminate()).catch(()=>{});ko(e)}};
    const t=setInterval(()=>{if(Date.now()-last>60000)stop(new Error('a leitura por OCR não respondeu; tente de novo ou preencha à mão'))},2000);
    ocrCb=m=>{last=Date.now();if(m.status==='error')stop(new Error('falha no OCR: '+m.error));else if(m.status==='recognizing text')onp(m.progress)};
    loadOcr().then(w=>{last=Date.now();return w.recognize(img)}).then(r=>{stop();ok(r.data.text)},e=>stop(e instanceof Error?e:new Error(String(e))));
  }));
  ocrQ=run.catch(()=>{});return run;
}
async function pageText(page){
  const tc=await page.getTextContent();let s='',px=null,py=null;
  for(const it of tc.items){if(!('str' in it))continue;const x=it.transform[4],y=it.transform[5];
    if(px!==null&&(Math.abs(y-py)>2||x>px+1))s+=' ';s+=it.str;px=x+it.width;py=y;if(it.hasEOL){s+=' ';px=null}}
  return s.replace(/\s+/g,' ').trim();
}
async function pageImage(page){
  const v=page.getViewport({scale:1}),sc=Math.min(2.5,2200/v.width),vp=page.getViewport({scale:sc});
  const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:g,viewport:vp}).promise;return c;
}
const PG=t=>{t=String(t||'').replace(/\s+/g,' ').trim();return {raw:t,f:fold(t)}};
const docs=[];let seq=0;
const KIND=f=>/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name)?'pdf':/^image\//.test(f.type)||/\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name)?'img':/^text\//.test(f.type)||/\.(txt|csv)$/i.test(f.name)?'txt':null;
const pct=p=>Math.round((p||0)*100)+'%';

async function add(tab,file){
  const d={id:++seq,tab,name:file.name,kind:KIND(file),pages:[],status:'Lendo…',sug:[]};
  docs.push(d);render(tab);
  const say=t=>{d.status=t;render(tab)};
  try{
    if(!d.kind)throw new Error('formato não suportado — use PDF, imagem ou texto (Word: salve como PDF)');
    if(d.kind==='img'){
      d.url=URL.createObjectURL(file);say('Lendo o texto da imagem… (a primeira leitura demora um pouco mais)');
      d.ocr=true;d.pages=[PG(await ocr(file,p=>say('Lendo o texto da imagem… '+pct(p))))];
    }else if(d.kind==='txt'){d.pages=[PG(await file.text())]}
    else{
      const lib=await loadPdf();
      d.pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
      const N=d.pdf.numPages;
      for(let i=1;i<=N;i++)d.pages.push(PG(await pageText(await d.pdf.getPage(i))));
      if(d.pages.reduce((a,p)=>a+p.raw.length,0)<40*N){
        // PDF escaneado: lê cada página por OCR
        d.ocr=true;
        for(let i=1;i<=N;i++){
          say(`Documento escaneado: lendo a página ${i} de ${N}…`);
          const c=await pageImage(await d.pdf.getPage(i));
          d.pages[i-1]=PG(await ocr(c,p=>say(`Documento escaneado: lendo a página ${i} de ${N}… ${pct(p)}`)));
        }
      }
    }
    const n=d.kind==='pdf'?d.pdf.numPages+(d.pdf.numPages>1?' páginas':' página'):d.kind==='img'?'imagem':'texto';
    for(const r of RULES[tab]){const v=r.f(d.pages);if(v)d.sug.push(Object.assign({id:r.id,l:r.l},v))}
    const other=tab==='rev'&&/pronampe/.test(d.pages.map(p=>p.f).join(' '));
    if(d.sug.length){fill(tab,d);d.shut=true}
    const falta=(REQ[tab]||[]).filter(([id])=>!curVal(id).trim()).map(([,l])=>l);
    d.status=n+(d.ocr?' · lido por OCR':'')+' · '+(d.sug.length?d.sug.length+(d.sug.length>1?' campos preenchidos — confira abaixo':' campo preenchido — confira abaixo'):'nenhum dado reconhecido; abra em "Ver ao lado" e use a busca')+(d.sug.length&&falta.length?' · falta preencher à mão: '+falta.join(', '):'')+(other?' · parece ser um contrato Pronampe: anexe também na aba Pronampe':'');
  }catch(e){d.err=true;d.status=/password/i.test(e&&e.name||'')?'PDF protegido por senha: abra no leitor do computador, salve sem senha e anexe de novo.':'Não foi possível ler: '+(e&&e.message||e)}
  render(tab);
  if(!$('dv').hidden&&cur&&cur.id===d.id)open(d);
}

// ---------- área de anexos e preenchimento ----------
function cell(id){return $(id)}
function curVal(id){const e=cell(id);return e?e.value:''}
function set(id,v,title){
  const e=cell(id);if(!e)return;
  e.value=v;e.classList.toggle('fromdoc',!!title);e.title=title||'';
  e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
}
const apply=(d,s)=>set(s.id,s.v,`Preenchido a partir de ${d.name}, p. ${s.page}`);
// Preenche tudo o que foi encontrado; se o formulário estava com o exemplo, limpa antes para não misturar.
function fill(tab,d){
  const note=$(tab==='rev'?'sampleNote':'pNote');
  if(note&&!note.hidden)$('bReset').click();
  d.prev={};for(const s of d.sug){d.prev[s.id]=curVal(s.id);apply(d,s)}
}
function undo(d){for(const [id,v] of Object.entries(d.prev||{}))set(id,v,'');d.prev=null}
function render(tab){
  const box=$('docs-'+tab);const list=docs.filter(d=>d.tab===tab);
  box.querySelector('.dl').innerHTML=list.map(d=>`<li data-id="${d.id}"><div><b>${esc(d.name)}</b><small class="${d.err?'er':''}">${esc(d.status)}</small></div>
    <span class="acts">${d.err?'':`<button type="button" class="btn" data-a="ver">Ver ao lado</button>`}<button type="button" class="btn" data-a="rm" aria-label="Remover ${esc(d.name)}">Remover</button></span></li>`).join('');
  box.querySelector('.sug').innerHTML=list.filter(d=>d.sug.length).map(d=>{
    const off=d.sug.filter(s=>curVal(s.id)!==s.v).length;
    return `<details class="sg" data-id="${d.id}"${d.shut?'':' open'}>
    <summary class="sgh"><b>Dados lidos de ${esc(d.name)} (${d.sug.length})</b><span class="acts">${d.prev?'<button type="button" class="btn" data-a="undo">Desfazer</button>':''}${off?`<button type="button" class="btn pri" data-a="all">Preencher todos</button>`:''}</span></summary>
    ${d.sug.map((s,i)=>{const same=curVal(s.id)===s.v;return `<div class="sr"><div><span>${esc(s.l)}</span> <b>${esc(s.show)}</b>
      <small><button type="button" class="lk" data-a="pg" data-p="${s.page}">p. ${s.page}</button> ${s.snip}</small></div>
      ${same?'<em>Preenchido</em>':`<button type="button" class="btn" data-a="use" data-i="${i}">Usar</button>`}</div>`}).join('')}
    <p class="ex">Confira cada valor no trecho do documento. A leitura automática pode errar em contratos com layout incomum${d.ocr?' e, nos escaneados, trocar dígitos':''}.</p></details>`}).join('');
  for(const x of box.querySelectorAll('details.sg'))x.addEventListener('toggle',()=>{const d=docs.find(y=>y.id===+x.dataset.id);if(d)d.shut=!x.open});
  sel();
}
for(const tab of ['rev','pro']){
  const box=$('docs-'+tab),inp=box.querySelector('input[type=file]'),drop=box.querySelector('.drop'),ta=box.querySelector('textarea');
  inp.addEventListener('change',e=>{e.stopPropagation();for(const f of inp.files)add(tab,f);inp.value=''});
  for(const el of [inp,ta])el.addEventListener('input',e=>e.stopPropagation());
  ta.addEventListener('change',e=>e.stopPropagation());
  for(const ev of ['dragenter','dragover'])drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('on')});
  for(const ev of ['dragleave','drop'])drop.addEventListener(ev,()=>drop.classList.remove('on'));
  drop.addEventListener('drop',e=>{e.preventDefault();for(const f of e.dataTransfer.files)add(tab,f)});
  box.addEventListener('click',e=>{
    const b=e.target.closest('button[data-a]');if(!b)return;
    const a=b.dataset.a;
    if(a==='paste'){const t=ta.value.trim();if(!t){ta.focus();return}
      const k=docs.filter(x=>x.tab===tab&&/^Texto colado/.test(x.name)).length;
      add(tab,new File([t],'Texto colado'+(k?' '+(k+1):'')+'.txt',{type:'text/plain'}));ta.value='';return}
    const host=b.closest('[data-id]');if(!host)return;
    const d=docs.find(x=>x.id===+host.dataset.id);if(!d)return;
    if(b.closest('summary'))e.preventDefault();
    if(a==='rm'){docs.splice(docs.indexOf(d),1);if(d.url)URL.revokeObjectURL(d.url);if(d.pdf)d.pdf.destroy();if(cur===d)close();render(tab)}
    else if(a==='ver')open(d);
    else if(a==='pg')open(d,+b.dataset.p);
    else if(a==='use'){apply(d,d.sug[+b.dataset.i]);render(tab)}
    else if(a==='all'){fill(tab,d);d.shut=true;render(tab)}
    else if(a==='undo'){undo(d);render(tab)}
  });
  // o usuário editou o campo: tira a marca de "veio do documento" e atualiza o estado das sugestões
  box.closest('form').addEventListener('input',e=>{if(e.isTrusted&&e.target.classList)e.target.classList.remove('fromdoc');if(docs.some(d=>d.tab===tab&&d.sug.length))render(tab)});
}

// ---------- painel de leitura ----------
let cur=null,zoom=1,gen=0;
function sel(){
  $('dvSel').innerHTML=docs.filter(d=>!d.err).map(d=>`<option value="${d.id}"${cur&&cur.id===d.id?' selected':''}>${esc(d.name)} (${d.tab==='rev'?'Revisional':'Pronampe'})</option>`).join('');
}
async function open(d,page){
  const same=cur===d&&$('dvB').childElementCount;
  cur=d;$('dv').hidden=false;document.body.classList.add('dv-open');sel();
  if(!same||page==null){$('dvQ').value='';$('dvR').innerHTML='';await draw()}
  if(page){const el=$('dvB').querySelector(`[data-p="${page}"]`);if(el)el.scrollIntoView({block:'start'})}
}
function close(){cur=null;gen++;$('dv').hidden=true;document.body.classList.remove('dv-open');$('dvB').innerHTML=''}
async function draw(){
  const d=cur,g=++gen,B=$('dvB');B.innerHTML='';B.style.setProperty('--z',zoom);
  $('dvZ').textContent=Math.round(zoom*100)+'%';
  if(!d)return;
  if(d.kind==='img'){B.innerHTML=`<img src="${d.url}" alt="${esc(d.name)}">`;return}
  if(d.kind==='txt'){const p=document.createElement('pre');p.textContent=d.pages[0].raw;B.appendChild(p);return}
  if(!d.pdf){B.innerHTML='<p class="ex">Lendo o PDF…</p>';return}
  const W=(B.clientWidth-24)*zoom,dpr=Math.min(2,window.devicePixelRatio||1);
  const slots=[];
  for(let i=1;i<=d.pdf.numPages;i++){const w=document.createElement('div');w.className='pg';w.dataset.p=i;w.innerHTML=`<span>p. ${i}</span>`;B.appendChild(w);slots.push(w)}
  for(let i=1;i<=d.pdf.numPages;i++){
    if(g!==gen)return;
    const page=await d.pdf.getPage(i),v0=page.getViewport({scale:1}),vp=page.getViewport({scale:W/v0.width*dpr});
    const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    slots[i-1].appendChild(c);
    await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  }
}
let qt=0;
$('dvQ').addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(search,200)});
function search(){
  const q=fold($('dvQ').value.trim()),R=$('dvR');
  if(!cur||q.length<2){R.innerHTML='';return}
  if(!cur.pages.length){R.innerHTML='<p class="ex">Este arquivo não tem texto pesquisável.</p>';return}
  const out=[];
  cur.pages.forEach((p,pi)=>{let i=-1;while(out.length<40&&(i=p.f.indexOf(q,i+1))>=0)out.push(`<button type="button" class="hit" data-p="${pi+1}"><b>p. ${pi+1}</b> ${snip(p,i,q.length)}</button>`)});
  R.innerHTML=out.length?`<p class="ex">${out.length>=40?'40+':out.length} ocorrência${out.length>1?'s':''}</p>`+out.join(''):'<p class="ex">Nada encontrado.</p>';
}
$('dvR').addEventListener('click',e=>{const b=e.target.closest('.hit');if(b){const el=$('dvB').querySelector(`[data-p="${b.dataset.p}"]`);if(el)el.scrollIntoView({block:'start'})}});
$('dvX').addEventListener('click',close);
$('dvSel').addEventListener('change',()=>{const d=docs.find(x=>x.id===+$('dvSel').value);if(d)open(d)});
$('dvZo').addEventListener('click',()=>{zoom=Math.max(.75,zoom-.25);draw()});
$('dvZi').addEventListener('click',()=>{zoom=Math.min(3,zoom+.25);draw()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dv').hidden)close()});
}
