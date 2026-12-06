import { backendApi } from '@/services/backend/operations'
import { apiClient } from '@/services/apiClient'
import { normalizeApiError } from '@/services/apiError'
export interface Requirement { id:number;courseId:number;name:string;skill:string;durationMinutes:number;mandatory:boolean;passCriteria:string;criticalSkillsJson:string }
export interface Participant { id:number;enrollmentId:number;attendance:string|null;skillsJson:string|null;reason:string|null }
export interface Session { id:number;requirementId:number;courseId:number;branchId:number;startsAt:string|null;endsAt:string|null;timeZone:string;room:string;address:string;capacity:number;trainerId:number|null;state:string;equipmentClass:string|null;assetId:number|null }
export interface Workshop {session:Session;requirement:Requirement;branchName:string;trainerName:string|null;participants:{participant:Participant;fullName:string;userId:number}[];equipmentWarnings:string[]}
export interface Gate {eligible:boolean;items:{requirementId:number;name:string;met:boolean;message:string}[]}
export const workshopApi=backendApi.injectEndpoints({endpoints:b=>({
 workshopCourses:b.query<{id:number;title:string;state:string}[],void>({async queryFn(){try{return{data:(await apiClient.get<{id:number;title:string;state:string}[]>('/workshops/courses')).data}}catch(e){return{error:{message:normalizeApiError(e).message}}}},providesTags:['Workspace']}),
 workshops:b.query<Workshop[],void>({async queryFn(){try{return{data:(await apiClient.get<Workshop[]>('/workshops')).data}}catch(e){return{error:{message:normalizeApiError(e).message}}}},providesTags:['Workspace']}),
 workshopRequirements:b.query<Requirement[],number>({async queryFn(courseId){try{return{data:(await apiClient.get<Requirement[]>(`/workshops/courses/${courseId}/requirements`)).data}}catch(e){return{error:{message:normalizeApiError(e).message}}}},providesTags:['Workspace']}),
 workshopGate:b.query<Gate,number>({async queryFn(id){try{return{data:(await apiClient.get<Gate>(`/workshops/enrollments/${id}/gate`)).data}}catch(e){return{error:{message:normalizeApiError(e).message}}}},providesTags:['Workspace']}),
 workshopCommand:b.mutation<unknown,{path:string;body:unknown;method?:'post'|'put'}>({async queryFn({path,body,method='post'}){try{return{data:(await apiClient.request({url:'/workshops'+path,method,data:body})).data??null}}catch(e){return{error:{message:normalizeApiError(e).message}}}},invalidatesTags:['Workspace']}),
})})
export const {useWorkshopsQuery,useWorkshopCoursesQuery,useWorkshopRequirementsQuery,useWorkshopGateQuery,useWorkshopCommandMutation}=workshopApi
