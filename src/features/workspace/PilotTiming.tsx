import {useEffect,useState} from 'react'
import {useAppDispatch} from '@/app/hooks'
import {backendApi,type RecordData} from '@/services/backend/operations'

export function PilotTiming({record}:{record:RecordData}){
 const dispatch=useAppDispatch(),[elapsed,setElapsed]=useState(0)
 useEffect(()=>{const start=Date.now();const timer=setInterval(()=>setElapsed(Date.now()-start),1000);return()=>clearInterval(timer)},[record.serverNow])
 const end=typeof record.demoEndsAt==='string'?Date.parse(record.demoEndsAt):null
 const left=end===null?null:Math.max(0,Math.ceil((end-Date.parse(String(record.serverNow))-elapsed)/1000))
 useEffect(()=>{
  if(!record.isDemo||record.state!=='RUNNING'||end===null)return
  const timer=setTimeout(()=>dispatch(backendApi.util.invalidateTags(['Workspace'])),Math.max(100,end-Date.parse(String(record.serverNow))+200))
  return()=>clearTimeout(timer)
 },[record.isDemo,record.state,record.serverNow,end,dispatch])
 if(!record.isDemo)return null
 const local=(s:unknown)=>new Date(String(s)).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false})+' (UTC+7)'
 return <section className="panel my-5" aria-label="Pilot trình diễn"><h2>Pilot trình diễn · 10 phút</h2><p>Trạng thái: {String(record.state)}</p>{end===null?<p>10 phút tính từ lúc server chấp nhận Bắt đầu. Thời gian ở bản nháp không bị trừ.</p>:<><p>Bắt đầu lúc {local(record.demoStartedAt)}</p><p>Kết thúc lúc <time dateTime={String(record.demoEndsAt)}>{local(record.demoEndsAt)}</time></p><p role="timer">{record.state==='RUNNING'?(left===0?'Đang xác nhận kết thúc từ server…':`Còn ${Math.floor((left??0)/60)} phút ${(left??0)%60} giây`):'Server đã xác nhận trạng thái hiện tại.'}</p></>}<p>Đánh giá ABSOLUTE dùng tổng ly/ngày kinh doanh của món và chi nhánh demo riêng, số đầu kỳ bằng 0. Đây không phải số ly phát sinh trong 10 phút. Không dùng RELATIVE/RETENTION cho chế độ này.</p><p>Đang LIVE tại chi nhánh thử nghiệm khác với quyết định ROLLOUT. Sau ROLLOUT, chi nhánh khác vẫn phải đủ chứng chỉ và bấm mở bán.</p></section>
}
