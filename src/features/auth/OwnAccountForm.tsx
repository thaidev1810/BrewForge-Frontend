import {useEffect,useRef,useState} from 'react'
import {useAppDispatch} from '@/app/hooks'
import {signOut} from './authSlice'
import {apiClient} from '@/services/apiClient'
import {normalizeApiError} from '@/services/apiError'
import {backendApi,type RecordData} from '@/services/backend/operations'
import {Button} from '@/components/ui/button'

export function OwnAccountForm({profile}:{profile:RecordData}){
 const dispatch=useAppDispatch(),[name,setName]=useState(String(profile.fullName??'')),[email,setEmail]=useState(String(profile.email??'')),[current,setCurrent]=useState(''),[next,setNext]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false),alert=useRef<HTMLParagraphElement>(null),sending=useRef(false)
 useEffect(()=>{if(error)alert.current?.focus()},[error])
 return <section className="panel mt-6"><h2>Cập nhật tài khoản của tôi</h2><p>Chỉ thay đổi hồ sơ của bạn. Đổi mật khẩu sẽ kết thúc mọi phiên hiện tại và yêu cầu đăng nhập lại.</p><form className="grid gap-3 mt-4" onSubmit={async e=>{e.preventDefault();if(sending.current)return;sending.current=true;setBusy(true);setError('');setSaved(false);try{await apiClient.put('/auth/me',{fullName:name,email,currentPassword:current,newPassword:next||null});setCurrent('');if(next){setNext('');await dispatch(signOut())}else{dispatch(backendApi.util.invalidateTags(['Workspace']));setSaved(true)}}catch(e){setError(normalizeApiError(e).message)}finally{sending.current=false;setBusy(false)}}}>
  <label htmlFor="own-full-name">Họ tên</label><input id="own-full-name" value={name} maxLength={120} required onChange={e=>setName(e.target.value)}/>
  <label htmlFor="own-email">Email</label><input id="own-email" type="email" value={email} maxLength={160} required onChange={e=>setEmail(e.target.value)}/>
  <label htmlFor="own-current-password">Mật khẩu hiện tại</label><input id="own-current-password" type="password" autoComplete="current-password" value={current} required onChange={e=>setCurrent(e.target.value)}/>
  <label htmlFor="own-new-password">Mật khẩu mới (để trống nếu giữ nguyên)</label><input id="own-new-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={next} onChange={e=>setNext(e.target.value)}/>
  {error&&<p role="alert" tabIndex={-1} ref={alert}>{error}</p>}{saved&&<p role="status">Đã lưu hồ sơ của bạn.</p>}<Button type="submit" disabled={busy}>{busy?'Đang lưu…':'Lưu tài khoản'}</Button>
 </form></section>
}
