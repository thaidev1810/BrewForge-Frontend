import {useRef,useState} from 'react'
import {useAppSelector} from '@/app/hooks'
import {Button} from '@/components/ui/button'
import {backendApi} from '@/services/backend/operations'
import {apiClient} from '@/services/apiClient'
import {normalizeApiError} from '@/services/apiError'
interface Request {id:number;kind:string;requirementId:number|null;note:string|null;createdAt:string}
const requestsApi=backendApi.injectEndpoints({endpoints:b=>({
 learningRequests:b.query<Request[],number>({async queryFn(id){try{return{data:(await apiClient.get<Request[]>(`/enrollments/${id}/requests`)).data}}catch(e){return{error:{message:normalizeApiError(e).message}}}},providesTags:['Workspace']}),
 sendLearningRequest:b.mutation<null,{id:number;kind:string;requirementId?:number}>({async queryFn({id,...body}){try{await apiClient.post(`/enrollments/${id}/requests`,body);return{data:null}}catch(e){return{error:{message:normalizeApiError(e).message}}}},invalidatesTags:['Workspace']}),
})})
export function LearningRequestButton({id,kind,requirementId,blocked}:{id:number;kind:'MAKEUP'|'PRACTICAL';requirementId?:number;blocked?:string|null}){
 const role=useAppSelector(s=>s.auth.user?.role),allowed=role==='TRAINEE'
 const q=requestsApi.useLearningRequestsQuery(id,{skip:!allowed}),[send,state]=requestsApi.useSendLearningRequestMutation(),[error,setError]=useState(''),ref=useRef<HTMLParagraphElement>(null)
 if(!allowed)return null
 const sent=q.currentData?.find(r=>r.kind===kind&&r.requirementId===(requirementId??null))
 const label=kind==='MAKEUP'?'Đề nghị xếp buổi học bù':'Đề nghị đăng ký thi thực hành'
 return <div className="my-3 grid gap-2"><Button type="button" variant="outline" disabled={!!blocked||!!sent||q.isFetching||!!q.error||state.isLoading} onClick={async()=>{setError('');try{await send({id,kind,requirementId}).unwrap()}catch(e){setError((e as {message:string}).message);setTimeout(()=>ref.current?.focus(),0)}}}>{sent?'Đã gửi đề nghị':label}</Button>{sent&&<p role="status" className="text-sm">Đã gửi lúc {new Date(sent.createdAt).toLocaleString('vi-VN')}. {kind==='MAKEUP'?'Quản lý chi nhánh sẽ xếp buổi đúng nội dung và thông báo cho bạn.':'Giảng viên sẽ xác nhận giờ, địa điểm; đề nghị này chưa phải lịch thi.'}</p>}{blocked&&<p className="text-sm">{blocked}</p>}{q.error&&<p role="alert">Chưa đọc được đề nghị đã gửi. <button className="underline" onClick={()=>void q.refetch()}>Thử lại</button></p>}{error&&<p ref={ref} tabIndex={-1} role="alert">{error}</p>}</div>
}
