import {useState} from 'react'
import {useAppSelector} from '@/app/hooks'
import {Button} from '@/components/ui/button'
import {ActionDialog} from '@/components/common/ActionDialog'
import {ErrorState} from '@/components/common/AsyncState'
import {canCall,useReadQuery,type RecordData} from '@/services/backend/operations'
import type {FeedbackChoiceDto} from '@/services/backend/contracts'
export function FeedbackComposer(){
 const role=useAppSelector(s=>s.auth.user?.role),allowed=canCall('RecipeFeedback.Submit',role),q=useReadQuery({operation:'RecipeFeedback.Choices'},{skip:!allowed}),[selected,setSelected]=useState(''),[source,setSource]=useState('STAFF'),[open,setOpen]=useState(false)
 if(!allowed)return null
 const choices=(q.currentData??[]) as FeedbackChoiceDto[],choice=choices.find(c=>String(c.recipeId)+':'+c.recipeVersionId===selected)
 const eligible=source==='STAFF'?choice?.staffCertified:choice?.onSale
 return <section className="panel mb-6"><h2>Gửi phản hồi về SOP</h2><p>Nhân viên chỉ chọn phiên bản đã được chứng nhận; góp ý khách hàng gắn SOP đang bán tại chính chi nhánh.</p><label htmlFor="feedback-source-choice">Nguồn phản hồi</label><select id="feedback-source-choice" value={source} onChange={e=>{setSource(e.target.value);setSelected('')}}><option value="STAFF">Nhận xét nhân viên</option><option value="CUSTOMER">Góp ý khách hàng</option></select><label htmlFor="feedback-recipe-choice">Công thức và SOP được phép</label><select id="feedback-recipe-choice" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Chọn công thức/SOP</option>{choices.filter(c=>source==='STAFF'?c.staffCertified:c.onSale).map(c=><option key={c.recipeId+':'+c.recipeVersionId} value={c.recipeId+':'+c.recipeVersionId}>{c.recipeName} · SOP{c.versionNo}</option>)}</select>{q.error&&<ErrorState error={q.error} retry={()=>void q.refetch()}/>}<Button className="mt-3" disabled={!eligible||q.isFetching} onClick={()=>setOpen(true)}>Gửi phản hồi</Button>{!eligible&&<p>Chọn SOP đủ điều kiện. Nếu chưa được chứng nhận hoặc món chưa bán tại chi nhánh, liên hệ giảng viên/quản lý.</p>}{open&&choice&&<ActionDialog action={{operation:'RecipeFeedback.Submit',label:'Gửi phản hồi',params:()=>({id:choice.recipeId})}} initial={{source,recipeVersionId:source==='STAFF'?choice.recipeVersionId:null}} context={{recipeId:choice.recipeId,readOnly:['source','recipeVersionId','recipeStepId'],choices:{recipeVersionId:[{value:choice.recipeVersionId,label:choice.recipeName+' · SOP'+choice.versionNo}]}}} record={{} as RecordData} onClose={()=>setOpen(false)}/>}</section>
}
