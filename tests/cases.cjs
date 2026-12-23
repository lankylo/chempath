
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
const code=fs.readFileSync('docs/index.html','utf8').split('<script>')[1].split('</script>')[0]
new vm.Script(code)
const check=()=>{
 let checks=0
 function test(v,t){assert.ok(v,t);checks++}
 test(DB.length===208&&new Set(DB.map(x=>x.id)).size===208,'profile count and unique keys')
 for(const x of DB){
  const cas=x.cas.replaceAll('-','')
  test(cas.at(-1)===[...cas.slice(0,-1)].reverse().reduce((a,k,i)=>a+(i+1)*Number(k),0).toString().at(-1),'CAS checksum '+x.cas)
  test(x.name&&types[x.state]&&x.color.every(c=>colours[c])&&x.shape.every(t=>appearances[t])&&x.industry.every(i=>sectors[i])&&x.sig.every(k=>signals[k])&&(!x.ph||phLabels[x.ph])&&(!x.water||waterLabels[x.water]),'valid categories for '+x.name)
  const b={...fresh(),state:x.state,inventory:[x.id],lab:[{outcome:'match',target:String(x.id),ref:'test',method:'other'}]}
  const ranked=rank(b)
  test(ranked[0].x===x&&summaryOf(b,ranked)[0]==='Lab-reported constituent','lab match '+x.name)
 }
 const top=a=>rank(a)[0].x.id
 const verdict=a=>summaryOf(a,rank(a))[0]
 const next=a=>nextCheck(a,rank(a)).id
 let b=example()
 test(['water','ph'].includes(next(b))&&verdict(b)==='Unresolved','broad tie')
 b.water='soluble'
 test(next(b)==='ph','choose pH after solubility')
 b.ph='8.3'
 test(next(b)==='basis'&&verdict(b)==='Unresolved','unspecified dilution')
 b.basis='one'
 test(top(b)===1044&&verdict(b)==='Working hypothesis','bicarbonate reference')
 test(rank(b).find(a=>a.x.id===1135).neg.includes('Typical pH differs'),'carbonate pH conflict')
 test(next(b)==='lab'&&labPlan(b,rank(b))[0].id==='xrd','solid phase confirmation')
 const m={method:'xrd',target:'1044',ref:'test',outcome:'match'}
 test(verdict({...b,lab:[m]})==='Lab-reported constituent','specific laboratory report')
 test(verdict({...b,lab:[{...m,outcome:'possible'}]})==='Lab-supported hypothesis','tentative result')
 test(verdict({...b,lab:[m,{...m,target:'1135'}]})==='Multiple reported constituents','multiple reports')
 test(verdict({...b,lab:[{...m,target:'1135'}]})==='Conflicting evidence','contradictory result')
 test(verdict({...b,lab:[m,{...m,outcome:'excluded'}]})==='Conflicting evidence','non-detect vs reported')
 test(verdict({...b,lab:[{...m,target:'Na',method:'icp',outcome:'element'}]})==='Lab-supported hypothesis','element does not identify compound')
 test(verdict({...b,lab:[{...m,target:'outside',custom:'Product X'}]})==='Outside the reference library','external ID')
 test(verdict({...b,lab:[{...m,outcome:'uncertain',target:''}]})==='Working hypothesis','inconclusive is neutral')
 test(top({...b,ph:'11.4'})===1135,'soda ash')
 test(top({...b,water:'low',ph:''})===1193,'limestone')
 test(top({...b,water:'partial',ph:'12.3',basis:'other'})===408,'lime')
 let metal={...fresh(),state:'solid',sector:'metal',shape:['crystal','powder'],colour:'white',observed:{heat:'yes',reactivity:'yes'}}
 test(top(metal)===1717&&next(metal)==='specialist','reactivity review without closing case')
 test(labPlan({...metal,observed:{radiation:'yes'}},rank(metal)).length===1,'radiation route')
 test(next({...b,state:'gas'})==='specialist','gas branch')
 test(next({...fresh(),state:'unknown'})==='state','state unknown')
 test(next({...fresh(),state:'sludge',sector:'mine'})==='matrix','phase request')
 const liquid={...fresh(),state:'liquid',water:'low',sector:'fuel',colour:'clear'}
 test(next(liquid)==='density'&&labPlan(liquid,rank(liquid)).some(v=>v.id==='gc'),'hydrocarbons')
 const v={...b,lab:[m],verdict:'<b>test</b>'}
 assert.deepStrictEqual(readCase({tool:'ChemPath',version:3,case:v}), v,'reopen a saved case')
 test(readCase({tool:'ChemPath',observations:{heat:'yes'},state:'solid',name:'old',results:{xrd:{status:'found',note:'ref 22'}}}).notes.includes('ref 22'),'prior version')
 assert.throws(()=>readCase({tool:'ChemPath',version:3,case:{...b,inventory:[9999999]}}))
 assert.throws(()=>readCase({tool:'ChemPath',version:3,case:{...b,lab:[{...m,method:'icp'}]}}))
 s=v
 test(concluding(true).includes('&lt;b&gt;test&lt;/b&gt;')&&!concluding(true).includes('<b>test</b>'),'escaped text')
 test(norm('Na₂CO₃')===norm('Na2CO3'),'formula search')
 for(let state of Object.keys(types)){
  s={...fresh(),state}
  for(let view of [observations,context,screening,labScreen,concluding]){
   let html=view()
   test(html.includes('h2')&&!html.includes('undefined'),'stage '+state+' '+view.name)
  }
 }
 // Ties use both score and conflict count, including at the shortlist boundary.
 const tied=[9,8,7,6,5,5,5,5,4].map((score,i)=>({score,neg:i===7?['conflict']:[]}))
 test(shortlist(tied).length===7,'keep exact ties only')
 test(shortlist(tied.slice(0,5)).length===5&&shortlist([]).length===0,'short and empty')
 const solid={...fresh(),state:'solid',shape:['crystal'],colour:'clear'}
 for(let id of [1450,855]){
  for(let colour of ['white','clear']){
   const hit=rank({...solid,colour}).find(a=>a.x.id===id)
   test(hit.pos.some(v=>v.includes('appearance'))&&!hit.neg.length,'documented colour '+id+' '+colour)
  }
 }
 test(rank(solid).find(a=>a.x.id===1416).neg.length===1,'retain distinct colours')
 const prep={...solid,colour:'white',basis:'other',ph:'9',concentration:'100',step:2}
 const urea=patch=>rank({...prep,...patch}).find(a=>a.x.id===595)
 test(urea({}).pos.some(t=>t.includes('100 g/L')),'urea reference value')
 test(!urea({ph:'8.5'}).neg.length,'single point is not an exclusion')
 test(!urea({concentration:''}).neg.length,'broad pH band')
 test(!urea({basis:'unknown'}).screen,'no basis means no pH score')
 test(!urea({concentration:'10'}).pos.some(t=>t.includes('100 g/L')),'do not extrapolate')
 for(let ph of ['7.5','9.5'])test(urea({ph,concentration:'480'}).screen===1,'range endpoints')
 test(urea({ph:'6.5',concentration:'480'}).neg.length===1,'outside range')
 for(const x of DB.filter(x=>x.phRefs)){
  for(const r of x.phRefs)test(r.gL>0&&r.url.startsWith('https://')&&(r.point!=null||r.min<=r.max),'pH metadata')
 }
 const legacy={...prep};delete legacy.concentration
 const loadCase=sample=>readCase({tool:'ChemPath',version:3,case:sample})
 test(loadCase(legacy).concentration==='','legacy case without mass basis')
 assert.throws(()=>loadCase({...prep,concentration:'-4'}))
 assert.throws(()=>loadCase({...prep,basis:'unknown'}))
 s=loadCase(prep)
 test(evidence().includes('100 g/L')&&screening().includes('field-concentration'),'record and render preparation')
 chooseState('gas');test(!s.concentration,'clear incompatible preparation')
 s={...solid,colour:'white'}
 const rows=shortlist(rank(s))
 test(rows.length>5&&conclusionData(s).shortlist.length===rows.length,'case export includes ties')
 test((concluding(true).match(/class="line"/g)||[]).length===rows.length,'printed ties')
 // The fixed test set and the holdout are independent of these invariants.
 test(evidenceScore(5,7,0)===5&&evidenceScore(0,0,4)===0,'no unearned support')
 test(evidenceScore(-3,2,5)===-3&&evidenceScore(4,3,4)>4&&evidenceScore(4,3,400)<=5.5,'bounded incomplete evidence')
 for(const x of DB){
  if(x.rho)test(x.state==='solid'&&[1,2].includes(x.rho.length)&&x.rho.every(n=>n>0&&n<25)&&x.rho[0]<=x.rho.at(-1),'particle density '+x.id)
  if(x.screenIon)test(x.state==='solid'&&screenIons[x.screenIon]&&ionMarkers[x.screenIon].test(x.formula),'ion tag '+x.id)
  if(x.state==='solid')test(!!waterLabels[x.water],'water category '+x.id)
 }
 const salt={...solid,colour:'white',step:2,water:'soluble',basis:'one',ph:'7'}
 const observed={...salt,solidDensity:'2.65',ionScreen:'sulphate'}
 const row=(s,id)=>rank(s).find(a=>a.x.id===id)
 test(row(observed,952).screen>row(salt,952).screen,'additional results provide support')
 test(row(observed,952).pos.some(p=>p.includes('sulphate')||p.includes('Sulphate')),'ion support')
 test(!row(observed,185).pos.some(p=>p.includes('screen supports')),'do not infer other ions')
 const reported={...observed,lab:[{outcome:'ion',target:'sulphate',method:'ic',ref:'test'}]}
 test(row(reported,952).score===row({...reported,ionScreen:''},952).score,'no double counting')
 test(labPlan(observed,rank(observed)).some(m=>m.id==='ic'),'check a positive screen')
 test(!labPlan({...salt,ionScreen:'uncertain'},rank(salt)).some(m=>m.id==='ic'),'inconclusive ion')
 test(next({...observed,observed:{reactivity:'yes'}})==='specialist','override additional screens')
 test(row({...salt,observed:{reactivity:'yes'}},1717).pos.some(p=>p.includes('soluble')),'solubility evidence with hazard')
 const choice=nextCheck(salt,rank(salt))
 test(choice.pairs>0&&choice.known<=choice.total&&choice.alternative,'coverage and next alternative')
 test(!compareChecks(observed,leaders(rank(observed))).length,'do not repeat entered checks')
 test(next({...salt,solidDensity:'2.6'})!=='solidDensity','avoid repeat')
 test(row({...salt,solidDensity:'8.3'},952).neg.includes('Solid density differs'),'density conflict')
 test(rhoDistance(4,[3.9,4.3])===0,'range match')
 const oldCase={...observed};delete oldCase.solidDensity;delete oldCase.ionScreen
 test(!loadCase(oldCase).solidDensity&&!loadCase(oldCase).ionScreen,'v3 compatibility')
 for(const bad of [{solidDensity:'0'},{solidDensity:'NaN'},{ionScreen:'invalid'},{state:'liquid',shape:[]}])
  assert.throws(()=>loadCase({...observed,...bad}))
 s=loadCase(observed)
 test(evidence().includes('2.65 g/cm³')&&evidence().includes('Sulphate')&&screening().includes('field-ionScreen'),'screen inputs and export')
 test(conclusionData(s).shortlist[0].total>0,'include coverage in case')
 chooseState('liquid')
 test(!s.ionScreen&&!s.solidDensity&&!screening().includes('field-ionScreen'),'clear solid fields')
 console.log(`${checks} checks passed, plus rejection of two invalid case files.`)
}
vm.runInNewContext(code.replace(/\nstart\(\)\s*$/,'')+'\n('+check.toString()+')()',{assert,console})

