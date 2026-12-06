import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const report='docs/cloudinary-test-upload-20261118.md'
const text=fs.readFileSync(report,'utf8')
for(const match of text.matchAll(/\]\(([^)]+)\)/g)) if(!match[1].startsWith('http')) assert(fs.existsSync(path.resolve(path.dirname(report),match[1])), 'Report link does not exist')
function walk(root){return fs.readdirSync(root,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(root,e.name)):[path.join(root,e.name)])}
const files=walk('ui-test-results/CLD_20261118'), images=files.filter(f=>f.endsWith('.png'))
assert(images.length>=8)
for(const f of images) assert(fs.readFileSync(f).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
if(fs.existsSync('.env.e2e.local'))process.loadEnvFile('.env.e2e.local')
const passwords=Object.entries(process.env).filter(([k,v])=>/^E2E_.*_PASSWORD$/.test(k)&&v.length>=8).map(([,v])=>v)
for(const f of [report,'e2e-private/cloudinary-20261118.json',...files.filter(f=>f.endsWith('.json'))]) {
  const value=fs.readFileSync(f,'utf8');assert(!passwords.some(p=>value.includes(p)),'Credential text found');assert(!/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/.test(value),'JWT found')
}
fs.writeFileSync('e2e-private/cloudinary-evidence-index.json',JSON.stringify(images.map(f=>({path:f.replaceAll('\\','/'),sha256:crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')})),null,2))
console.log(`PASS Cloudinary evidence: ${images.length} PNG, links, hashes and credential/JWT text checks; no OCR claim`)
