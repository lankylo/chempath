import fs from 'node:fs'
const read=f=>fs.readFileSync('src/'+f,'utf8')
const db=JSON.parse(read('reference.json'))
const js=['model.js','ui.js'].map(read).join('\n')
const output=read('layout.html').replace('/*styles*/',()=>read('style.css')).replace('/*app*/',()=>'const DB='+JSON.stringify(db).replace(/</g,"\\u003c")+';\n'+js).replace('__IMAGE__',()=>fs.readFileSync('src/samples.webp').toString('base64'))
fs.mkdirSync('docs',{recursive:true})
fs.writeFileSync('docs/index.html',output)
