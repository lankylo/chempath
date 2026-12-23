
const byId=new Map(DB.map(x=>[x.id,x]))
const get=id=>byId.get(+id)
const types={solid:'Solid',liquid:'Liquid',sludge:'Sludge / mix',gas:'Gas',unknown:'Unknown'}
const colours={white:'White',clear:'Colourless',grey:'Grey',black:'Black',brown:'Brown',yellow:'Yellow',orange:'Orange',red:'Red',pink:'Pink',green:'Green',blue:'Blue',purple:'Purple',mixed:'Mixed'}
const appearances={powder:'Powder',crystal:'Crystals',granules:'Granules / pellets',pieces:'Flakes / pieces',hygroscopic:'Moisture uptake',viscous:'Viscous',oily:'Oily',layers:'Layers',suspended:'Suspended solids'}
const sectors={water:'Water treatment',mine:'Mining & mineral processing',metal:'Metal refining & finishing',cement:'Cement & construction',clean:'Cleaning & detergents',food:'Food & beverage',fuel:'Fuels & petrochemicals',paint:'Paints & coatings',fert:'Fertiliser production'}
const signals={
 fumes:['Fumes or visible mist','Review airborne exposure and emission records. An uncontrolled release needs site response. A suitable functioning fume hood and task-specific PPE may be appropriate for stable laboratory samples after compatibility review.'],
 odour:['Previously reported odour','Use existing records only. Odour cannot establish a safe concentration or identity.'],
 heat:['Self-heating, smoke or gas evolution','Review possible decomposition with the site response team before any sample handling. Keep clear of active releases.'],
 pressure:['Bulging, pressure or leaking container','Keep clear. Refer compromised containment to the site emergency team. Do not open or move it.'],
 reactivity:['Reaction to air or moisture','Use records and specialist characterisation. Water contact or ordinary sample preparation could trigger a reaction.'],
 radiation:['Radiation reading or source marking','Keep clear. Notify the site radiation protection officer and relevant authority. In South Africa use the NNR emergency channel for applicable nuclear incidents.'],
 corrosion:['Corrosion or etching','Check materials of construction, historic pH data and possible corrosive constituents.'],
 dust:['Dust release','Consider inhalation and combustible dust hazards in the containment review.'],
 flammable:['Flammability indicated','Review ignition controls and existing flammability data with the laboratory.']
}
const waterLabels={soluble:'Readily soluble / miscible',partial:'Limited solubility',low:'Very low / separate phase',reacts:'Reaction reported'}
const phLabels={acid:'Acidic',neutral:'Near neutral',mild:'Mildly alkaline',base:'Alkaline'}
const basisLabels={one:'1% aqueous solution',aqueous:'As-received aqueous sample',other:'Other documented preparation',unknown:'Basis unknown'}
const methods={xrd:'XRD',ftir:'FTIR',raman:'Raman',gc:'GC-MS',lc:'LC-MS',ic:'Ion chromatography',icp:'ICP-OES / ICP-MS',xrf:'XRF',gas:'Specialist gas analysis',other:'Other lab method'}
const outcomes={match:'Compound identified by lab',possible:'Tentative compound match',excluded:'Target not detected',element:'Element detected',ion:'Ion detected',uncertain:'Inconclusive',na:'Not applicable'}
const ions={chloride:'Chloride',sulphate:'Sulphate',sulphite:'Sulphite',carbonate:'Carbonate',bicarbonate:'Bicarbonate',nitrate:'Nitrate',phosphate:'Phosphate',ammonium:'Ammonium',fluoride:'Fluoride'}
const ionMarkers={chloride:/Cl(?![a-zO])/,sulphate:/SO4/,sulphite:/SO3/,carbonate:/(?:Ca|Na2|K2|Mg|Ba|Ni|Pb|Sr|Li2)CO3/,bicarbonate:/HCO3/,nitrate:/NO3/,phosphate:/PO4/,ammonium:/NH4/,fluoride:/F(?![a-z])/}
const elements=[...new Set(DB.flatMap(x=>x.formula.match(/[A-Z][a-z]?/g)||[]))].sort()
const formsFor=state=>state==='liquid'?['viscous','oily','layers','suspended']:state==='gas'?[]:state==='sludge'?['viscous','oily','layers','suspended','granules']:['powder','crystal','granules','pieces','hygroscopic']
const fresh=()=>({step:0,title:'',state:'',colour:'',shape:[],observed:{},appearance:'',sector:'',source:'',inventory:[],notes:'',water:'',ph:'',basis:'unknown',concentration:'',density:'',solidDensity:'',ionScreen:'',acid:'',screenNote:'',lab:[],verdict:''})
const example=()=>({...fresh(),title:'WT-024 · White powder',state:'solid',colour:'white',shape:['powder','crystal'],sector:'water',source:'Water treatment chemical store',inventory:[1044,1135,1193,408,2001,952,1197],appearance:'Dry white crystalline powder in an unlabelled bag.',notes:'Demonstration case. The seven inventory entries are illustrative, not a closed list.'})
const positives=s=>Object.keys(signals).filter(k=>s.observed[k]==='yes')
const specialist=s=>s.state==='gas'||s.water==='reacts'||positives(s).some(k=>['pressure','heat','radiation','reactivity'].includes(k))
const mixed=s=>s.state==='sludge'||s.shape.some(a=>['layers','suspended'].includes(a))||s.colour==='mixed'
const phBand=n=>n<6?'acid':n<8?'neutral':n<10?'mild':'base'
const observedResult=v=>v!==''&&v!=='na'&&v!=='unknown'&&v!=='nd'&&v!=='uncertain'
const numeric=(v,min,max)=>v!==''&&Number.isFinite(+v)&&+v>=min&&+v<=max
const usablePH=s=>s.state!=='gas'&&numeric(s.ph,-2,16)
const usefulDensity=s=>s.state==='liquid'&&numeric(s.density,.01,25)
const screenIons={chloride:'Chloride',nitrate:'Nitrate',sulphate:'Sulphate'}
const solidReading=s=>s.state==='solid'&&numeric(s.solidDensity,.01,25)
const densityLabel=r=>r.join('–')+' g/cm³'
const rhoDistance=(n,r)=>Math.max(0,(r[0]-n)/r[0],(n-r.at(-1))/r.at(-1))
const recordedIon=(s,key)=>s.lab.some(r=>r.outcome==='ion'&&r.target===key)
const carbonate=x=>ionMarkers.carbonate.test(x.formula)||ionMarkers.bicarbonate.test(x.formula)
const relevant=(x,s)=>s.state==='unknown'||(s.state==='sludge'?x.state!=='gas':s.state===x.state)
const dbSource=x=>x.url||`https://inchem.org/documents/icsc/icsc/eics${String(x.id).padStart(4,'0')}.htm`
// Match the documented preparation only. A point is not a tolerance interval.
const phReferenceText=r=>(r.point!=null?'≈ '+r.point:r.min+'–'+r.max)+' at '+r.gL+' g/L, '+r.temp+' °C'
const concentrationKnown=s=>s.basis==='other'&&numeric(s.concentration,0.0001,5000)
const preparation=s=>basisLabels[s.basis]+(concentrationKnown(s)?' · '+s.concentration+' g/L':'')
const phBands=x=>[x.ph,...(x.phAlt||[])].filter(Boolean)
function comparePH(x,s,add,unknown){
 const p=+s.ph
 if(!x.ph||s.basis==='unknown'){unknown.push('Comparable pH');return 0}
 if(x.id===1044&&s.basis==='one'){
  if(p>=8&&p<=8.6){add(6,'pH fits the 1% reference range');return 1}
  add(-5,'Outside the 1% pH reference range');return 0
 }
 const ref=concentrationKnown(s)&&x.phRefs?.find(r=>r.gL===+s.concentration)
 if(ref){
  if(ref.point===p||(p>=ref.min&&p<=ref.max)){
   add(3,'Consistent with reference pH '+phReferenceText(ref));return 1
  }
  if(ref.point==null){
   add(-1,'Outside reference pH '+phReferenceText(ref)+' · review conditions');return 0
  }
  // A different value from a single example is not an exclusion.
 }
 const bands=phBands(x),band=phBand(p)
 if(bands.includes(band)){
  add(s.basis==='other'||bands.length>1?1:3,phLabels[band]+' pH (broad band)');return 1
 }
 const order=['acid','neutral','mild','base'],j=order.indexOf(band)
 const delta=Math.min(...bands.map(v=>Math.abs(order.indexOf(v)-j)))
 const close=bands.some(v=>Math.abs(order.indexOf(v)-j)===1&&Math.abs(p-[6,8,10][Math.min(order.indexOf(v),j)])<.4)
 if(close)unknown.push('pH near a band boundary')
 else add(s.basis==='other'?-1:delta>1?-5:-2,'Typical pH differs')
 return 0
}
// Partial normalisation of comparable evidence. Missing references cannot earn
// matches or count as conflicts. Cap the adjustment to protect sparse profiles.
function evidenceScore(points,available,missing){
 if(points<=0||!missing||!available)return points
 const scale=Math.sqrt(1+missing/(available+4))
 return Math.round((points+Math.min(1.5,points*(scale-1)))*100)/100
}
function rank(s){
 if(!s.state)return []
 const signal=positives(s)
 const results=DB.filter(x=>relevant(x,s)||s.lab.some(r=>+r.target===x.id&&['match','possible'].includes(r.outcome))).map(x=>{
  const pos=[],neg=[],unknown=[]
  let score=0,screen=0,lab=false,exact=false,context=0
  const add=(n,why)=>{score+=n;(n>0?pos:neg).push(why)}
  let available=0,missing=0,compared=0,unavailable=0
  function channel(has,weight){
   if(has){available+=weight;compared++}
   else{missing+=weight;unavailable++}
  }
  if(!relevant(x,s))add(-6,'Lab identity differs from the recorded physical state')
  if(s.colour&&s.colour!=='mixed'){
   channel(x.color.length,3)
   if(x.color.includes(s.colour))add(3,colours[s.colour]+' appearance')
   else if(x.color.length)add(mixed(s)?-1:-5,'Typical colour differs')
   else unknown.push('Colour')
  }
  const forms=s.shape.filter(k=>x.shape.includes(k))
  if(forms.length)add(Math.min(2,forms.length),forms.map(k=>appearances[k]).join(', '))
  // Keep inventory, process, lab and hazard points outside normalisation.
  const appearanceScore=score
  score=0
  if(s.sector&&x.industry.includes(s.sector)){add(2,'Process association');context++}
  if(s.inventory.includes(x.id)){add(6,'On site inventory');context++}
  const matched=signal.filter(k=>x.sig.includes(k))
  if(matched.length)add(Math.min(3,matched.length*1.5),'Reported behaviour may fit')
  const prior=score
  score=appearanceScore
  if(s.state!=='gas'&&observedResult(s.water)){
   if(s.water!=='reacts'&&x.water!=='reacts')channel(x.water,4)
   if(!x.water)unknown.push('Water behaviour')
   else if(s.water===x.water){add(4,waterLabels[x.water]);screen++}
   else if(s.water==='reacts'||x.water==='reacts')unknown.push('Reaction needs review')
   else add(mixed(s)?-1:[s.water,x.water].includes('partial')?-2:-6,'Water behaviour differs')
  }
  if(usablePH(s)){
   if(s.basis!=='unknown')channel(x.ph,s.basis==='other'?1:3)
   screen+=comparePH(x,s,add,unknown)
  }
  if(usefulDensity(s)&&x.state==='liquid'){
   channel(x.density,3)
   if(!x.density)unknown.push('Density')
   else if(Math.abs(x.density-s.density)<=.06){add(3,'Similar density');screen++}
   else if(Math.abs(x.density-s.density)>.15)add(-4,'Reference density differs')
  }
  if(solidReading(s)&&x.state==='solid'){
   channel(x.rho,3)
   if(!x.rho)unknown.push('Solid density')
   else{
    const delta=rhoDistance(+s.solidDensity,x.rho)
    if(delta<=.06){add(3,'Similar solid density · '+densityLabel(x.rho));screen++}
    else if(delta>.18)add(-3,'Solid density differs')
   }
  }
  score=evidenceScore(score,available,missing)+prior
  if(s.state==='solid'&&s.ionScreen&&x.screenIon===s.ionScreen&&!recordedIon(s,s.ionScreen)){
   add(2,screenIons[s.ionScreen]+' screen supports this family');screen++
  }
  if(s.state!=='gas'&&s.acid==='yes'&&carbonate(x))add(1,'Reported bubbling is consistent, but non-specific')
  for(const r of s.lab){
   if(r.outcome==='element'&&elements.includes(r.target)&&x.formula.match(/[A-Z][a-z]?/g)?.includes(r.target)){add(5,`${r.target} detected`);lab=true}
   if(r.outcome==='ion'&&ionMarkers[r.target]?.test(x.formula)){add(5,`${ions[r.target]} reported`);lab=true}
   if(+r.target!==x.id)continue
   if(r.outcome==='match'){add(25,methods[r.method]+' lab identification');exact=true;lab=true}
   if(r.outcome==='possible'){add(9,methods[r.method]+' tentative match');lab=true}
   if(r.outcome==='excluded')add(-8,'Target below reporting limit')
  }
  return {x,pos,neg,unknown,score,screen,lab,exact,context,compared,total:compared+unavailable}
 })
 return results.sort((a,b)=>b.score-a.score||a.neg.length-b.neg.length)
}
// Match both sort keys. Storage order is only a display convention.
const tiedRank=(a,b)=>a.score===b.score&&a.neg.length===b.neg.length
function shortlist(all,limit=5){
 let end=Math.min(limit,all.length)
 while(end>0&&end<all.length&&tiedRank(all[end-1],all[end]))end++
 return all.slice(0,end)
}
function leaders(all){
 if(!all.length)return []
 return all.filter(a=>a.score>=all[0].score-3&&a.score>=0)
}
function summaryOf(s,all){
 const labIds=[...new Set(s.lab.filter(r=>r.outcome==='match').map(r=>r.target==='outside'?r.custom:get(r.target).name))]
 if(labIds.length===1&&s.lab.some(r=>r.outcome==='match'&&r.target==='outside'))return ['Outside the reference library',labIds[0]+' was reported by the laboratory. No library profile is available to check this finding. Review the report and any other constituents directly.']
 const best=all[0],matches=all.filter(a=>a.exact)
 if(labIds.length>1)return ['Multiple reported constituents',labIds.join(', ')+'. Review whether separate phases or inconsistent assignments explain these results. Purity and the full composition remain open.']
 if(matches.length){
  const m=matches[0],conflict=m.neg.length||all.some(a=>a!==m&&a.score>=m.score)
  if(conflict)return ['Conflicting evidence',`The laboratory reported ${m.x.name}. Reconcile ${m.neg.join(', ').toLowerCase()||'the competing results'} before assigning an identity.`]
  return ['Lab-reported constituent',`${m.x.name} was identified in the submitted sample according to the recorded report. ${mixed(s)?'Other phases remain unresolved. ':''}The identification does not establish purity or representativeness of the entire lot.`]
 }
 if(!best||best.score<=0||!best.pos.length)return ['Unresolved','There is insufficient matching evidence. Review the sample origin or consider substances beyond this library.']
 const tied=all.filter(a=>tiedRank(a,best))
 if(tied.length>1)return ['Unresolved',`${tied.length} profiles share the highest rank. No single identity is supported.`]
 if(best.neg.length)return ['Evidence needs review',`${best.x.name} ranks first but has conflicting observations. Review the sample and analytical basis.`]
 if(!best.lab&&!best.screen&&!best.context)return ['Preliminary shortlist','Appearance alone cannot identify the material. Check site records and independent findings.']
 return [best.lab?'Lab-supported hypothesis':'Working hypothesis',`${best.x.name} is the leading library match. ${mixed(s)?'It may represent one component only. ':''}Compound-specific identification is still outstanding.`]
}


const aqueousNote='Use comparable results only where the laboratory has established compatibility. Do not add water or acid to an unknown as a routine check.'
const tests={
 inventory:['Stock and batch records','Compare the container, lot code and delivery register with the site inventory.'],
 colour:['Colour','A documented colour can distinguish several of these profiles.'],
 water:['Water solubility','Compare documented water behaviour at similar temperatures and concentrations.'],
 ph:['Aqueous pH','Record the concentration or sample basis with the pH. A neat solvent or dry powder has no directly comparable aqueous pH.'],
 solidDensity:['Solid density','Check an existing particle or true density result. Bulk and tapped densities are not comparable.'],
 ionScreen:['Ion screening record','Review an existing positive chloride, sulphate or nitrate screen on a compatible sample. Other ions or mixtures can interfere.'],
 density:['Liquid density','Compare existing density data at a known temperature and concentration.'],
 specialist:['Specialist review','Use records and specialist findings while the suspected hazard is assessed. Defer routine physical testing.'],
 lab:['Targeted analysis','The remaining simple checks have limited power to separate the leading candidates.'],
 basis:['pH measurement basis','Check which dilution or aqueous phase the pH describes before interpreting it.'],
 review:['Review the laboratory report','Check the lab identification, sample reference, scope and conflicts before signing off.'],
 matrix:['Phase information','Compare the solid and liquid fractions separately. Record which phase each result describes.']
}
function compareChecks(s,top){
 const keys=[]
 const push=(id,read,weight,different,describe)=>keys.push({id,read,weight,different,describe})
 const separate=(a,b)=>!a.some(k=>b.includes(k))
 if(!s.colour)push('colour',x=>x.color.length?x.color:null,1.1,separate,a=>a.map(k=>colours[k]).join(' or '))
 if(!s.water)push('water',x=>x.water==='reacts'||x.reviewWater?null:x.water,.94,(a,b)=>a!==b,k=>waterLabels[k])
 if(!s.ph&&!['low','na'].includes(s.water))push('ph',x=>x.ph?phBands(x):null,1,separate,a=>a.map(k=>phLabels[k]).join(' or '))
 if(!s.density&&s.state==='liquid')push('density',x=>x.density,.9,(a,b)=>Math.abs(a-b)>.15,n=>'≈ '+n+' g/mL')
 if(s.state==='solid'&&!s.solidDensity)push('solidDensity',x=>x.rho,.52,(a,b)=>a.at(-1)*1.18<b[0]||b.at(-1)*1.18<a[0],densityLabel)
 if(s.state==='solid'&&!s.ionScreen&&!['low','na'].includes(s.water)&&!s.lab.some(r=>r.outcome==='ion'))
  push('ionScreen',x=>x.screenIon,.78,(a,b)=>a!==b,k=>screenIons[k])
 const candidates=[]
 for(const {id,read,weight,different,describe} of keys){
  const known=top.map(a=>({x:a.x,value:read(a.x),weight:1/(1+top[0].score-a.score)})).filter(v=>v.value)
  let pairs=0,impact=0,example,peak=0
  for(let i=0;i<known.length;i++)for(let j=i+1;j<known.length;j++){
   const a=known[i],b=known[j]
   if(!different(a.value,b.value))continue
   const strength=a.weight*b.weight
   pairs++;impact+=strength
   if(strength>peak){example=[a,b];peak=strength}
  }
  if(!pairs)continue
  const [a,b]=example
  candidates.push({id,pairs,known:known.length,total:top.length,
   utility:impact*weight*known.length/top.length,
   detail:a.x.name+' ('+describe(a.value)+') and '+b.x.name+' ('+describe(b.value)+') differ on this check.'})
 }
 return candidates.sort((a,b)=>b.utility-a.utility)
}
function nextCheck(s,all){
 const say=k=>({id:k,name:tests[k][0],why:tests[k][1]})
 if(s.observed.radiation==='yes')return {id:'specialist',name:'Radiation protection review',why:'Keep clear and notify the radiation protection officer and relevant authority. Use the NNR emergency channel for applicable South African incidents.'}
 if(specialist(s))return say('specialist')
 if(s.lab.some(r=>r.outcome==='match'))return say('review')
 if(s.state==='unknown')return {id:'state',name:'Physical state',why:'Check the sample description and process records to determine the material form.'}
 if(!s.state||(!s.inventory.length&&!s.sector&&s.step<2&&!s.water&&!s.ph&&!s.density&&!s.solidDensity&&!s.ionScreen&&!s.lab.length))return say('inventory')
 if(mixed(s)&&!s.screenNote&&!s.lab.length&&!s.water&&!s.ph)return say('matrix')
 if(usablePH(s)&&s.basis==='unknown')return say('basis')
 const top=leaders(all)
 if(top.length<2)return say('lab')
 const choices=compareChecks(s,top)
 if(!choices.length)return say('lab')
 const [best,second]=choices
 return {...say(best.id),...best,alternative:second?tests[second.id][0]:''}
}
function labPlan(s,all){
 const top=leaders(all),head=all[0]
 const done=k=>s.lab.some(r=>r.method===k)
 const items=[]
 const add=(id,title,text)=>items.push({id,title,text,done:done(id)})
 if(s.observed.radiation==='yes')return [{title:'Radiological characterisation',text:'Have the radiation protection officer review the instrument record, source markings and regulatory route before routine chemistry.'}]
 if(s.state==='unknown')return [{title:'Establish the sample matrix',text:'Review photos, process records and the laboratory description to distinguish solids, liquids, mixtures and gases before selecting a technique.'}]
 if(s.state==='gas')return [{id:'gas',title:'Specialist gas analysis',text:'Ask a qualified gas laboratory to identify the contents using a pressure-compatible method. Provide cylinder records and existing monitor readings.',done:done('gas')}]
 if(specialist(s))add('specialist','Reactivity and containment review','Ask the appropriate specialist to review the recorded hazard and determine suitable analytical conditions before routine analysis.')
 if(mixed(s))add('phase','Phase-specific characterisation','Request a phase description and separate findings for the relevant fractions. A single result may represent one component only.')
 let targets=shortlist(top,3).map(a=>a.x.name)
 const candidates=targets.length>0&&top.length<9&&head.score>=4?` Compare against ${targets.join(', ')}.`:''
 const org=top.some(a=>[15,44,57,58,78,87,179,270,363,367,554,624,663,1400,1561,76,81,84,88,279,321].includes(a.x.id))
 if(s.state==='solid'||s.state==='sludge'){
  if(head&&[471,893].includes(head.x.id))add('raman','Raman spectroscopy','Ask the lab to assess the carbon structure against graphite and disordered carbon references.')
  add('xrd','Powder X-ray diffraction (XRD)','Identify crystalline phases in the original solid.'+candidates+' Report any unassigned peaks and limitations for amorphous material.')
  if(screenIons[s.ionScreen]&&!recordedIon(s,s.ionScreen))add('ic','Ion chromatography','Ask the laboratory to verify the '+screenIons[s.ionScreen].toLowerCase()+' screen in a suitable fraction. A positive ion alone does not identify the salt.')
  if(top.some(a=>carbonate(a.x))||s.shape.includes('powder')&&top.length>8)add('ftir','Infrared spectroscopy (FTIR)','Compare the molecular fingerprint with authentic references, especially where carbonate and bicarbonate remain plausible. Overlapping bands can mask a mixture.')
  else add('icp','Elemental profile (ICP-OES)','Check major elements against the leading formulae. An element alone cannot distinguish compounds or oxidation states.')
 }
 if(s.state==='liquid'||s.state==='sludge'){
  if(org||s.shape.includes('oily')||s.water==='low'||s.state==='sludge'){
   add('ftir','Infrared spectroscopy (FTIR)','Compare a suitable organic fraction against reference spectra.'+candidates)
   add('gc','GC-MS','Identify suitable volatile and semi-volatile constituents with reference standards. Consider LC-MS for non-volatile or thermally sensitive constituents.')
  }
  if(!org||top.some(a=>a.x.ph)||s.basis==='aqueous'||s.state==='sludge'||s.water==='soluble'&&s.ph!==''){
   add('ic','Ion chromatography','For a compatible aqueous fraction, check major dissolved ions. Ion pairs in the original product cannot be established from this alone.')
   add('icp','ICP-OES or ICP-MS','Quantify relevant dissolved elements and compare with the proposed composition and sample basis.')
  }
 }
 return items
}
function conclusionData(s){
 const all=rank(s)
 return {conclusion:summaryOf(s,all),suggestedCheck:nextCheck(s,all),analysis:labPlan(s,all),observations:positives(s).map(k=>signals[k][0]),shortlist:shortlist(all).filter(a=>a.pos.length||a.neg.length).map(({x,pos,neg,unknown,compared,total})=>({compared,total,name:x.name,cas:x.cas,formula:x.formula,support:pos,conflicts:neg,unavailable:unknown,reference:dbSource(x)}))}
}

