// Run the built app's actual case reader, ranking and shortlist renderer.
// Usage: node tests/benchmark.cjs [--original | --holdout | --extra] [--json] [--html=docs/index.html]
const fs = require('node:fs')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fixed = require('./benchmark.json')
const holdout = require('./holdout.json')
const extra = require('./supplemental.json')
const args = process.argv.slice(2)
const tests = args.includes('--holdout')?holdout:fixed
if(['--holdout','--original','--extra'].filter(f=>args.includes(f)).length>1)throw Error('Select only one cohort')
const path = args.find(v=>v.startsWith('--html='))?.slice(7) || 'docs/index.html'
const code = fs.readFileSync(path,'utf8').split('<script>')[1].split('</script>')[0]
const nodes = {}
const document = {body:{dataset:{}}, getElementById(id){
  return nodes[id] ??= {style:{},querySelectorAll:()=>[]}
}}
const app = vm.runInNewContext(code.replace(/\nstart\(\)\s*$/,'')+`
;({
  get,fresh,colours,appearances,sectors,waterLabels, next:()=>nextCheck(s,rank(s)),
  run(input){
    s=readCase({tool:'ChemPath',version:3,case:input})
    draw()
    return rank(s)
  }
})`,{document})
const expanded = code.includes('function shortlist(')
assert.equal(fixed.length,100)
assert.equal(holdout.length,20)
assert.equal(new Set([...fixed,...holdout].map(t=>app.get(t.target).cas)).size,120)
assert.equal(Object.keys(extra).length,15)
assert(Object.keys(extra).every(k=>fixed.some(t=>t.target===+k)))
if(args.includes('--extra'))assert('solidDensity' in app.fresh(),'This version does not support supplementary screens')

function score(input, target) {
  // Only the evidence is passed to the app. The answer key stays outside.
  assert(!input.inventory.length && !input.lab.length && !input.title && !input.acid)
  const ranked = app.run(input)
  const index = ranked.findIndex(a=>a.x.id===target)
  assert(index>=0)
  const hit = ranked[index]
  const ties = ranked.map((v,i)=>v.score===hit.score && v.neg.length===hit.neg.length ? i+1 : 0).filter(Boolean)
  const ids = [...nodes.ranked.innerHTML.matchAll(/class="match" data-id="(\d+)"/g)].map(m=>+m[1])
  const fifth = ranked[4]
  const expected = expanded ? ranked.filter((v,i)=>i<5 || (v.score===fifth.score && v.neg.length===fifth.neg.length)) : ranked.slice(0,5)
  assert.deepEqual(ids, Array.from(expected, v=>v.x.id))
  return {
    next:app.next().name,rank:index+1,lo:ties[0],hi:ties.at(-1),size:ids.length,shown:ids.includes(target),
    top:ranked.slice(0,5).map(v=>v.x.name),score:hit.score,
    support:hit.pos,conflicts:hit.neg,missing:hit.unknown
  }
}
function evaluate({target,obs,sector,screen,detail,refs,group}) {
  const visual = {...app.fresh(),...obs}
  const before = {...visual,sector,step:1}
  const water = {...before,step:2,water:screen.water}
  const supplement = args.includes('--extra')?extra[target]:undefined
  const after = {...water,...screen,...supplement}
  const legacy = {...after}
  delete legacy.concentration
  const {name,cas} = app.get(target)
  return {
    target,name,cas,group,refs,detail,
    obs:[app.colours[obs.colour],...obs.shape.map(k=>app.appearances[k]),obs.state,
      obs.observed?.reactivity==='yes'?'Reported reactivity':''].filter(Boolean).join(' · '),
    sector:app.sectors[sector]||'Unspecified',
    tests:[app.waterLabels[screen.water],screen.ph?'pH '+screen.ph+' ('+detail+')':
       screen.density?screen.density+' g/mL':''].filter(Boolean).join(' · '),
    supplement,states:[visual,before,after],
    visual:score(visual,target),before:score(before,target),water:score(water,target),
    after:score(after,target),legacy:score(legacy,target),
    noSector:score({...after,sector:''},target)
  }
}
const results = tests.slice(0,args.includes('--original')?20:100).map(evaluate)
if(args.includes('--json'))console.log(JSON.stringify(results))
else {
  for(const group of tests===holdout?['Holdout']:['All','Original 20','Additional 60','Challenge 20']){
    const rows=results.filter(r=>group==='All'||group===r.group||
      group==='Challenge 20'&&!['Original 20','Additional 60'].includes(r.group))
    if(!rows.length)continue
    console.log(group,rows.length)
    console.table(Object.fromEntries(['visual','before','water','after','legacy','noSector'].map(k=>{
      const count=f=>rows.filter(r=>f(r[k])).length
      return [k,{first5:count(a=>a.rank<=5),anyOrder:count(a=>a.hi<=5),
        displayed:count(a=>a.shown),uniqueFirst:count(a=>a.hi===1)}]
    })))
  }
}
