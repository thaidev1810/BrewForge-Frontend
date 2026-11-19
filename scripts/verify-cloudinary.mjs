import fs from 'node:fs'
import assert from 'node:assert/strict'
import ts from 'typescript'
const source = fs.readFileSync('src/services/cloudinaryTestUpload.ts','utf8').replaceAll('import.meta.env.','globalThis.__cloudinaryTestEnv.')
const code = ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
let instances=[], response={resource_type:'video',secure_url:'https://res.cloudinary.com/testcloud/video/upload/v1/synthetic.webm'}
class TestXHR {
  upload={}; status=200; withCredentials=true; responseText=''; aborted=false
  constructor(){instances.push(this)}
  open(method,url){this.method=method;this.url=url}
  send(body){this.body=body;queueMicrotask(()=>{if(!this.aborted){this.responseText=JSON.stringify(response);this.onload()}})}
  abort(){this.aborted=true;this.onabort()}
}
globalThis.XMLHttpRequest=TestXHR
async function moduleFor(overrides={}) {
  globalThis.__cloudinaryTestEnv={VITE_ENABLE_CLOUDINARY_TEST_UPLOAD:'true',VITE_CLOUDINARY_CLOUD_NAME:'testcloud',VITE_CLOUDINARY_UPLOAD_PRESET:'TEST_ONLY',...overrides}
  instances=[]
  return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')+'#'+crypto.randomUUID())
}
const file=new File(['synthetic bytes'],'synthetic.webm',{type:'video/webm'})
let checks=0
async function refused(overrides,input=file){const m=await moduleFor(overrides);await assert.rejects(m.uploadTestLessonVideo(input,new AbortController().signal,()=>{}));assert.equal(instances.length,0);checks++}
await refused({VITE_ENABLE_CLOUDINARY_TEST_UPLOAD:'false'})
await refused({VITE_CLOUDINARY_CLOUD_NAME:''})
await refused({VITE_CLOUDINARY_UPLOAD_PRESET:''})
await refused({VITE_CLOUDINARY_CLOUD_NAME:'bad/path'})
await refused({},new File([],'empty.webm'))
await refused({},new File(['x'],'wrong.txt'))
await refused({},new File([new Uint8Array(20*1024*1028)],'large.webm'))
const m=await moduleFor();const url=await m.uploadTestLessonVideo(file,new AbortController().signal,()=>{})
assert.equal(url,response.secure_url);assert.equal(instances[0].url,'https://api.cloudinary.com/v1_1/testcloud/video/upload');assert.equal(instances[0].withCredentials,false);assert.deepEqual([...instances[0].body.keys()],['file','upload_preset']);checks++
for(const invalid of [
  {resource_type:'image',secure_url:url},
  {resource_type:'video'},
  {resource_type:'video',secure_url:'http://res.cloudinary.com/testcloud/video/upload/a.webm'},
  {resource_type:'video',secure_url:'https://res.cloudinary.com.evil.invalid/testcloud/video/upload/a.webm'},
  {resource_type:'video',secure_url:'https://res.cloudinary.com/another/video/upload/a.webm'},
  {resource_type:'video',secure_url:'https://person:credential@res.cloudinary.com/testcloud/video/upload/a.webm'},
]) {response=invalid;const candidate=await moduleFor();await assert.rejects(candidate.uploadTestLessonVideo(file,new AbortController().signal,()=>{}));checks++}
const cancelled=await moduleFor(), controller=new AbortController();controller.abort();await assert.rejects(cancelled.uploadTestLessonVideo(file,controller.signal,()=>{}));assert.equal(instances[0].body,undefined);checks++
console.log(`PASS ${checks} Cloudinary contract/security checks with TEST_ONLY XHR; no external uploads`)
