import { Fold } from './DetailLayout'
import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useAppSelector } from '@/app/hooks'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { schemas, enumValues } from '@/services/backend/schema'
import { asRecord, rowsOf, canCall, useReadQuery, type OperationCall, type RecordData } from '@/services/backend/operations'
import { fieldLimit, requiredField, type FieldIssue } from '@/services/backend/validation'
import { label, display } from './presentation'
import { ErrorState } from './AsyncState'
import { ProductLearningNotice } from './ProductLearningNotice'
import { EvidenceInput } from './EvidenceInput'
import { changeQuestionField } from '@/services/backend/authoringRules'
import { PeoplePicker } from './PeoplePicker'
import { confinedBranch } from '@/services/backend/learningFlow'
import { clearDependentPeople } from '@/services/backend/lookupRules'
import { issueMessage } from '@/services/errorPresentation'
import { LessonVideoUpload } from './LessonVideoUpload'
export interface Choice { value: string | number; label: string }
export interface FormContext { includeDraftVersions?: boolean; courseId?: number; recipeId?: number; branchId?: number; enrollmentId?: number; choices?: Record<string, Choice[]>; readOnly?: string[]; creating?: boolean; retrainingCourseIds?: number[]; peopleRoles?: string[]; lessonVideoUpload?: boolean; mediaBusy?: boolean; onMediaBusy?: (busy: boolean, key?: string) => void }
import { fieldsFor, formDefaults, type SchemaField } from '@/services/backend/formValues'
function IdPicker({ field, value, onChange, context, multiple = false, root }: { field: string; value: unknown; onChange: (v: unknown) => void; context: FormContext; multiple?: boolean; root: RecordData }) {
  if (['employeeIds', 'traineeIds', 'userId', 'trainerId'].includes(field) && !context.choices?.[field]) {
    const scope = { ...context, branchId: Number(root.branchId ?? context.branchId) || undefined, courseId: Number(root.courseId ?? context.courseId) || undefined }
    return <PeoplePicker key={`${field}:${scope.branchId}:${scope.courseId}`} field={field} value={value} onChange={onChange} context={scope} multiple={multiple} />
  }
  return <GenericIdPicker field={field} value={value} onChange={onChange} context={context} multiple={multiple} root={root} />
}
function GenericIdPicker({ field, value, onChange, context, multiple = false, root }: { field: string; value: unknown; onChange: (v: unknown) => void; context: FormContext; multiple?: boolean; root: RecordData }) {
  const user = useAppSelector(s => s.auth.user)
  const [search, setSearch] = useState(''), [page, setPage] = useState(1), [recipe, setRecipe] = useState<number | undefined>(context.recipeId ?? (Number(root.recipeId) || undefined))
  let call: OperationCall | undefined
  const branchId = confinedBranch(user) ?? (Number(root.branchId ?? context.branchId) || undefined)
  if (['branchId', 'branchIds'].includes(field) && !confinedBranch(user)) call = { operation: 'Branches.List', query: { q: search, page, size: 100 } }
  if (['recipeId', 'controlRecipeId'].includes(field)) call = user?.role === 'BRANCH_MANAGER' && field === 'recipeId' ? { operation: 'Sales.Drinks', query: { branchId, tradingDate: root.tradingDate ?? undefined } } : { operation: 'Recipes.List', query: { q: search, page, size: 100 } }
  if (field === 'ingredientId') call = { operation: 'Ingredients.List', query: { q: search, page, size: 100, status: 'ACTIVE' } }
  if (field === 'equipmentId') call = { operation: 'EquipmentClasses.List', query: { q: search, page, size: 100 } }
  if (field === 'categoryId') call = { operation: 'Categories.List', query: { q: search, kind: 'DRINK', status: 'ACTIVE', page, size: 100 } }
  if (field === 'courseId') call = { operation: 'Courses.List', query: { q: search, page, size: 100 } }
  if (['courseModuleId', 'moduleIds'].includes(field) && context.courseId) call = { operation: 'Courses.Modules', params: { id: context.courseId } }
  if (['recipeVersionId', 'copyFromVersionId'].includes(field) && recipe) call = { operation: 'Recipes.ListVersions', params: { id: recipe } }
  const data = useReadQuery(call ?? { operation: 'Branches.List' }, { skip: !call || !canCall(call.operation, user?.role) || !!context.choices?.[field] })
  const recipes = useReadQuery({ operation: 'Recipes.List', query: { q: search, page, size: 100 } }, { skip: !['recipeVersionId', 'copyFromVersionId'].includes(field) || !canCall('Recipes.List', user?.role) || !!context.choices?.[field] || !!context.recipeId })
  let choices = context.choices?.[field] ?? rowsOf(data.data).filter(r => field !== 'recipeVersionId' || context.includeDraftVersions || r.state === 'RELEASED').map(r => ({ value: Number(r.id ?? r.userId ?? r.recipeId), label: [r.name ?? r.fullName ?? r.title ?? r.equipmentClass ?? r.actionText ?? r.moduleType ?? (r.versionNo ? `v${r.versionNo}` : undefined), r.recipeCode ?? r.branchCode, r.state].filter(Boolean).map(display).join(' · ') }))
  if (['branchId', 'branchIds'].includes(field) && confinedBranch(user)) choices = [{ value: confinedBranch(user)!, label: 'Chi nhánh của bạn #' + confinedBranch(user) }]
  if (value !== null && value !== undefined && value !== '' && !multiple && !choices.some(c => String(c.value) === String(value))) choices = [{ value: String(value), label: `Tham chiếu hiện tại #${value}` }, ...choices]
  const selection = multiple ? (Array.isArray(value) ? value.map(String) : []) : String(value ?? '')
  return <div className="lookup-control">
    {['recipeVersionId', 'copyFromVersionId'].includes(field) && !context.choices?.[field] && !context.recipeId && <select aria-label="Chọn công thức để xem phiên bản" value={recipe ?? ''} onChange={e => { setRecipe(Number(e.target.value) || undefined); onChange(null) }}><option value="">Chọn công thức…</option>{rowsOf(recipes.data).map(r => <option key={String(r.id)} value={Number(r.id)}>{display(r.name)} · {display(r.recipeCode)}</option>)}</select>}
    {call && endpointsSearchable(call.operation) && !context.choices?.[field] && <div className="flex gap-2"><Input aria-label={`Tìm ${label(field)}`} placeholder={`Tìm ${label(field).toLowerCase()}…`} value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} /><Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</Button><Button type="button" variant="outline" disabled={rowsOf(data.data).length < 100 && !['recipeVersionId', 'copyFromVersionId'].includes(field)} onClick={() => setPage(p => p + 1)}>›</Button></div>}
    <select multiple={multiple} value={selection} disabled={data.isFetching || context.readOnly?.includes(field) || ['branchId', 'branchIds'].includes(field) && !!confinedBranch(user)} onChange={e => onChange(multiple ? [...e.target.selectedOptions].map(o => Number(o.value)) : e.target.value ? Number(e.target.value) : null)} aria-label={label(field)}>{!multiple && <option value="">{data.isFetching ? 'Đang tải…' : 'Chọn…'}</option>}{choices.map(c => <option key={String(c.value)} value={c.value}>{c.label}</option>)}</select>
    {multiple && <p className="field-help">Có thể chọn nhiều mục (Ctrl/⌘ hoặc thao tác chọn trên điện thoại).</p>}
    {call && !context.choices?.[field] && !canCall(call.operation, user?.role) && <p className="field-error">Bạn chưa có quyền chọn thêm mục trong danh sách này. Giữ lựa chọn hiện tại hoặc liên hệ quản lý nếu cần thay đổi.</p>}
    {data.error && <ErrorState error={data.error} retry={() => void data.refetch()} />}
  </div>
}
export function ResourcePicker({ field, value, onChange, context = {}, root = {}, multiple = false }: { field: string; value: unknown; onChange: (value: unknown) => void; context?: FormContext; root?: RecordData; multiple?: boolean }) {
  return <IdPicker field={field} value={value} onChange={onChange} context={context} root={root} multiple={multiple} />
}
function endpointsSearchable(operation: string) { return ['Branches.List', 'Recipes.List', 'Products.List', 'Courses.List', 'Categories.List', 'Ingredients.List', 'EquipmentClasses.List'].includes(operation) }
function EquipmentPicker({ value, onChange }: { value: unknown; onChange: (v: unknown) => void }) {
  const [q, setQ] = useState(''), [page, setPage] = useState(1)
  const data = useReadQuery({ operation: 'EquipmentClasses.List', query: { q, page, size: 100, status: 'ACTIVE' } }), rows = rowsOf(data.data)
  return <><div className="flex gap-2"><Input aria-label="Tìm thiết bị" placeholder="Tìm nhóm thiết bị…" value={q} onChange={e => { setQ(e.target.value); setPage(1) }} /><Button type="button" variant="outline" disabled={page === 1 || data.isFetching} onClick={() => setPage(p => p - 1)}>‹</Button><Button type="button" variant="outline" disabled={page * 100 >= Number(asRecord(data.data).total ?? 0) || data.isFetching} onClick={() => setPage(p => p + 1)}>›</Button></div><select value={String(value ?? '')} disabled={data.isFetching} aria-label="Nhóm thiết bị" onChange={e => onChange(e.target.value || null)}><option value="">Không dùng thiết bị</option>{value && !rows.some(r => r.equipmentClass === value) ? <option value={String(value)}>{display(value)} (đã chọn)</option> : null}{rows.map(r => <option key={String(r.id)} value={String(r.equipmentClass)}>{display(r.equipmentClass)}</option>)}</select>{data.error && <ErrorState error={data.error} retry={() => void data.refetch()} />}</>
}
function StringArray({ value, onChange, field }: { value: unknown; onChange: (v: unknown) => void; field: string }) {
  const values = Array.isArray(value) ? value : []
  return <div className="space-y-2">{values.map((item, i) => <div className="flex gap-2" key={i}><Input value={String(item)} aria-label={`${label(field)} ${i + 1}`} onChange={e => onChange(values.map((v, n) => n === i ? e.target.value : v))} /><Button type="button" variant="outline" aria-label="Bỏ mục" onClick={() => onChange(values.filter((_, n) => n !== i))}><Trash2 size={14} /></Button></div>)}<Button type="button" variant="outline" onClick={() => onChange([...values, ''])}><Plus size={14} />Thêm mục</Button></div>
}
function FieldControl({ field, schema, value, onChange, context, root, path, issues }: { field: SchemaField; schema: string; value: unknown; onChange: (v: unknown) => void; context: FormContext; root: RecordData; path: string; issues: FieldIssue[] }) {
  if(field.name==='demoTenMinutes')return <select id={path} value={String(value===true)} onChange={e=>onChange(e.target.value==='true')}><option value="false">Pilot thông thường · theo ngày</option><option value="true">Pilot trình diễn · 10 phút</option></select>
  const type = field.type.replace(/\?$/, ''), array = type.match(/^IReadOnlyList<(.+)>$/)
  const fieldIssues = issues.filter(issue => issue.field === path)
  const accessibility = {
    'aria-invalid': fieldIssues.length > 0 || undefined,
    'aria-describedby': fieldIssues.length ? fieldIssues.map((_, index) => `${path}-error-${index}`).join(' ') : undefined,
    'aria-required': requiredField(schema, field.name, context.creating) || undefined,
  }
  if (schema === 'AssignmentRequest' && field.name === 'employeeIds' && root.allTrainees === true) return <p className="field-help">Đang chọn toàn bộ học viên chi nhánh. Chuyển về chọn nhân viên để chọn từng người.</p>
  if (schema === 'AssignmentRequest' && field.name === 'allTrainees') return <div><select {...accessibility} id={path} value={value === true ? 'true' : 'false'} onChange={e => onChange(e.target.value === 'true')}><option value="false">Chỉ những nhân viên đã chọn</option><option value="true">Toàn bộ học viên đang hoạt động của chi nhánh</option></select><p className="field-help">Toàn chi nhánh chỉ gồm học viên, không gồm giảng viên. Để giao cho giảng viên, chọn tên cụ thể. Bỏ trống danh sách không tự giao toàn chi nhánh.</p></div>
  if (field.name === 'mediaUrl') return <div><Input {...accessibility} id={path} type="url" value={String(value ?? '')} maxLength={500} placeholder="https://…" onChange={e => onChange(e.target.value || null)} /><p className="field-help">Gắn đường dẫn video http hoặc https. Không dùng đường dẫn máy tính, liên kết tạm hoặc liên kết chứa thông tin đăng nhập.</p>{context.lessonVideoUpload && <LessonVideoUpload currentUrl={String(value ?? '')} onChange={onChange} onBusy={context.onMediaBusy ?? (() => {})} />}</div>
  if (schema === 'QuizQuestionRequest' && field.name === 'correctOption') {
    const keys = [...new Set((Array.isArray(root.options) ? root.options : []).map(o => String(asRecord(o).key ?? '').trim()).filter(Boolean))]
    return <select {...accessibility} id={path} value={String(value ?? '')} onChange={e => onChange(e.target.value || null)}><option value="">Chọn đáp án đúng…</option>{keys.map(k => <option key={k} value={k}>{k}</option>)}</select>
  }
  if (schema === 'QuestionBankRequest' && field.name === 'correctOptions') {
    const keys=root.questionType==='TRUE_FALSE'?['TRUE','FALSE']:[...new Set((Array.isArray(root.options)?root.options:[]).map(o=>String(asRecord(o).key??'').trim()).filter(Boolean))]
    const selected=Array.isArray(value)?value:[],multiple=root.questionType==='MULTIPLE_CHOICE'
    return <div className="grid gap-2">{!keys.length&&<p>Thêm mã lựa chọn trước khi chọn đáp án đúng.</p>}{keys.map(key=><label key={key} className="flex items-center gap-2"><input type={multiple?'checkbox':'radio'} name={path} aria-label={'Chọn đáp án '+key} checked={selected.includes(key)} onChange={e=>onChange(multiple?(e.target.checked?[...selected,key]:selected.filter(k=>k!==key)):[key])}/>{key==='TRUE'?'Đúng':key==='FALSE'?'Sai':key}</label>)}</div>
  }
  if (type === 'RoleName' && schema.includes('UserRequest')) return <RolePicker value={value} onChange={onChange} path={path} />
  if (field.name === 'evidenceUrl') return <EvidenceInput value={value} onChange={onChange} onBusy={context.onMediaBusy} />
  if (array) {
    if (array[1] === 'long') return <IdPicker field={field.name} value={value} onChange={onChange} context={context} multiple root={root} />
    if (array[1] === 'string') return <StringArray field={field.name} value={value} onChange={onChange} />
    const rows = Array.isArray(value) ? value : []
    return <div className="nested-form space-y-3">{rows.map((row, i) => { const form=<fieldset className="nested-card"><legend>{label(field.name)} {i + 1}</legend><ContractFields schema={array[1]} value={asRecord(row)} onChange={v => onChange(rows.map((r, n) => n === i ? v : r))} context={context} root={root} prefix={`${path}[${i}].`} issues={issues} /><Button type="button" variant="outline" className="mt-3" disabled={context.mediaBusy} onClick={() => onChange(rows.filter((_, n) => n !== i))}><Trash2 size={14} />Bỏ mục</Button></fieldset>; return rows.length>6?<Fold key={i} open={issues.some(issue=>issue.field.startsWith(path+'['+i+']'))} title={String(context.choices?.enrollmentId?.find(option=>Number(option.value)===Number(asRecord(row).enrollmentId))?.label??asRecord(row).title??asRecord(row).actionText??(label(field.name)+' '+(i+1)))}>{form}</Fold>:<div key={i}>{form}</div>})}<Button type="button" variant="outline" disabled={context.mediaBusy} onClick={() => { const item = formDefaults(array[1]); if (array[1] === 'StepRequest') item.stepOrder = rows.length + 1; onChange([...rows, item]) }}><Plus size={14} />Thêm {label(field.name).toLowerCase()}</Button></div>
  }
  if (type in schemas) return <div className="nested-card"><ContractFields schema={type} value={asRecord(value)} onChange={onChange} context={context} root={root} prefix={path + '.'} issues={issues} /></div>
  const enums = enumValues[type as keyof typeof enumValues] as readonly string[] | undefined
  if (enums) return <select {...accessibility} id={path} value={String(value ?? '')} onChange={e => onChange(e.target.value || null)} disabled={context.readOnly?.includes(field.name)}><option value="">Chọn…</option>{enums.map(v => <option value={v} key={v}>{display(v)}</option>)}</select>
  if (field.name === 'entityType') return <select {...accessibility} id={path} value={String(value ?? '')} onChange={e => onChange(e.target.value || null)}><option value="">Chọn tài nguyên</option>{['Ingredient', 'StandardEquipment', 'RecipeVersion'].map(v => <option key={v} value={v}>{v === 'Ingredient' ? 'Nguyên liệu' : v === 'StandardEquipment' ? 'Thiết bị' : 'Phiên bản SOP'}</option>)}</select>
  if (field.name === 'equipmentClass' && schema === 'StepRequest') return <EquipmentPicker value={value} onChange={onChange} />
  if (type === 'long' && field.name.endsWith('Id') && !['stepId', 'recipeStepId', 'lessonId', 'questionId', 'practicalVideoId', 'enrollmentId', 'entityId'].includes(field.name) || context.choices?.[field.name]) return <IdPicker field={field.name} value={value} onChange={onChange} context={context} root={root} />
  if (field.name === 'entityId' && root.entityType) {
    const target = root.entityType === 'Ingredient' ? 'ingredientId' : root.entityType === 'RecipeVersion' ? 'recipeVersionId' : 'equipmentId'
    if (target !== 'equipmentId') return <IdPicker field={target} value={value} onChange={onChange} context={context} root={root} />
    return <EquipmentIdPicker value={value} onChange={onChange} />
  }
  if (type === 'bool') return <select {...accessibility} id={path} value={value === null || value === undefined ? '' : value ? 'true' : 'false'} onChange={e => onChange(e.target.value === '' ? null : e.target.value === 'true')}><option value="">Mặc định</option><option value="true">Có / Đạt</option><option value="false">Không / Không đạt</option></select>
  if (['content', 'description', 'actionText', 'questionText', 'editedText', 'comment', 'note', 'reason'].includes(field.name)) return <textarea {...accessibility} id={path} rows={3} maxLength={fieldLimit(schema, field.name)} value={String(value ?? '')} onChange={e => onChange(e.target.value || null)} />
  const inputType = field.name === 'password' ? 'password' : field.name === 'email' ? 'email' : type === 'DateOnly' ? 'date' : type === 'TimeOnly' ? 'time' : type === 'DateTimeOffset' ? 'datetime-local' : ['int', 'long', 'decimal'].includes(type) ? 'number' : 'text'
  const localTime = inputType === 'datetime-local' && value ? new Date(Date.parse(String(value)) - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : undefined
  return <Input {...accessibility} id={path} type={inputType} step={type === 'decimal' ? '0.001' : type === 'TimeOnly' ? '60' : '1'} value={localTime ?? String(value ?? '')} maxLength={fieldLimit(schema, field.name)} disabled={context.readOnly?.includes(field.name)} onChange={e => onChange(e.target.value === '' ? null : inputType === 'number' ? Number(e.target.value) : inputType === 'datetime-local' ? new Date(e.target.value).toISOString() : e.target.value)} />
}
function EquipmentIdPicker({ value, onChange }: { value: unknown; onChange: (v: unknown) => void }) {
  return <IdPicker field="equipmentId" value={value} onChange={onChange} context={{}} root={{}} />
}
export function ContractFields({ schema, value, onChange, context = {}, root = value, prefix = '', issues = [] }: { schema: string; value: RecordData; onChange: (v: RecordData) => void; context?: FormContext; root?: RecordData; prefix?: string; issues?: FieldIssue[] }) {
  const role=useAppSelector(s=>s.auth.user?.role)
  const capability=useReadQuery({operation:'Pilots.Capabilities'},{skip:schema!=='PilotRequest'||!canCall('Pilots.Capabilities',role)})
  let fields = fieldsFor(schema)
  if(schema==='PilotRequest'&&!asRecord(capability.currentData).demoTenMinutes)fields=fields.filter(f=>f.name!=='demoTenMinutes')
  if (schema === 'RepairRequest' && value.mode !== 'MANUAL') fields = fields.filter(f => f.name !== 'patch')
  if (['StepIngredientRequest','VariantIngredientRequest'].includes(schema)) fields = fields.filter(f => f.name !== 'ingredientCode')
  if (schema === 'RecipeFeedbackRequest') fields=fields.filter(f=>value.source==='CUSTOMER'?!['recipeVersionId','recipeStepId'].includes(f.name):f.name!=='rating')
  if (schema === 'StepDependencyRequest') fields = fields.filter(f => f.name !== 'stepId')
  if (schema === 'QuestionBankRequest' && value.questionType === 'TRUE_FALSE') fields = fields.filter(f => f.name !== 'options')
  if (schema === 'StepDecisionRequest' && value.action !== 'EDIT') fields = fields.filter(f => f.name !== 'editedText')
  if (schema === 'PilotCriterionRequest') fields = fields.filter(f => f.name === 'type' || value.type === 'ABSOLUTE' && f.name === 'cupsPerDayPerBranch' || value.type === 'RELATIVE' && ['controlRecipeId', 'minPercentOfControl'].includes(f.name) || value.type === 'RETENTION' && f.name === 'maxDropSecondHalfPct')
  return <>{schema==='PilotRequest'&&value.demoTenMinutes===true&&<p className="field-help">10 phút bắt đầu khi server nhận Bắt đầu. Chọn ABSOLUTE cho tổng ly/ngày trên món và chi nhánh demo riêng, số đầu kỳ0; ngày chạy sẽ lấy theo server lúc bắt đầu, không phải khoảng giao dịch10phút.</p>}{(schema === 'CreateCourseRequest' && value.courseType === 'PRODUCT' || schema === 'AssignmentRequest') && <ProductLearningNotice />}<div className="form-grid">{fields.map(field => { const path = prefix + field.name, arrayOrRecord = field.type.startsWith('IReadOnlyList') || field.type.replace(/\?$/, '') in schemas
    return <div key={path} data-field={path} role="group" aria-labelledby={path+'-label'} aria-invalid={issues.some(issue=>issue.field===path)||undefined} className={arrayOrRecord || ['content', 'description', 'actionText', 'comment'].includes(field.name) ? 'form-field span-full' : 'form-field'}><label id={path+'-label'} htmlFor={path}>{label(field.name)}{requiredField(schema, field.name, context.creating) && <span aria-label="bắt buộc"> *</span>}</label><FieldControl field={field} schema={schema} value={value[field.name]} onChange={v => { const next = changeQuestionField(schema, clearDependentPeople(value, field.name, v), field.name, v); if (schema === 'PilotCriterionRequest' && field.name === 'type') Object.assign(next, { cupsPerDayPerBranch: null, controlRecipeId: null, minPercentOfControl: null, maxDropSecondHalfPct: null }); if (schema.includes('UserRequest') && field.name === 'role' && !['TRAINEE', 'BRANCH_MANAGER', 'TRAINER'].includes(String(v))) next.branchId = null; if (schema === 'AssignmentRequest' && field.name === 'allTrainees') next.employeeIds = []; onChange(next) }} context={context} root={root} path={path} issues={issues} />{issues.filter(i => i.field === path).map((i, n) => <p id={path+'-error-'+n} role="alert" className="field-error" key={n}>{issueMessage(i.issue, path)}</p>)}</div>
  })}</div></>
}

function RolePicker({ value, onChange, path }: { value: unknown; onChange: (v: unknown) => void; path: string }) {
  const query = useReadQuery({ operation: 'Roles.List' })
  const rows = Array.isArray(query.data) ? query.data.map(asRecord) : []
  return <div><select id={path} value={String(value ?? '')} disabled={query.isLoading || !!query.error} onChange={e => onChange(e.target.value || null)}><option value="">Chọn vai trò…</option>{rows.filter(row => enumValues.RoleName.includes(row.role as typeof enumValues.RoleName[number])).map(row => <option key={String(row.role)} value={String(row.role)}>{display(row.role)}</option>)}</select>{query.isLoading && <p role="status">Đang tải vai trò…</p>}{query.error && <p role="alert">Không tải được danh mục vai trò. <button type="button" onClick={() => void query.refetch()}>Thử lại</button></p>}{!query.isLoading && !query.error && !rows.length && <p>Danh mục vai trò trống.</p>}</div>
}
