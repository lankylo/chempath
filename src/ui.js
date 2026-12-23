
const $=id=>document.getElementById(id)
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
 mark:'M8 2h8m-6 0v7l-6.8 10A2 2 0 0 0 5 22h14a2 2 0 0 0 1.8-3L14 9V2M7.5 13.5c3.5-2.1 5.5 2.2 9 0M10 18h.1m3.9-1.5h.1',
 book:'M3 5q4-2 9 0 4-2 9 0v15q-5-2-9 0-5-2-9 0ZM12 5v15',
 folder:'M3 19.5h16a1 1 0 0 0 1-1l2-9H6l-3 10a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1h6l2 2h7a1 1 0 0 1 1 1v2',
 save:'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
 plus:'M5 12h14M12 5v14',close:'M6 6l12 12m0-12L6 18',pencil:'m14 5 5 5M4 20l4.5-.7L21 6.8q1-1 0-2l-2-2q-1-1-2 0L4.7 15.3Z',
 check:'m4 12 5 5L20 6',down:'m6 9 6 6 6-6',stack:'m2 7 10-5L22 7l-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-10 0v5m0-10v.2',shield:'m12 2 8 3v6q0 7-8 11-8-4-8-11V5ZM12 7v5m0 4v.1',note:'M5 3h10l4 4v14H5Zm10 0v5h4M9 12h6m-6 4h6',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zm1 4h4',print:'M6 8V3h12v5m-12 9H3V8h18v9h-3M6 14h12v7H6ZM17 11h.1',
 flask:'M14 2h7m-6 0v8l-5 8a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-4-8V2m-5 12h7M3 6h6M6 3v6M2 13h4m-2-2v4'
}
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const btn=(act,t,cls='',ic='',attrs='')=>`<button type="button" data-act="${act}" class="${cls}" ${attrs}>${ic?icon(ic):''}${t}</button>`
const picture=i=>`<span class="picture" aria-hidden="true" style="--x:${i%3*50}%;--y:${i<3?0:100}%"></span>`
const stages=['Observations','Context','Simple tests','Lab results','Conclusion']
const palette={white:'#fff',clear:'linear-gradient(135deg,#d9e5eb 10%,#fff 50%,#c7dee2 90%)',grey:'#929da5',black:'#29343c',brown:'#946141',yellow:'#f8cf4f',orange:'#ee8c42',red:'#d65c55',pink:'#ed9cb6',green:'#51a677',blue:'#4f8ccc',purple:'#9257ba',mixed:'conic-gradient(#3a97be,#36a879,#edc853,#e6765d,#3a97be)'}
const statusLabels={yes:'Observed',no:'Not observed',unknown:'Not assessed'}
const fm=x=>x.formula?x.formula.replace(/(\d)/g,(n,k)=>k===0||x.formula[k-1]==='·'?n:'₀₁₂₃₄₅₆₇₈₉'[+n]):'Mixture'
const resultText=r=>`${methods[r.method]} · ${outcomes[r.outcome]}${r.target?' — '+(r.target==='outside'?r.custom:get(r.target)?.name||ions[r.target]||r.target):''}`
const ext=(url,t)=>`<a href="${e(url)}" rel="noopener noreferrer" target="_blank">${e(t)}</a>`
const sourceLink=x=>ext(dbSource(x),x.url?'Supplier reference':'ILO/WHO ICSC '+String(x.id).padStart(4,'0'))
const terms=rows=>`<dl class="terms">${rows.filter(([k,v])=>v!==''&&v!=null).map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`
let s=fresh(), timer, lastFocus, pending=null
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3600)}
function fld(key,t,h='',type='text',extra=''){
 const id='field-'+key
 return `<label class="field" for="${id}">${t}${type==='area'?`<textarea id="${id}" rows="3" maxlength="4000" data-key="${key}" placeholder="${e(h)}">${e(s[key])}</textarea>`:`<input id="${id}" type="${type}" value="${e(s[key])}" data-key="${key}" placeholder="${e(h)}" maxlength="250" ${extra}>`}</label>`
}
const options=(obj,current='',base='')=>(base?`<option value="">${e(base)}</option>`:'')+Object.entries(obj).map(([k,t])=>`<option value="${e(k)}"${String(current)===k?' selected':''}>${e(t)}</option>`).join('')
const sel=(key,t,opt,base='Not recorded')=>`<label class="field" for="field-${key}">${t}<select id="field-${key}" data-key="${key}">${options(opt,s[key],base)}</select></label>`
const fold=(name,ic,title,body,open=false)=>`<details class="fold" id="${name}" ${open?'open':''}><summary>${icon(ic)}${title}${icon('down')}</summary><div class="inner">${body}</div></details>`
const heading=(title,t)=>`<h2 id="pageTitle" tabindex="-1">${title}</h2><p class="sub">${t}</p>`
const chip=(key,value,txt,cls='')=>{const active=Array.isArray(s[key])?s[key].includes(value):s[key]===value;return btn('pick',txt,cls+(active?' selected':''),'',`data-key="${key}" data-value="${value}" aria-pressed="${active}"`)}
const alertText=()=>positives(s).length?`<div class="warn">${positives(s).map(k=>`<p><b>${signals[k][0]}</b> ${signals[k][1]} ${k==='radiation'?ext('https://nnr.co.za/contact/','NNR contacts'):''}</p>`).join('')}</div>`:''
function observations(){
 return heading('What do you see?','Start with what you know. Leave uncertain details blank.')+
 `<div class="group"><div class="fieldHead">Physical state ${btn('pick','Unsure','plain unsure','','data-key="state" data-value="unknown" aria-pressed="'+(s.state==='unknown')+'"')}</div><div class="tiles">${Object.entries(types).slice(0,4).map(([k,t],i)=>chip('state',k,`${picture(i)}${t}`,'tile')).join('')}</div></div>
 <div class="group"><div class="fieldHead">Colour</div><div class="chips">${Object.entries(colours).map(([k,t])=>chip('colour',k,`<span class="swatch" style="--sw:${palette[k]}"></span>${t}`)).join('')}</div></div>
 ${s.state==='gas'?'':`<div class="group"><div class="fieldHead">Appearance <span class="meta">Select all that apply</span></div><div class="chips">${formsFor(s.state).map(k=>chip('shape',k,appearances[k])).join('')}</div></div>`}
 ${fold('flags','shield',`Behaviour & hazard observations <span class="meta" id="flagCount">${positives(s).length||''}</span>`,`<p class="small">Use existing observations and records. Avoid deliberate exposure or reaction tests.</p>${Object.entries(signals).map(([k,o])=>`<div class="signal"><label for="signal-${k}">${o[0]}</label><select id="signal-${k}" data-signal="${k}">${options({unknown:'Not assessed',yes:'Observed',no:'Not observed'},s.observed[k]||'unknown')}</select></div>`).join('')}`,positives(s).length>0)}
 <div id="warnings">${alertText()}</div>
 ${fold('freeNote','note','Observation notes',fld('appearance','What else was reported?','Packaging, stockpile condition, location or incident history','area')+'<p class="meta">Notes are included in your report. Only structured selections affect the ranking.</p>',!!s.appearance)}`
}
function context(){
 return heading('Where did it come from?','Use the process and actual site inventory to narrow the shortlist.')+
 sel('sector','Process area',sectors,'Unknown or other industry')+
 fld('source','Sample origin','e.g. Leach plant, reagent store, tank B')+
 `<div class="group"><div class="fieldHead">Site inventory ${btn('inventory','Add chemicals','smallBtn','plus')}</div>
 <p class="small">Select materials used or stored nearby. Other possibilities stay in the running.</p>
 <div class="chips inventory">${s.inventory.map(k=>btn('removeItem',e(get(k).name)+icon('close'),'selected','',`data-id="${k}" aria-label="Remove ${e(get(k).name)}"`)).join('')}</div></div>`+
 fld('notes','Records & other candidates','Batch codes, SDSs or suspected materials outside this library','area')+
 '<p class="meta">Free text is kept for review. Add inventory profiles to affect the ranking.</p>'
}
function screening(){
 if(s.state==='unknown')return heading('Review the sample description','Use the available records to establish the physical state first.')+fld('screenNote','Existing information','Sample matrix and observations','area')
 if(s.state==='gas')return heading('Review gas records','Use existing specialist records and cylinder markings. The liquid and solid screens do not apply.')+fld('screenNote','Existing readings or records','Instrument, reported species, units, location and date','area')
 return heading('What do simple checks show?','Enter results from compatible, documented screening. The shortlist updates with each result.')+
 `<div class="${specialist(s)?'warn':'info'}">${specialist(s)?'Specialist review takes priority. Use existing findings only. ':''}${aqueousNote}</div>`+
 sel('water','Water behaviour',{...waterLabels,uncertain:'Inconclusive',na:'Not applicable'},'Not tested')+
 `<div class="two">${fld('ph','Reported pH','e.g. 8.3','number','min="-2" max="16" step="any" inputmode="decimal"')}${sel('basis','pH basis',basisLabels,'')}</div>
 <div id="prepMass" ${s.basis==='other'?'':'hidden'}>${fld('concentration','Reported concentration (g/L, optional)','e.g. 50','number','min="0.0001" max="5000" step="any" inputmode="decimal"')}<p class="meta">Use the documented mass per litre of solution. Record temperature in screening notes. Leave unknown values blank.</p></div>
 <div id="phInfo" class="small"></div>${s.state==='liquid'?fld('density','Liquid density (g/mL)','e.g. 0.87','number','min="0.01" max="25" step="any" inputmode="decimal"'):''}`+
 (s.state==='solid'?`<div class="extraScreens"><h3>Additional solid screens</h3>
 <p class="meta">Optional · Use existing documented results. Particle density excludes the spaces between grains. Bulk and tapped density cannot be used here.</p>
 <div class="two">${fld('solidDensity','True solid density (g/cm³)','e.g. 2.65','number','min="0.01" max="25" step="any" inputmode="decimal"')}${sel('ionScreen','Positive ion screen',{...screenIons,uncertain:'Inconclusive'},'No positive result')}</div>
 <p class="meta">A positive screen supports a family of salts. Record the method and any interference below. Enter confirmed results under Lab results.</p></div>`:'')+
 sel('acid','Existing record of bubbling on acid contact',{yes:'Bubbling reported',no:'No bubbling reported',uncertain:'Inconclusive',na:'Not applicable'},'No record')+
 '<p class="meta">Historical evidence only. Bubbling is non-specific. Acid contact can release toxic gases.</p>'+
 fld('screenNote','Screening notes','Sample fraction, conductivity, concentration, temperature or method','area')
}
function resultsList(){
 return `<div class="list">${s.lab.map((r,i)=>`<div class="box"><div class="itemHead"><h4 class="break">${e(resultText(r))}</h4>${btn('removeLab','Remove','plain red','',`data-id="${i}"`)}</div><p class="small">${e(r.ref)}</p></div>`).join('')}</div>`
}
function labScreen(){
 const all=rank(s)
 return heading('What can confirm the shortlist?','Use the most relevant method first. Add findings as reports arrive.')+
 `<div class="space"><div class="row"><h3>Returned results (${s.lab.length})</h3>${btn('lab','Add result','primary','plus')}</div>${resultsList()}</div>
 <div class="space"><h3>Recommended analysis</h3>${labPlan(s,all).map((p,i)=>`<div class="line"><div class="itemHead"><h4>${e(p.title)}</h4><span class="tag ${p.done||i?'':'teal'}">${p.done?'Recorded':i===0?'Priority':'If needed'}</span></div><p class="small">${e(p.text)}</p></div>`).join('')}</div>
 <p class="small space">A non-detect is limited to the method and reporting limit. Element and ion results can support several compounds.</p>`
}
function evidence(){
 const screen=s.state!=='gas'
 return terms([['Case',s.title||'Untitled case'],['Physical state',types[s.state]],['Colour',colours[s.colour]],['Appearance',s.shape.map(k=>appearances[k]).join(', ')],['Behaviour',Object.keys(signals).filter(k=>s.observed[k]&&s.observed[k]!=='unknown').map(k=>signals[k][0]+' — '+statusLabels[s.observed[k]]).join('\n')],['Observations',s.appearance],['Process',sectors[s.sector]],['Source',s.source],['Inventory',s.inventory.map(i=>get(i).name).join(', ')],['Context notes',s.notes],['Water behaviour',screen&&s.water?(waterLabels[s.water]||{uncertain:'Inconclusive',na:'Not applicable'}[s.water]):''],['pH',screen&&usablePH(s)?s.ph+' · '+preparation(s):''],['Liquid density',usefulDensity(s)?s.density+' g/mL':''],['True solid density',solidReading(s)?s.solidDensity+' g/cm³':''],['Ion screen',s.state==='solid'&&s.ionScreen?(screenIons[s.ionScreen]||'Inconclusive'):''],['Prior acid contact',screen&&s.acid?{yes:'Bubbling reported',no:'No bubbling reported',uncertain:'Inconclusive',na:'Not applicable'}[s.acid]:''],['Screening notes',s.screenNote],['Lab results',s.lab.map(r=>resultText(r)+'\n'+r.ref).join('\n\n')||'None recorded']])
}
function concluding(print=false){
 const all=rank(s),[t,desc]=summaryOf(s,all),next=nextCheck(s,all)
 return (print?`<h1>ChemPath · ${e(s.title||'Sample investigation')}</h1><p>${new Date().toLocaleDateString('en-ZA')}</p>`:heading('Investigation conclusion','Review the evidence and record your professional interpretation.'))+
 `<div class="info"><h3>${e(t)}</h3><p>${e(desc)}</p></div>`+
 (s.state==='gas'||s.water==='reacts'?'<div class="warn">Specialist review is required for safe characterisation.</div>':'')+alertText()+
 (print?`<div class="space"><h3>Assessor’s conclusion</h3><p>${e(s.verdict||'Pending')}</p></div>`:fld('verdict','Assessor’s conclusion','Final interpretation, limitations, assessor and report reference','area'))+
 `<div class="space"><h3>Evidence record</h3>${evidence()}</div>
 <div class="space"><h3>Outstanding review</h3><p class="small"><b>${e(next.name)}</b> · ${e(next.why)}</p></div>
 ${print?`<h2>Leading library profiles</h2>${shortlist(all).filter(a=>a.pos.length||a.neg.length).map(a=>`<div class="line"><h4>${e(a.x.name)} · ${e(fm(a.x))} · CAS ${a.x.cas}</h4>${detailsFor(a)}</div>`).join('')}<h2>Analytical considerations</h2>${labPlan(s,all).map(p=>`<p><b>${e(p.title)}</b> · ${e(p.text)}</p>`).join('')}`:''}
 <p class="small space">Screening hypotheses are conditional on this library and sample basis. The report does not establish purity, handling safety or waste classification.</p>`
}


function detailsFor(a){
 return `<div class="detail">${a.total?`<p class="small"><b>Comparable fields</b> · ${a.compared} of ${a.total} across colour and physical screens</p>`:''}${a.x.reviewWater?'<p class="red">Water data are for identification only. Check specialist compatibility guidance before handling.</p>':''}${a.pos.length?`<p><b class="tealtext">Supports</b> · ${e(a.pos.join(' · '))}</p>`:''}${a.neg.length?`<p><b class="red">Conflicts</b> · ${e(a.neg.join(' · '))}</p>`:''}${a.unknown.length?`<p class="small">Unresolved · ${e(a.unknown.join(', '))}</p>`:''}<p class="small">${e(a.x.cas)} · ${sourceLink(a.x)}</p>${btn('profile','View chemical profile','plain','',`data-id="${a.x.id}"`)}</div>`
}
function candidate(a,all){
 let label=a.neg.length?'Review':a.exact?'Lab report':a.lab?'Supported':a.score<=0?'Weak fit':tiedRank(a,all[0])&&a.score>=4&&all.filter(v=>tiedRank(v,a)).length<4?'Leading':'Possible'
 const cls=a.neg.length?'amber':label==='Possible'||label==='Weak fit'?'':'teal'
 return `<details class="match" data-id="${a.x.id}"><summary><span>${e(a.x.name)}<span class="formula">${e(fm(a.x))}</span></span><span class="tag ${cls}">${label}</span>${icon('down')}</summary>${detailsFor(a)}</details>`
}
function side(){
 const r=$('ranked'),all=rank(s),n=all.filter(a=>tiedRank(a,all[0])).length
 const open=[...r.querySelectorAll('details[open]')].map(x=>x.dataset.id)
 const vague=all.length>0&&all.every(a=>!a.pos.length&&!a.neg.length)
 let body='',note='',shown=shortlist(all)
 if(!all.length||vague){
  body=`<div class="empty">${picture(4)}<h3>${vague?all.length+' profiles to compare':'No candidates yet'}</h3><p class="small">${vague?'Add a colour, appearance or process to narrow the list.':'Select a physical state and add observations to see possible matches here.'}</p></div>`
 }else{
  if(all[0].score<=0)note='No clear match. Consider a mixture or a chemical outside the library.'
  else if(n>1)note=`${n} profiles tie for first. More evidence can separate them.`
  else if(mixed(s))note='Possible constituents of the mixture. Verify each phase separately.'
  else if(s.lab.some(r=>r.target==='outside'))note='An identification outside the library was reported. The profiles below reflect screening only.'
  else if(s.lab.length&&all[0].exact)note='The report describes the tested sample only.'
  else note='Ranked by the evidence entered. Expand a candidate to see why.'
  if(shown.length>5){
   const first=shown.findIndex(a=>tiedRank(a,shown[4]))+1
   note+=' Positions '+first+'–'+shown.length+' are tied. All are included.'
  }
  body=`<p class="small padded">${note}</p><div class="shortlistRows" ${shown.length>5?'tabindex="0" role="region" aria-label="Shortlist including tied candidates"':''}>${shown.map(a=>candidate(a,all)).join('')}</div>`
 }
 r.innerHTML=`<div class="bar"><h2>${icon('stack')}Candidate shortlist</h2><span class="count ${all.length&&!vague?'good':''}">${!all.length?'0':vague?'Open':all[0].score<=0?'Review':shown.length>5?shown.length+' incl. ties':`Top ${shown.length}`}</span></div>${body}<div class="sideFoot">${all.length?btn('all',`Compare all ${all.length} profiles`,'plain','book'):`${icon('book')}${DB.length} chemical profiles in the library`}</div>`
 for(let d of r.querySelectorAll('details'))if(open.includes(d.dataset.id))d.open=true
 const c=nextCheck(s,all),jump={state:0,inventory:1,colour:0,water:2,ph:2,basis:2,matrix:2,density:2,solidDensity:2,ionScreen:2,lab:3,specialist:3,review:4}[c.id]
 $('nextCheck').innerHTML=!s.state?'':`<h3>${icon('bulb')}What should I check next?</h3><h4>${e(c.name)}</h4>${c.detail?`<p>${e(c.detail)}</p>`:''}${c.pairs?`<p class="checkStats">Reference data for ${c.known} of ${c.total} leading profiles · ${c.pairs} distinguishable pair${c.pairs===1?'':'s'}</p>`:''}<p>${e(c.why)}</p>${c.alternative?`<p><b>Also useful</b> · ${e(c.alternative)}</p>`:''}${(c.id==='ph'||c.id==='water')?'<p>Only use compatible, documented results.</p>':''}${jump!==s.step?btn('goto','View '+stages[jump].toLowerCase(),'plain','',`data-step="${jump}"`):''}`
 if($('phInfo'))$('phInfo').textContent=s.ph!==''&&!usablePH(s)?'Check the pH value. It is outside the comparison range.':usablePH(s)&&s.basis==='unknown'?'Select the pH basis to use this result in matching.':usablePH(s)&&s.basis==='other'?(concentrationKnown(s)&&DB.some(x=>x.phRefs?.some(r=>r.gL===+s.concentration))?'Using matching concentration references where available. Check the reported temperature and grade.':'Using broad pH bands only.') :''
 const mobile=$('showMobile')
 if(mobile){mobile.textContent='View shortlist';mobile.style.display=s.state?'':'none'}
}
function draw(){
 document.body.dataset.step=String(s.step)
 $('rename').innerHTML=`${e(s.title||'Untitled case')}${icon('pencil')}`
 $('steps').innerHTML=stages.map((title,i)=>`${i?`<i class="${i<=s.step?'done':''}"></i>`:''}${btn('goto',`<span>${i+1}</span><span class="stepLabel">${title}</span>`,i===s.step?'active':i<s.step?'past':'','',`data-step="${i}" ${i===s.step?'aria-current="step"':''}`)}`).join('')
 $('page').innerHTML=[observations,context,screening,labScreen,concluding][s.step]()
 $('actions').innerHTML=`${s.step?btn('back','Back',''):``}${btn('short','View shortlist','btnMobile plain','','id="showMobile"')}<div style="margin-left:auto">${s.step===4?btn('print','Print / save PDF','primary','print'):btn('continue',s.step===3?'Review conclusion':'Continue','primary')}</div>`
 side()
}
function go(i){
 if(i>0&&!s.state){toast('Select the physical state to start your shortlist.');return}
 if(s.step===2&&$('page').querySelector('input:invalid')){document.querySelector('#page input:invalid').reportValidity();return}
 s.step=i;draw()
 const top=$('steps').getBoundingClientRect().top
 if(top<0)window.scrollBy({top:top-14})
 $('pageTitle')?.focus({preventScroll:true})
}
function modal(title,body){
 const d=$('dialog')
 if(!d.open)lastFocus=document.activeElement
 $('modal').innerHTML=`<div class="modalHead"><h2 id="dialogTitle">${e(title)}</h2>${btn('close','','btnIcon','close','aria-label="Close"')}</div><div class="modalBody">${body}</div>`
 d.setAttribute('aria-labelledby','dialogTitle');if(!d.open)d.showModal()
 $('modal').querySelector('input:not([type="hidden"]),select,textarea')?.focus()
}
function closeModal(){$('dialog').close();$('modal').replaceChildren();lastFocus?.focus({preventScroll:true})}
function confirmAction(title,copy,action,label){
 pending=action
 modal(title,`<p>${e(copy)}</p><div class="actions">${btn('accept',e(label),'primary')}${btn('close','Cancel')}</div>`)
}
function dirty(){return Object.keys(s).filter(k=>k!=='step').some(k=>JSON.stringify(s[k])!==JSON.stringify(fresh()[k]))}
function swap(v){
 s=v;draw();window.scrollTo({top:0})
}
function replaceCase(v,t){
 if(dirty())confirmAction(t,'This replaces the current entries in this tab. Save the current case first if you need it later.',()=>swap(v),t)
 else swap(v)
}
const norm=t=>String(t).normalize('NFKC').toLowerCase().replace(/sulph/g,'sulf').replace(/[^a-z0-9]/g,'')
function searchList(mode){
 const f=$('search').value,needle=norm(f),source=mode==='all'?rank(s):DB.map(x=>({x})).sort((a,b)=>a.x.name.localeCompare(b.x.name))
 const items=source.filter(({x})=>[x.name,x.aka,x.formula,x.cas].some(t=>norm(t).includes(needle)))
 $('numResults').textContent=items.length+' '+(items.length===1?'profile':'profiles')
 $('libraryList').innerHTML=items.length?items.map(a=>{
  const x=a.x,added=s.inventory.includes(x.id)
  if(mode==='all')return candidate(a,source)
  return `<div class="libraryLine">${btn('profile',`${e(x.name)}<small>${e(fm(x))} · CAS ${x.cas}</small>`,'libName','',`data-id="${x.id}"`)}${mode==='inventory'?btn('toggleInventory',added?'Added':'Add',added?'smallBtn selected':'smallBtn',added?'check':'plus',`data-id="${x.id}" aria-pressed="${added}" aria-label="${added?'Remove':'Add'} ${e(x.name)}"`):''}</div>`
 }).join(''):'<p class="small space">No profiles match this search. You can record an unlisted material in the context notes.</p>'
}
function library(mode){
 modal(mode==='all'?'Compare candidates':mode==='inventory'?'Site inventory':'Reference library',`<div class="searchWrap"><input type="search" id="search" placeholder="Search by name, formula or CAS number" aria-label="Search profiles"><div class="row"><span class="meta" id="numResults"></span>${mode==='inventory'?btn('close','Done','plain'):btn('about','Method & sources','plain')}</div></div><div id="libraryList"></div>`)
 $('search').oninput=()=>searchList(mode);searchList(mode)
}
function profile(x){
 const h=rank(s).find(a=>a.x.id===x.id)
 modal(x.name,`<div class="row"><b>${e(fm(x))}</b><span class="small">CAS ${x.cas}</span></div>`+terms([['Also called',x.aka],['Physical state',types[x.state]],['Typical colour',x.color.map(k=>colours[k]).join(', ')],['Forms',x.shape.map(k=>appearances[k]).join(', ')],['Water behaviour',waterLabels[x.water]||'Not compared'],['Aqueous pH',x.id===1044?'8.0–8.6 at 1% under JECFA conditions':phBands(x).map(k=>phLabels[k]).join(' or ')||'Not compared'],['True solid density',x.rho?densityLabel(x.rho)+' (approx.)':''],['Ion family',screenIons[x.screenIon]||''],['Liquid density',x.density?'Approx. '+x.density+' g/mL':''],['Process tags',x.industry.map(k=>sectors[k]).join(', ')]])+
 `<p class="space small">${sourceLink(x)} ${x.id===1044?' · '+ext('https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/Monograph1/Additive-407.pdf','JECFA reference'):''}</p>
 ${x.formSource?ext(x.formSource,'Form reference'):''} ${x.propertySource?ext(x.propertySource,'Additional property source'):''}
 ${x.reviewWater?'<p class="warn">Recorded solubility does not establish safe contact with water. Refer to the safety card and specialist review.</p>':''}
 ${(x.phRefs||[]).map(r=>`<p class="small space">pH ${e(phReferenceText(r))} · ${ext(r.url,'Supplier data')}</p>`).join('')}
 <p class="small space">Typical properties and process associations are approximate screening aids. Check the original reference and product grade. Do not infer compatibility from this profile.</p>
 ${h?`<h3>Evidence in this case</h3><p class="small">${e(h.pos.join(' · ')||'No distinguishing evidence yet.')}</p><p class="small red">${e(h.neg.join(' · '))}</p>`:''}
 <div class="actions">${btn('profileToggle',s.inventory.includes(x.id)?'Remove from inventory':'Add to inventory','primary','',`data-id="${x.id}"`)}${btn('library','Reference library','plain')}</div>`)
}
function about(){
 modal('Method & sources',`<p>ChemPath ranks a limited set of industrial chemical profiles. It cannot establish the identity of arbitrary unknowns.</p>
 <h3>How matching works</h3><p class="small">Physical state defines the comparison group. A sludge includes potential solid and liquid constituents. A named lab finding can bring in a profile from another group. Matching appearance, process tags and site inventory add support. Missing reference values earn no match or conflict. When a reference is incomplete, ChemPath partially normalises the remaining positive evidence, capped at 1.5 points. Inventory, process, behaviour, ion screens and lab results are scored separately. A conflict reduces the rank. Fewer conflicts break a score tie. Profiles still tied share a rank. All ties at fifth place are included, with library order used only for display. Some solids can appear white in bulk and colourless as individual crystals.</p>
 <p class="small">The values are heuristic, without a probability interpretation. A returned compound identification carries more weight than a screening match. Positive elemental and ion findings can support several profiles. They do not establish a unique salt. Notes are never interpreted automatically.</p>
 <h3>Simple tests</h3><p class="small">The next check favours properties that separate more pairs of close contenders, have broad reference coverage and require less effort. Recommendations refer to recorded observations or compatible existing results. True solid density uses approximate values from safety cards or the linked source. A difference within 6% supports a match, while more than 18% is flagged. Values between those limits are inconclusive. Positive ion screens give modest support only and are superseded by a lab finding for the same ion. Costs and turnaround times vary by laboratory.</p>
 <p class="small">For screening only, approximate aqueous pH bands use boundaries at 6, 8 and 10. Temperature, concentration and mixtures shift these bands. Choose Other documented preparation to add g/L. Matching concentrations use product references for urea, potassium and calcium chlorides, sodium persulphate, sodium metabisulphite and copper(II) sulphate pentahydrate. A single reported value is not an exclusion limit. No concentration interpolation or temperature correction is applied. Sodium bicarbonate retains its separate 1% reference. See individual profiles for conditions. Liquid densities are rounded. Water behaviour groups vary with temperature and formulation.</p>
 <h3>Use and limitations</h3><p class="small">For competent technical reviewers. Never use a shortlist to authorise handling or mixing. Confirm compatibility before sampling. Escalate active releases, unstable material and suspected radiation through site procedures.</p>
 <h3>Reference sources</h3><ul>
 <li>${ext('https://www.inchem.org/pages/icsc.html','ILO/WHO International Chemical Safety Cards')} and linked supplier profiles for identities and physical properties. Industry tags, screening bands and matching rules are ChemPath interpretations.</li>
 <li>${ext('https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/Monograph1/Additive-407.pdf','FAO/JECFA sodium hydrogen carbonate specification')}</li>
 <li>${ext('https://pubs.usgs.gov/info/diffraction/html/','USGS powder diffraction')} and ${ext('https://www.epa.gov/hw-sw846/sw-846-compendium','EPA SW-846 analytical methods')}</li>
 <li>${ext('https://www.cdc.gov/niosh/npg/npgd0562.html','NIOSH acid incompatibility example')} · ${ext('https://nnr.co.za/contact/','South African NNR contacts')}</li></ul>
 <p class="small">Your entries stay in this tab. Save a JSON case file to resume later. A downloaded HTML copy contains the tool and library only.</p>`)
}


function labDialog(){
 const all=rank(s),choice=labPlan(s,all).find(t=>t.id&&Object.hasOwn(methods,t.id)&&!t.done)
 modal('Add a laboratory result',`<form id="labForm"><label class="field">Analytical method<select id="method">${options(methods,choice?.id||'other')}</select></label>
 <label class="field">Reported outcome<select id="outcome" required></select></label><div id="targetBody"></div>
 <label class="field">Report reference & findings<textarea id="ref" maxlength="2000" required placeholder="Report ID, sample fraction, values and reporting limits"></textarea></label>
 <p class="small space">Use a compound identification only when the laboratory explicitly reports one. A library hit on its own is tentative.</p>
 <div class="actions"><button class="primary" type="submit">Record result</button>${btn('close','Cancel')}</div></form>`)
 const renderTarget=()=>{
  const v=$('outcome').value, target=$('targetBody')
  if(['na','uncertain',''].includes(v)){target.innerHTML='';return}
  const x=all.map(a=>a.x),rest=DB.filter(i=>!x.includes(i))
  const list=v==='element'?options(Object.fromEntries(elements.map(el=>[el,el])),'','Choose element'):v==='ion'?options(ions,'','Choose ion'):`<option value="">Select a reported compound</option>${v==='match'?'<option value="outside">Identified outside this library</option>':''}<optgroup label="Leading profiles">${x.slice(0,6).map(k=>`<option value="${k.id}">${e(k.name)}</option>`).join('')}</optgroup><optgroup label="Other profiles">${[...x.slice(6),...rest].sort((a,b)=>a.name.localeCompare(b.name)).map(k=>`<option value="${k.id}">${e(k.name)} · ${k.cas}</option>`).join('')}</optgroup>`
  target.innerHTML=`<label class="field">${v==='element'?'Element':v==='ion'?'Ion':'Reference profile'}<select id="target" required>${list}</select></label><div id="otherTarget"></div>`
  $('target').onchange=()=>$('otherTarget').innerHTML=$('target').value==='outside'?'<label class="field">Laboratory chemical name<input id="custom" maxlength="180" required></label>':''
 }
 const refresh=()=>{
  const m=$('method').value
  let allowed=['match','possible','excluded','uncertain','na']
  if(['xrf','icp'].includes(m))allowed=['element','uncertain','na']
  if(m==='ic')allowed=['ion','uncertain','na']
  if(m==='other')allowed=Object.keys(outcomes)
  $('outcome').innerHTML=options(Object.fromEntries(allowed.map(k=>[k,outcomes[k]])),'','Select what the lab reported');renderTarget()
 }
 $('method').onchange=refresh;$('outcome').onchange=renderTarget;refresh()
 $('labForm').onsubmit=ev=>{ev.preventDefault()
  const entry={method:$('method').value,outcome:$('outcome').value,target:$('target')?.value||'',ref:$('ref').value.trim()}
  if(entry.target==='outside'){
   entry.custom=$('custom').value.trim()
   if(!entry.custom){$('custom').focus();return}
  }
  if(!entry.ref){$('ref').focus();return}
  if(s.lab.some(r=>['method','outcome','target','custom'].every(k=>r[k]===entry[k])&&entry.target)){ $('ref').setCustomValidity('This finding is already recorded. Remove the earlier entry to replace it.');$('ref').reportValidity();return }
  s.lab.push(entry);closeModal();draw();toast('Result added to the case.')
 }
 $('labForm').oninput=()=>$('ref').setCustomValidity('')
}
function save(){
 if($('page').querySelector('input:invalid')){ $('page').querySelector('input:invalid').reportValidity();return }
 const file=new Blob([JSON.stringify({tool:'ChemPath',version:3,case:s,review:conclusionData(s)},null,2)],{type:'application/json'})
 const url=URL.createObjectURL(file),a=document.createElement('a')
 a.href=url;a.download=(s.title.trim().replace(/[^a-z0-9 _-]/gi,'').slice(0,80)||'ChemPath')+'.json'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function readCase(v){
 if(v?.tool!=='ChemPath')throw Error('Choose a ChemPath JSON case file.')
 const old=!v.version&&v.observations&&typeof v.observations==='object'
 const a=old?{...fresh(),title:v.name||'',state:v.state==='other'?'unknown':v.state||'',appearance:v.appearance||'',source:v.origin||'',notes:[v.notes,v.candidate, ...Object.entries(v.results||{}).filter(([k,r])=>r.note||r.status!=='nt').map(([k,r])=>`${k} (${r.status}) ${r.note||''}`)].filter(Boolean).join('\n'),observed:v.observations}:v.case
 const assert=p=>{if(!p)throw Error('The case is incomplete or contains an unsupported value.')}
 assert((old||v.version===3)&&a&&typeof a==='object')
 let b=fresh()
 for(const k of Object.keys(b))if(typeof b[k]==='string'){
  if(['concentration','ionScreen','solidDensity'].includes(k)&&a[k]===undefined)continue // Older v3 cases
  assert(typeof a[k]==='string'&&a[k].length<20000);b[k]=a[k]
 }
 for(const [k,obj] of Object.entries({state:types,sector:sectors,colour:colours,basis:basisLabels,water:{...waterLabels,uncertain:1,na:1},acid:{yes:1,no:1,uncertain:1,na:1}}))assert(b[k]===''||Object.hasOwn(obj,b[k]))
 assert(Array.isArray(a.inventory)&&a.inventory.every(id=>Number.isInteger(id)&&byId.has(id)))
 b.inventory=[...new Set(a.inventory)]
 assert(Array.isArray(a.shape)&&a.shape.every(k=>formsFor(a.state).includes(k)))
 b.shape=[...new Set(a.shape)]
 for(const k of Object.keys(signals)){const val=a.observed?.[k];if(val!==undefined){assert(typeof val==='string'&&Object.hasOwn(statusLabels,val));b.observed[k]=val}}
 assert(Number.isInteger(a.step)&&a.step>=0&&a.step<=4)
 b.step=b.state?a.step:0
 assert(!b.solidDensity||solidReading(b))
 assert(!b.ionScreen||(b.state==='solid'&&(b.ionScreen==='uncertain'||Object.hasOwn(screenIons,b.ionScreen))))
 assert(!b.concentration||concentrationKnown(b))
 assert(!b.ph||numeric(b.ph,-2,16));assert(!b.density||numeric(b.density,.01,25))
 assert(Array.isArray(a.lab)&&a.lab.length<500)
 for(const r of a.lab){
  assert(r&&['method','outcome','target','ref'].every(k=>typeof r[k]==='string'))
  assert(Object.hasOwn(methods,r.method)&&Object.hasOwn(outcomes,r.outcome)&&r.ref.trim())
  if(['xrf','icp'].includes(r.method))assert(['element','uncertain','na'].includes(r.outcome))
  if(r.method==='ic')assert(['ion','uncertain','na'].includes(r.outcome))
  if(r.outcome==='element')assert(elements.includes(r.target))
  else if(r.outcome==='ion')assert(Object.hasOwn(ions,r.target))
  else if(['na','uncertain'].includes(r.outcome))assert(!r.target)
  else if(r.target==='outside')assert(r.outcome==='match'&&typeof r.custom==='string'&&r.custom.trim()&&r.custom.length<=180)
  else assert(get(r.target)&&String(+r.target)===r.target)
  b.lab.push({method:r.method,outcome:r.outcome,target:r.target,ref:r.ref,...(r.target==='outside'?{custom:r.custom}:{})})
 }
 return b
}
function toggle(list,k){return list.includes(k)?list.filter(z=>z!==k):[...list,k]}
function chooseState(k){
 s.state=k
 s.shape=s.shape.filter(f=>formsFor(k).includes(f))
 if(k!=='liquid')s.density=''
 if(k!=='solid'){s.solidDensity='';s.ionScreen=''}
 if(k==='gas'||k==='unknown'){s.ph='';s.water='';s.basis='unknown';s.concentration='';s.acid=''}
}
function pick(b){
 const k=b.dataset.key,v=b.dataset.value
 if(k==='state'){
  if(s.state===v)return
  if((['gas','unknown'].includes(v)&&(s.water||s.ph||s.acid))||s.density||s.solidDensity||s.ionScreen||s.shape.some(t=>!formsFor(v).includes(t))){
   confirmAction('Change physical state?','Incompatible appearance and screening fields will be cleared. The laboratory record will stay in this case.',()=>{chooseState(v);draw()},'Change state');return
  }
  chooseState(v)
 }else if(k==='shape')s.shape=toggle(s.shape,v)
 else s[k]=s[k]===v?'':v
 const opened=['flags','freeNote'].filter(id=>$(id)?.open)
 draw();for(const id of opened)$(id).open=true
 $('page').querySelector(`[data-key="${k}"][data-value="${v}"]`)?.focus({preventScroll:true})
}
function rename(){
 modal('Case reference',`<form id="titleForm"><label class="field">Sample ID or case name<input id="name" placeholder="e.g. WT-024" maxlength="96" value="${e(s.title)}"></label><div class="actions"><button type="submit" class="primary">Save name</button>${btn('close','Cancel')}</div></form>`)
 $('name').select();$('titleForm').onsubmit=ev=>{ev.preventDefault();s.title=$('name').value.trim();closeModal();draw()}
}
function start(){
 $('mark').innerHTML=icon('mark')
 $('tools').innerHTML=[['library','Reference library','book'],['open','Open case','folder'],['save','Save case','save'],['new','New case','plus']].map(([a,l,i])=>btn(a,`<span>${l}</span>`,'',i,`aria-label="${l}" title="${l}"`)).join('')
 $('example').innerHTML=icon('flask')+'<span>Load example</span>'
 $('local').innerHTML=icon('lock')+'Browser only · Save your case before leaving'
 $('page').addEventListener('input',ev=>{
  const t=ev.target
  if(t.dataset.signal){
   s.observed[t.dataset.signal]=t.value;$('warnings').innerHTML=alertText();$('flagCount').textContent=positives(s).length||''
  }else if(t.dataset.key&&t.matches('input,select,textarea'))s[t.dataset.key]=t.value
  else return
  if(t.dataset.key==='basis'){
   $('prepMass').hidden=s.basis!=='other'
   if(s.basis!=='other')$('field-concentration').value=s.concentration=''
  }
  if(!['appearance','source','notes','verdict'].includes(t.dataset.key))side()
 })
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('button[data-act]');if(!b)return
  const {act,id,step}=b.dataset
  switch(act){
   case 'goto':go(+step);break
   case 'continue':go(s.step+1);break
   case 'back':go(s.step-1);break
   case 'pick':pick(b);break
   case 'short':$('ranked').scrollIntoView({block:'start',behavior:'smooth'});break
   case 'new':replaceCase(fresh(),'Start new case');break
   case 'example':replaceCase(example(),'Load example');break
   case 'open':$('file').click();break
   case 'save':save();break
   case 'rename':rename();break
   case 'library':case 'all':case 'inventory':library(act);break
   case 'about':about();break
   case 'profile':profile(get(id));break
   case 'toggleInventory':case 'removeItem':case 'profileToggle':
    s.inventory=toggle(s.inventory,+id)
    if(act==='profileToggle')closeModal()
    if(act==='toggleInventory'){searchList('inventory');$('libraryList').querySelector(`[data-act="toggleInventory"][data-id="${id}"]`)?.focus({preventScroll:true})}
    draw();break
   case 'close':closeModal();break
   case 'accept':{let f=pending;pending=null;closeModal();f();break}
   case 'lab':labDialog();break
   case 'removeLab':confirmAction('Remove result?',resultText(s.lab[id]),()=>{s.lab.splice(+id,1);draw()},'Remove result');break
   case 'print':$('print').innerHTML=concluding(true);window.print();break
  }
 })
 $('file').onchange=async ev=>{
  const f=ev.target.files[0];ev.target.value='';if(!f)return
  try{if(f.size>3000000)throw Error('Choose a ChemPath file under 3 MB.')
   const a=JSON.parse(await f.text()),v=readCase(a);replaceCase(v,'Open saved case')
  }catch(err){toast(err instanceof SyntaxError?'This is not a valid JSON file.':err.message)}
 }
 window.addEventListener('beforeprint',()=>{$('print').innerHTML=concluding(true)})
 window.addEventListener('afterprint',()=>{$('print').replaceChildren()})
 draw()
}
start()

