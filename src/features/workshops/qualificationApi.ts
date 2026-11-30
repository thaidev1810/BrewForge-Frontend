import { backendApi, executeOperation } from '@/services/backend/operations'
import { apiClient } from '@/services/apiClient'
import { normalizeApiError } from '@/services/apiError'
import type { QualificationOptions, QualificationRoundView, TrainerQualificationRound } from '@/services/backend/contracts'

function failure(e: unknown) {
  const error = normalizeApiError(e)
  return { message: error.message, status: error.status, code: error.code, rule: error.rule, details: error.details, validationErrors: error.validationErrors }
}

export const qualificationApi = backendApi.injectEndpoints({ endpoints: b => ({
  qualifications: b.query<TrainerQualificationRound[], void>({
    async queryFn() { try { return { data: await executeOperation('TrainerQualifications.List', {}) } } catch (e) { return { error: failure(e) } } }, providesTags: ['Workspace'],
  }),
  qualificationOptions: b.query<QualificationOptions, void>({
    async queryFn() { try { return { data: await executeOperation('TrainerQualifications.Options', {}) } } catch (e) { return { error: failure(e) } } }, providesTags: ['Workspace'],
  }),
  qualification: b.query<QualificationRoundView, number>({
    async queryFn(id) { try { return { data: await executeOperation('TrainerQualifications.Get', { params: { id } }) } } catch (e) { return { error: failure(e) } } }, providesTags: ['Workspace'],
  }),
  qualificationCommand: b.mutation<unknown, { path: string; body: unknown }>({
    async queryFn({ path, body }) { try { return { data: (await apiClient.post('/trainer-qualifications' + path, body, { timeout: body instanceof FormData ? 0 : 30000 })).data } } catch (e) { return { error: failure(e) } } }, invalidatesTags: ['Workspace'],
  }),
}) })
export const { useQualificationsQuery, useQualificationOptionsQuery, useQualificationQuery, useQualificationCommandMutation } = qualificationApi
