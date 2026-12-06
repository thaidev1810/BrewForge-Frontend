import { backendApi } from '@/services/backend/operations'
import { apiClient } from '@/services/apiClient'
import { normalizeApiError } from '@/services/apiError'
export interface Lot { id:number; ingredientId:number; lotCode:string; expiresOn:string|null; receivedOn:string; location:string; quantity:number; updatedAt:string }
export interface LotView { lot:Lot; ingredientName:string; unit:string; usable:boolean }
export interface Asset { id:number; assetCode:string; equipmentClass:string; location:string; status:string; reason:string; updatedAt:string }
export interface Entry { id:number; ingredientId:number; lotId:number|null; salesRecordId:number|null; quantity:number; reason:string; reference:string; reversesId:number|null; createdAt:string }
export interface ServingVariant {code:string;name:string;canServe:boolean;reasons:string[];warnings:string[]}
export interface Serving { recipeId:number; name:string; recipeVersionId:number; canServe:boolean; reasons:string[]; warnings:string[]; variants:ServingVariant[]; salesBasisNote:string; observedSince:string; evaluatedAt:string }
export interface Transfer { id:number; sourceBranchId:number; destinationBranchId:number; quantity:number; received:number|null; status:string }
export interface Inventory { branchId:number; businessDate:string; ingredients:{id:number;name:string;unit:string}[]; equipmentClasses:string[]; destinations:{id:number;branchCode:string;name:string}[]; lots:LotView[]; assets:Asset[]; entries:Entry[]; transfers:Transfer[]; serving:Serving[]; stockUpdatedAt:string|null; salesRecordedAt:string|null }
export const inventoryApi = backendApi.injectEndpoints({ endpoints: builder => ({
 inventory: builder.query<Inventory, number|undefined>({
  async queryFn(branchId) { try { return {data:(await apiClient.get<Inventory>('/branch-inventory',{params:{branchId}})).data} } catch(e) {return {error:{message:normalizeApiError(e).message}}} },
  providesTags:['Workspace',{type:'Scope',id:'Sales'},{type:'Scope',id:'Coverage'},{type:'Scope',id:'Catalog'}],
 }),
 inventoryCommand: builder.mutation<unknown,{path:string;body:unknown;method?:'post'|'put'}>({
  async queryFn({path,body,method='post'}) { try { return {data:(await apiClient.request({url:'/branch-inventory/'+path,method,data:body})).data} } catch(e) {return {error:{message:normalizeApiError(e).message}}} },
  invalidatesTags:['Workspace'],
 }),
}) })
export const {useInventoryQuery,useInventoryCommandMutation}=inventoryApi
