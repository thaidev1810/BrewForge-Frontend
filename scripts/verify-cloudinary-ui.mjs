import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const server=await createServer({configFile:'vite.isolated.config.ts',server:{middlewareMode:true},appType:'custom'})
try {
  const {cloudinaryTestConfig:config}=await server.ssrLoadModule('/src/services/cloudinaryTestUpload.ts')
  const {LessonVideoUpload}=await server.ssrLoadModule('/src/components/common/LessonVideoUpload.tsx')
  const render=()=>renderToStaticMarkup(createElement(LessonVideoUpload,{currentUrl:'',onChange:()=>{},onBusy:()=>{}}))
  config.enabled=false;assert.equal(render(),'')
  config.enabled=true;config.preset='';const missing=render();assert.match(missing,/Chưa cấu hình/);assert(!missing.includes('type="file"'))
  config.cloudName='TEST_ONLY';config.preset='TEST_ONLY';const ready=render();assert(ready.includes('type="file"'));assert(ready.includes('Tải video lên'));assert(ready.includes('20 MB'))
  console.log('PASS 3 isolated Cloudinary UI config checks; no upload or backend requests')
} finally {await server.close()}
