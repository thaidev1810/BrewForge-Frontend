import type { NotificationDto, RoleName, Operation } from './backend/contracts'
import { canCall } from './backend/operations'
import { roleConfig } from '@/constants/roles'

// Only established internal routes. Context and message content never grant access.
export function notificationRoute(item: Pick<NotificationDto, 'referenceType' | 'referenceId'>, role: RoleName): string | undefined {
  const id = item.referenceId
  if (!Number.isSafeInteger(id) || !id || id <= 0) return undefined
  const prefix = roleConfig[role].prefix
  if (item.referenceType === 'PRACTICAL_REQUEST' && role === 'TRAINER' && canCall('Enrollments.EvaluatePractical',role)) return `${prefix}/assessment/${id}`
  const routes: Record<string, [Operation, string]> = {
    COURSE: ['Courses.Get', `courses/${id}`],
    CERTIFICATE: ['Certificates.Get', `certificates/${id}`],
    TRAINING_CLASS: ['TrainingClasses.Get', `classes/${id}`],
    BRANCH_AUDIT: ['BranchAudits.Get', `branch-audits/${id}`],
    PILOT: ['Pilots.Get', `pilots/${id}`],
    RECIPE: ['Recipes.Get', `recipes/${id}`],
  }
  if (item.referenceType === 'WORKSHOP_COURSE' && canCall('Workshops.List',role)) return `${prefix}/workshops?course=${id}`
  if (item.referenceType === 'WORKSHOP_SESSION' && canCall('Workshops.List',role)) return `${prefix}/workshops?session=${id}`
  if (item.referenceType === 'ENROLLMENT') {
    if (canCall('Enrollments.Mine', role)) return `${prefix}/learning/${id}`
    if (['TRAINING_MANAGER', 'BRANCH_MANAGER'].includes(role) && canCall('Enrollments.Get', role)) return `${prefix}/enrollments/${id}`
    return undefined
  }
  const route = routes[item.referenceType ?? '']
  return route && canCall(route[0], role) ? `${prefix}/${route[1]}` : undefined
}
