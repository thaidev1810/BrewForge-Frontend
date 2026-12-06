import {useState,type FormEvent} from 'react'
import {Button} from '@/components/ui/button'
import {ActionDialog} from '@/components/common/ActionDialog'
import {DataView} from '@/components/common/DataView'
import {ErrorState,LoadingState} from '@/components/common/AsyncState'
import {useReadQuery} from '@/services/backend/operations'
import type {InventoryIngredientDto} from '@/services/backend/contracts'
export function StockPeriodPanel({branchId,ingredients,canCount}:{branchId:number;ingredients:InventoryIngredientDto[];canCount:boolean}){
 const [open,setOpen]=useState(false),[dates,setDates]=useState({from:'',to:''}),[period,setPeriod]=useState<{from:string;to:string}|null>(null),[error,setError]=useState('')
 const q=useReadQuery({operation:'Stock.LossReport',query:{branchId,...period}},{skip:!period})
 function report(e:FormEvent){e.preventDefault();if(dates.from>dates.to){setError('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');return}setError('');setPeriod({...dates})}
 return <section className="rounded-xl border bg-card p-4 sm:p-6"><h2 className="text-lg font-semibold">Kiểm kê và đối soát hai mốc</h2><p className="my-3 text-sm">Ghi số đếm theo ngày để đối chiếu nhập, bán và hao hụt giữa hai kỳ. Biên bản theo ngày giữ riêng với số lô hiện tại; để sửa số thực tế của lô tại quầy, dùng nghiệp vụ kiểm kê từng lô phía trên.</p>{canCount&&<Button type="button" variant="outline" onClick={()=>setOpen(true)}>Ghi biên bản kiểm kê theo ngày</Button>}<form className="my-4 grid gap-3 sm:grid-cols-3" onSubmit={report}><label className="grid gap-1 text-sm">Mốc kiểm kê đầu<input required type="date" className="min-h-11 rounded-lg border px-3" value={dates.from} onChange={e=>setDates({...dates,from:e.target.value})}/></label><label className="grid gap-1 text-sm">Mốc kiểm kê cuối<input required type="date" className="min-h-11 rounded-lg border px-3" value={dates.to} onChange={e=>setDates({...dates,to:e.target.value})}/></label><Button disabled={q.isFetching}>Xem đối soát hai mốc</Button></form>{error&&<p role="alert">{error}</p>}{period&&(q.isFetching?<LoadingState/>:q.error?<ErrorState error={q.error} retry={()=>void q.refetch()}/>:<DataView value={q.currentData}/>)}{open&&<ActionDialog action={{operation:'Stock.Count',label:'Ghi biên bản kiểm kê theo ngày'}} context={{choices:{ingredientId:ingredients.map(i=>({value:i.id,label:i.name+' ('+i.unit+')'}))}}} onClose={()=>setOpen(false)}/>}</section>
}
