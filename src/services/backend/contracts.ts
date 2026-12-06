// Generated from checked-in BrewForge C# controller/DTO source. Run npm run contracts:generate.
// Dates/times are wire strings; IDs are JSON numbers, never strings in requests.

export interface PagedResult<T> { items: T[]; page: number; size: number; total: number }

/** backend/src/BrewForge.Application/Impact/ImpactAnalysisService.cs */
export interface AffectedBranchDto {
  branchId: number
  recipeId: number
  impact: ImpactType
  branchCode: string | null
  recipeVersionId: number | null
}

/** backend/src/BrewForge.Application/Impact/ImpactAnalysisService.cs */
export interface AffectedCertificateDto {
  id: number
  impact: ImpactType
  userId: number | null
  fullName: string | null
  branchId: number | null
  recipeVersionId: number | null
  status: CertificateStatus | null
}

/** backend/src/BrewForge.Application/Impact/ImpactAnalysisService.cs */
export interface AffectedCourseDto {
  id: number
  impact: ImpactType
  title: string | null
  recipeVersionId: number | null
  state: CourseState | null
}

/** backend/src/BrewForge.Application/Impact/ImpactAnalysisService.cs */
export interface AffectedDto {
  recipeVersions: Array<number>
  courses: Array<AffectedCourseDto>
  certificates: Array<AffectedCertificateDto>
  liveBranches: Array<AffectedBranchDto>
}

/** backend/src/BrewForge.Application/Training/TrainingPolicyReconciliationService.cs */
export interface ApproveTrainingPolicyCorrectionRequest {
  previewHash: string | null
  approvalNote: string | null
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface AssetRequest {
  equipmentClass: string
  assetCode: string
  location: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface AssetStateRequest {
  status: string
  reason: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface AssetTransferRequest {
  destinationBranchId: number
  reason: string
  commandKey: string
}

/** backend/src/BrewForge.Application/Training/AssignmentService.cs */
export interface AssignmentDto {
  enrollmentId: number
  userId: number
  fullName: string | null
  branchId: number | null
  branchCode: string | null
  courseId: number
  courseTitle: string
  dueDate: string | null
  progressPercent: number
  stage: AssignmentStage
  isOverdue: boolean
  enrollmentState: EnrollmentState
  policy: TrainingPolicyDto
}

/** backend/src/BrewForge.Application/Training/AssignmentService.cs */
export interface AssignmentRequest {
  courseId: number | null
  branchId: number | null
  employeeIds: Array<number> | null
  allTrainees: boolean | null
  deadline: string | null
  reason: string | null
}

/** backend/src/BrewForge.Application/Training/AssignmentService.cs */
export interface AssignmentResultDto {
  courseId: number
  enrollmentIds: Array<number>
  alreadyEnrolled: Array<number>
  skipped: Array<SkippedAssignment>
}

export const AssignmentStageValues = ["ASSIGNED","IN_PROGRESS","THEORY_COMPLETED","QUIZ_PASSED","PRACTICAL_PENDING","COMPLETED","LOCKED","CLOSED"] as const
export type AssignmentStage = typeof AssignmentStageValues[number]

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface AttendanceEntryDto {
  enrollmentId: number
  userId: number
  fullName: string
  status: AttendanceStatus | null
  note: string | null
  recordedAt: string | null
  attendanceStillReachable: boolean
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface AttendanceEntryRequest {
  enrollmentId: number | null
  status: AttendanceStatus | null
  note: string | null
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface AttendanceRequest {
  entries: Array<AttendanceEntryRequest> | null
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface AttendanceSheetDto {
  sessionId: number
  trainingClassId: number
  classState: ClassState
  entries: Array<AttendanceEntryDto>
}

export const AttendanceStatusValues = ["PRESENT","ABSENT","EXCUSED"] as const
export type AttendanceStatus = typeof AttendanceStatusValues[number]

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface AuditEntryDto {
  id: number
  userId: number | null
  username: string | null
  entityType: string
  entityId: number
  action: string
  payload: unknown | null
  createdAt: string
}

/** backend/src/BrewForge.Application/Quality/QualityAuditService.cs */
export interface AuditItemDto {
  id: number
  criterion: string
  expected: string | null
  actual: string | null
  passed: boolean
  critical: boolean
  comment: string | null
  evidenceUrl: string | null
}

/** backend/src/BrewForge.Application/Quality/QualityAuditService.cs */
export interface AuditItemRequest {
  criterion: string | null
  expected: string | null
  actual: string | null
  passed: boolean | null
  critical: boolean | null
  comment: string | null
  evidenceUrl: string | null
}

export const AuditResultValues = ["PASSED","FAILED"] as const
export type AuditResult = typeof AuditResultValues[number]

/** backend/src/BrewForge.Application/Quality/QualityAuditService.cs */
export interface AuditSummaryDto {
  from: string
  to: string
  audits: number
  passed: number
  failed: number
  openCorrectiveActions: number
  lowestCompliance: BranchComplianceDto | null
  branches: Array<BranchComplianceDto>
}

/** backend/src/BrewForge.Domain/Inventory/BranchInventory.cs */
export interface BranchAsset {
  id: number
  branchId: number
  equipmentClass: string
  assetCode: string
  location: string
  status: string
  reason: string
  confirmedBy: number
  updatedAt: string
}

/** backend/src/BrewForge.Application/Quality/QualityAuditService.cs */
export interface BranchAuditDto {
  id: number
  branchId: number
  branchCode: string | null
  branchName: string | null
  recipeVersionId: number
  recipeId: number
  recipeCode: string | null
  recipeName: string | null
  versionNo: number
  auditorId: number
  auditorName: string | null
  auditedAt: string
  score: number
  result: AuditResult
  comment: string | null
  items: Array<AuditItemDto>
  correctiveActionId: number | null
}

/** backend/src/BrewForge.Application/Quality/QualityAuditService.cs */
export interface BranchAuditRequest {
  branchId: number | null
  recipeVersionId: number | null
  comment: string | null
  items: Array<AuditItemRequest> | null
  retrainingRequired: boolean | null
  employeeIds: Array<number> | null
  dueDate: string | null
}

/** backend/src/BrewForge.Application/Quality/QualityAuditService.cs */
export interface BranchComplianceDto {
  branchId: number
  branchCode: string | null
  branchName: string | null
  audits: number
  averageScore: number
}

/** backend/src/BrewForge.Application/MasterData/BranchService.cs */
export interface BranchDto {
  id: number
  branchCode: string
  name: string
  address: string | null
  status: BranchStatus
}

/** backend/src/BrewForge.Application/Launch/LaunchStatusService.cs */
export interface BranchLaunchStatusDto {
  id: number
  branchId: number
  branchCode: string | null
  branchName: string | null
  recipeId: number
  recipeCode: string | null
  recipeName: string | null
  origin: RecipeOrigin | null
  recipeVersionId: number | null
  versionNo: number | null
  status: LaunchStatus
  minCertifiedStaff: number
  certifiedCount: number
  coverageMet: boolean
  shortfall: number
  liveSince: string | null
  branchConfirmedAt: string | null
}

/** backend/src/BrewForge.Application/Dashboards/DashboardService.cs */
export interface BranchPerformanceDto {
  from: string
  to: string
  rows: Array<BranchPerformanceRowDto>
}

/** backend/src/BrewForge.Application/Dashboards/DashboardService.cs */
export interface BranchPerformanceRowDto {
  branchId: number
  branchCode: string | null
  branchName: string | null
  recipeId: number
  recipeCode: string | null
  recipeName: string | null
  recipeVersionId: number | null
  versionNo: number | null
  status: LaunchStatus
  liveSince: string | null
  minCertifiedStaff: number
  certifiedCount: number
  coverageMet: boolean
  cupsTotal: number
  tradingDays: number
  cupsPerDay: number
  lastTradingDate: string | null
}

/** backend/src/BrewForge.Application/Launch/PilotService.cs */
export interface BranchReadinessDto {
  branchId: number
  branchCode: string | null
  readinessState: PilotBranchState
  certifiedCount: number
  minCertifiedStaff: number
  coverageMet: boolean
  launchStatus: LaunchStatus | null
  liveVersionId: number | null
  wentLiveAt: string | null
}

/** backend/src/BrewForge.Application/MasterData/BranchService.cs */
export interface BranchRequest {
  branchCode: string | null
  name: string | null
  address: string | null
  status: BranchStatus | null
}

/** backend/src/BrewForge.Domain/Launch/PilotEvaluation.cs */
export interface BranchResult {
  branchId: number
  expectedDays: number
  tradingDays: number
  cupsTotal: number
  cupsPerDay: number
  coverageComplete: boolean
  verdict: Verdict
  criteria: Array<CriterionResult>
}

export const BranchStatusValues = ["ACTIVE","CLOSED"] as const
export type BranchStatus = typeof BranchStatusValues[number]

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface CancelClassRequest {
  reason: string | null
}

export const CatalogStatusValues = ["ACTIVE","INACTIVE"] as const
export type CatalogStatus = typeof CatalogStatusValues[number]

/** backend/src/BrewForge.Application/MasterData/CategoryService.cs */
export interface CategoryDto {
  id: number
  kind: CategoryKind
  code: string
  name: string
  status: CatalogStatus
}

export const CategoryKindValues = ["DRINK","INGREDIENT","TRAINING","EQUIPMENT"] as const
export type CategoryKind = typeof CategoryKindValues[number]

/** backend/src/BrewForge.Application/MasterData/CategoryService.cs */
export interface CategoryRequest {
  kind: CategoryKind | null
  code: string | null
  name: string | null
  status: CatalogStatus | null
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface CertificateDto {
  id: number
  userId: number
  fullName: string
  branchId: number | null
  courseId: number
  courseTitle: string
  recipeVersionId: number | null
  recipeCode: string | null
  recipeName: string | null
  versionNo: number | null
  issuedAt: string
  status: CertificateStatus
  supersededBy: number | null
  issuedBy: string
  enrollmentId: number | null
  assessedById: number | null
  assessedByName: string | null
}

export const CertificateStatusValues = ["VALID","NEEDS_RECERT","SUPERSEDED"] as const
export type CertificateStatus = typeof CertificateStatusValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface CheckDto {
  checkType: CheckType
  passed: boolean
  violations: Array<ViolationDto>
}

export const CheckTypeValues = ["EQUIPMENT","ORDERING","INGREDIENT"] as const
export type CheckType = typeof CheckTypeValues[number]

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface ChecklistItemDto {
  lessonId: number
  recipeStepId: number | null
  stepOrder: number
  actionText: string
  techniqueGate: string | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface ChecklistItemRequest {
  recipeStepId: number | null
}

/** backend/src/BrewForge.Domain/Training/Assessment.cs */
export interface ChecklistMark {
  recipeStepId: number | null
  passed: boolean
  note: string | null
  lessonId: number | null
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface ChecklistMarkRequest {
  recipeStepId: number | null
  lessonId: number | null
  passed: boolean | null
  note: string | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface ChecklistRequest {
  items: Array<ChecklistItemRequest> | null
}

export const ClassStateValues = ["PLANNED","RUNNING","CLOSED","CANCELLED"] as const
export type ClassState = typeof ClassStateValues[number]

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface CloseCorrectiveActionRequest {
  note: string | null
}

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface CorrectiveActionDto {
  id: number
  branchAuditId: number
  branchId: number
  branchCode: string | null
  description: string
  retrainingRequired: boolean
  employeeIds: Array<number>
  status: CorrectiveActionStatus
  dueDate: string | null
  createdAt: string
  closedAt: string | null
  closedBy: number | null
  closureNote: string | null
  obligations: Array<RetrainingObligationDto>
}

export const CorrectiveActionStatusValues = ["OPEN","IN_PROGRESS","CLOSED"] as const
export type CorrectiveActionStatus = typeof CorrectiveActionStatusValues[number]

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface CourseDetailDto {
  id: number
  recipeVersionId: number | null
  courseType: CourseType
  title: string
  totalDurationMin: number | null
  createdBy: number
  approvedBy: number | null
  state: CourseState
  publishedAt: string | null
  recipeId: number | null
  recipeCode: string | null
  recipeName: string | null
  versionNo: number | null
  modules: Array<CourseModuleDto>
  quiz: QuizDto
  practicalChecklist: Array<ChecklistItemDto>
  recertification: RecertificationDto | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface CourseDto {
  id: number
  recipeVersionId: number | null
  courseType: CourseType
  title: string
  totalDurationMin: number | null
  createdBy: number
  approvedBy: number | null
  state: CourseState
  publishedAt: string | null
  recipeId: number | null
  recipeCode: string | null
  recipeName: string | null
  versionNo: number | null
}

/** backend/src/BrewForge.Application/Dashboards/DashboardService.cs */
export interface CourseEffectivenessDto {
  courseId: number
  courseTitle: string
  courseType: CourseType
  state: CourseState
  recipeVersionId: number | null
  enrollments: number
  passed: number
  locked: number
  firstAttempts: number
  firstAttemptPassRatePct: number | null
  retakeAttempts: number
  learnersWhoRetook: number
  attendanceRatePct: number | null
  avgDaysToCertification: number | null
  onTimeCompletionRatePct: number | null
  modules: Array<ModuleEffectiveness>
  cupsSold: number
  salesByBranch: Array<CourseSalesBranchDto>
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface CourseModuleDto {
  id: number
  courseId: number
  moduleType: ModuleType
  moduleOrder: number
  source: ModuleSource
  durationMinutes: number | null
  state: ModuleState
  lessons: Array<LessonDto>
  fieldNotes: Array<FieldNoteDto> | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface CourseReturnHistoryDto {
  id: number
  returnedBy: number | null
  returnedAt: string
  comment: string | null
}

/** backend/src/BrewForge.Application/Dashboards/DashboardService.cs */
export interface CourseSalesBranchDto {
  branchId: number
  branchCode: string | null
  certifiedStaff: number
  cups: number
  tradingDays: number
  cupsPerDay: number
}

export const CourseStateValues = ["DRAFT","PENDING_APPROVAL","PUBLISHED","OUT_OF_DATE","ARCHIVED"] as const
export type CourseState = typeof CourseStateValues[number]

export const CourseTypeValues = ["INDUCTION","PRODUCT","EQUIPMENT","RECERTIFICATION"] as const
export type CourseType = typeof CourseTypeValues[number]

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface CreateCourseRequest {
  recipeVersionId: number | null
  courseType: CourseType | null
  title: string | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface CreateRecipeRequest {
  recipeCode: string | null
  name: string | null
  category: RecipeCategory | null
  origin: RecipeOrigin | null
}

/** backend/src/BrewForge.Application/Users/UserService.cs */
export interface CreateUserRequest {
  username: string | null
  email: string | null
  password: string | null
  fullName: string | null
  role: RoleName | null
  branchId: number | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface CreateVersionRequest {
  copyFromVersionId: number | null
}

/** backend/src/BrewForge.Domain/Launch/PilotEvaluation.cs */
export interface CriterionResult {
  type: CriterionType
  target: number
  actual: number | null
  verdict: Verdict
}

export const CriterionTypeValues = ["ABSOLUTE","RELATIVE","RETENTION"] as const
export type CriterionType = typeof CriterionTypeValues[number]

/** backend/src/BrewForge.Application/Launch/PilotService.cs */
export interface DecisionRequest {
  decision: LaunchDecisionType | null
  note: string | null
}

export const DependencyTypeValues = ["FINISH_TO_START","REQUIRES_OUTPUT"] as const
export type DependencyType = typeof DependencyTypeValues[number]

export const DosingUnitValues = ["g","ml","sec","degC","bar"] as const
export type DosingUnit = typeof DosingUnitValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface DraftResultDto {
  version: RecipeVersionDto
  validation: ValidationResultDto
  notes: string | null
  servingSizeMl: number | null
  aiRepairsUsed: number
  aiRepairsLeft: number
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface EligibilityDto {
  eligible: boolean
  missingModules: Array<MissingModuleDto>
  attendancePct: number
  minAttendancePct: number
  attendanceStillReachable: boolean
  retakesLeft: number
  regulationId: number | null
  state: EnrollmentState
}

/** backend/src/BrewForge.Application/Training/SkillService.cs */
export interface EmployeeSkillSummaryDto {
  userId: number
  fullName: string
  branchId: number | null
  branchCode: string | null
  certifiedSkills: number
  requiredSkills: number
  inTraining: number
  overdue: number
  status: string
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface EnrollmentDto {
  id: number
  courseId: number
  courseTitle: string
  courseType: CourseType
  recipeVersionId: number | null
  trainingClassId: number | null
  userId: number
  dueDate: string | null
  progressPercent: number
  state: EnrollmentState
  enrolledAt: string
  completedAt: string | null
  overdue: boolean
  policy: TrainingPolicyDto
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface EnrollmentModuleDto {
  module: CourseModuleDto
  completed: boolean
  completedAt: string | null
  lessonsRead: number
  lessonsTotal: number
  readLessonIds: Array<number> | null
}

export const EnrollmentStateValues = ["ASSIGNED","IN_PROGRESS","ELIGIBLE","PASSED","LOCKED","CLOSED"] as const
export type EnrollmentState = typeof EnrollmentStateValues[number]

/** backend/src/BrewForge.Application/MasterData/EquipmentClassService.cs */
export interface EquipmentClassDto {
  id: number
  equipmentCode: string
  equipmentClass: string
  minThreshold: number
  maxThreshold: number
  dosingUnit: DosingUnit
  status: CatalogStatus
}

/** backend/src/BrewForge.Application/MasterData/EquipmentClassService.cs */
export interface EquipmentClassRequest {
  equipmentCode: string | null
  equipmentClass: string | null
  minThreshold: number | null
  maxThreshold: number | null
  dosingUnit: DosingUnit | null
  status: CatalogStatus | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface EquipmentListReference {
  equipment: Array<EquipmentReference>
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface EquipmentReference {
  equipmentClass: string
  equipmentCode: string | null
  minThreshold: number | null
  maxThreshold: number | null
  dosingUnit: DosingUnit | null
  usedInSteps: Array<number>
}

/** backend/src/BrewForge.Domain/Common/DomainException.cs */
export interface ErrorDetail {
  field: string
  issue: string
}

/** backend/src/BrewForge.Api/Errors/ErrorEnvelope.cs */
export interface ErrorEnvelope {
  code: string
  message: string
  rule: string | null
  details: Array<ErrorDetail>
  traceId: string
}

/** backend/src/BrewForge.Application/Quality/EvidenceService.cs */
export interface EvidenceDto {
  key: string
  url: string
  sizeBytes: number
}

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface ExemptObligationRequest {
  reason: string | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface ExtractionReportDto {
  versionId: number
  fileName: string | null
  sourceSha256: string
  sourceChars: number
  documentText: string
  model: string
  extractedBy: number | null
  extractedAt: string
  totalSteps: number
  groundedSteps: number
  steps: Array<ExtractionStepDto>
  unmapped: Array<string>
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface ExtractionResultDto {
  draft: DraftResultDto
  extraction: ExtractionReportDto
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface ExtractionStepDto {
  stepOrder: number
  sourceQuote: string
  grounded: boolean
}

/** backend/src/BrewForge.Application/Recipes/RecipeFeedbackService.cs */
export interface FeedbackAddressRequest {
  recipeVersionId: number | null
}

export const FeedbackCategoryValues = ["PREPARATION_NOTE","COMMON_MISTAKE","TASTE","OTHER"] as const
export type FeedbackCategory = typeof FeedbackCategoryValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeFeedbackService.cs */
export interface FeedbackChoiceDto {
  recipeId: number
  recipeName: string
  recipeVersionId: number
  versionNo: number
  staffCertified: boolean
  onSale: boolean
}

/** backend/src/BrewForge.Application/Recipes/RecipeFeedbackService.cs */
export interface FeedbackReviewRequest {
  note: string | null
}

export const FeedbackSourceValues = ["STAFF","CUSTOMER"] as const
export type FeedbackSource = typeof FeedbackSourceValues[number]

export const FeedbackStateValues = ["NEW","ACCEPTED","REJECTED","ADDRESSED"] as const
export type FeedbackState = typeof FeedbackStateValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeFeedbackService.cs */
export interface FeedbackVersionSummaryDto {
  recipeVersionId: number
  versionNo: number | null
  fromStaff: number
  fromCustomers: number
  averageRating: number | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface FieldNoteDto {
  feedbackId: number
  category: FeedbackCategory
  content: string
  recipeStepId: number | null
  versionNo: number
  from: string | null
  acceptedAt: string | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface GenerateDraftRequest {
  description: string | null
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface HoldRequest {
  recipeId: number | null
  ingredientId: number | null
  active: boolean
  reason: string
}

/** backend/src/BrewForge.Application/Impact/ImpactAnalysisService.cs */
export interface ImpactAnalysisDto {
  runId: string
  trigger: ImpactTriggerDto
  affected: AffectedDto
  committed: boolean
  warning: ImpactWarningDto | null
}

/** backend/src/BrewForge.Application/Impact/ImpactAnalysisService.cs */
export interface ImpactRequest {
  entityType: string | null
  entityId: number | null
}

/** backend/src/BrewForge.Application/Impact/ImpactAnalysisService.cs */
export interface ImpactTriggerDto {
  entityType: string
  entityId: number
}

export const ImpactTypeValues = ["OUT_OF_DATE","NEEDS_RECERT","BRANCH_AFFECTED"] as const
export type ImpactType = typeof ImpactTypeValues[number]

/** backend/src/BrewForge.Application/Impact/ImpactAnalysisService.cs */
export interface ImpactWarningDto {
  code: string
  message: string
}

/** backend/src/BrewForge.Application/Recipes/RecipeReleaseService.cs */
export interface ImportExistingRecipeRequest {
  recipeCode: string | null
  name: string | null
  category: RecipeCategory | null
  steps: Array<StepRequest> | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeReleaseService.cs */
export interface ImportedRecipeDto {
  recipe: RecipeDto
  version: RecipeVersionDto
  validation: ValidationResultDto
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface IngredientChangeDto {
  ingredientId: number
  ingredientCode: string | null
  ingredientName: string | null
  quantityBefore: number | null
  unitBefore: string | null
  quantityAfter: number | null
  unitAfter: string | null
}

/** backend/src/BrewForge.Application/MasterData/IngredientService.cs */
export interface IngredientDto {
  id: number
  ingredientCode: string
  name: string
  unit: IngredientUnit
  shelfLifeHours: number
  storageRule: string | null
  status: CatalogStatus
  brewTempMinC: number | null
  brewTempMaxC: number | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface IngredientReference {
  ingredientCode: string
  name: string
  totalQuantity: number
  unit: string
  shelfLifeHours: number
  storageRule: string | null
  status: CatalogStatus
  usedInSteps: Array<number>
}

/** backend/src/BrewForge.Application/MasterData/IngredientService.cs */
export interface IngredientRequest {
  ingredientCode: string | null
  name: string | null
  unit: IngredientUnit | null
  shelfLifeHours: number | null
  storageRule: string | null
  status: CatalogStatus | null
  brewTempMinC: number | null
  brewTempMaxC: number | null
}

export const IngredientUnitValues = ["g","ml","pcs"] as const
export type IngredientUnit = typeof IngredientUnitValues[number]

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface IngredientsReference {
  ingredients: Array<IngredientReference>
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface InventoryDestinationDto {
  id: number
  branchCode: string
  name: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface InventoryIngredientDto {
  id: number
  name: string
  unit: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface InventoryView {
  branchId: number
  businessDate: string
  lots: Array<LotView>
  assets: Array<BranchAsset>
  entries: Array<StockEntry>
  transfers: Array<StockTransfer>
  serving: Array<ServingView>
  stockUpdatedAt: string | null
  salesRecordedAt: string | null
  ingredients: Array<InventoryIngredientDto>
  equipmentClasses: Array<string>
  destinations: Array<InventoryDestinationDto>
}

/** backend/src/BrewForge.Application/Launch/PilotService.cs */
export interface LaunchDecisionDto {
  decision: LaunchDecisionType
  decidedBy: number
  decidedAt: string
  evaluated: unknown
}

export const LaunchDecisionTypeValues = ["ROLLOUT","REVISE","DISCONTINUE"] as const
export type LaunchDecisionType = typeof LaunchDecisionTypeValues[number]

export const LaunchStatusValues = ["PREPARING","READY","LIVE","SUSPENDED","WITHDRAWN"] as const
export type LaunchStatus = typeof LaunchStatusValues[number]

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface LearnerQuestionDto {
  id: number
  courseModuleId: number
  moduleType: ModuleType
  questionText: string
  options: Array<QuizOption>
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface LearnerQuizDto {
  quizId: number
  title: string
  passScore: number
  retakesLeft: number
  questions: Array<LearnerQuestionDto>
  attemptNo: number
}

/** backend/src/BrewForge.Application/Training/LearningPathService.cs */
export interface LearningPathDto {
  userId: number
  username: string
  fullName: string
  role: RoleName
  branchId: number | null
  stages: Array<PathStageDto>
}

/** backend/src/BrewForge.Application/Training/LearningRequestService.cs */
export interface LearningRequestCreateRequest {
  kind: string
  requirementId: number | null
  note: string | null
}

/** backend/src/BrewForge.Application/Training/LearningRequestService.cs */
export interface LearningRequestDto {
  id: number
  kind: string
  requirementId: number | null
  note: string | null
  createdAt: string
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface LessonCompletionDto {
  enrollment: EnrollmentDto
  courseModuleId: number
  moduleCompleted: boolean
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface LessonDto {
  id: number
  lessonOrder: number
  title: string
  recipeStepId: number | null
  content: string | null
  mediaUrl: string | null
  generated: boolean
  reference: unknown | null
  media: Array<LessonMediaDto> | null
  fieldNotes: Array<FieldNoteDto> | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface LessonMediaDto {
  id: number
  lessonId: number
  sortOrder: number
  fileName: string
  contentType: string
  sizeBytes: number
  url: string
  uploadedAt: string
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface LessonRequest {
  title: string | null
  content: string | null
  mediaUrl: string | null
}

/** backend/src/BrewForge.Application/Auth/AuthService.cs */
export interface LoginRequest {
  username: string | null
  password: string | null
}

/** backend/src/BrewForge.Application/Auth/AuthService.cs */
export interface LoginResponse {
  accessToken: string
  refreshToken: string
  user: UserDto
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface LotMoveRequest {
  quantity: number
  reason: string
  commandKey: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface LotReceiptRequest {
  ingredientId: number
  lotCode: string
  expiresOn: string
  receivedOn: string
  location: string
  quantity: number
  unit: string
  commandKey: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface LotReconcileRequest {
  lotCode: string
  expiresOn: string
  location: string
  quantity: number
  reason: string
  commandKey: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface LotView {
  lot: StockLot
  ingredientName: string
  unit: string
  usable: boolean
}

/** backend/src/BrewForge.Application/Auth/AuthService.cs */
export interface MeResponse {
  id: number
  username: string
  email: string
  fullName: string
  role: RoleName
  branchId: number | null
  status: UserStatus
  permissions: Array<string>
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface MissingModuleDto {
  courseModuleId: number
  moduleType: ModuleType
}

/** backend/src/BrewForge.Domain/Training/CourseEffectiveness.cs */
export interface ModuleEffectiveness {
  courseModuleId: number
  moduleType: ModuleType
  firstAttempts: number
  passed: number
  passRatePct: number | null
  highlighted: boolean
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface ModuleScoreDto {
  moduleType: ModuleType
  correct: number
  total: number
}

export const ModuleSourceValues = ["GENERATED","AUTHORED","MIXED"] as const
export type ModuleSource = typeof ModuleSourceValues[number]

export const ModuleStateValues = ["EMPTY","DRAFT","COMPLETE","NEEDS_REVIEW"] as const
export type ModuleState = typeof ModuleStateValues[number]

export const ModuleTypeValues = ["PRODUCT_OVERVIEW","INGREDIENTS","EQUIPMENT","SOP","TECHNIQUE","COMMON_MISTAKES","EXCEPTION_HANDLING"] as const
export type ModuleType = typeof ModuleTypeValues[number]

/** backend/src/BrewForge.Application/Notifications/NotificationService.cs */
export interface NotificationDto {
  id: number
  subject: string
  message: string
  createdAt: string
  readAt: string | null
  read: boolean
  referenceType: string | null
  referenceId: number | null
  context: unknown | null
}

export const ObligationStatusValues = ["PENDING","ASSIGNED","EXEMPTED"] as const
export type ObligationStatus = typeof ObligationStatusValues[number]

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface OpenClassRequest {
  traineeIds: Array<number> | null
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface OpenClassResultDto {
  class: TrainingClassDto
  enrollmentIds: Array<number>
  skippedUserIds: Array<number>
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface OverviewReference {
  recipeCode: string
  recipeName: string
  category: RecipeCategory
  versionNo: number
  stepCount: number
  totalDurationSeconds: number
}

/** backend/src/BrewForge.Application/Auth/AuthService.cs */
export interface OwnAccountRequest {
  fullName: string | null
  email: string | null
  currentPassword: string | null
  newPassword: string | null
}

/** backend/src/BrewForge.Application/Training/LearningPathService.cs */
export interface PathAssignmentDto {
  path: LearningPathDto
  enrollmentIds: Array<number>
}

/** backend/src/BrewForge.Application/Training/LearningPathService.cs */
export interface PathCourseDto {
  courseId: number
  title: string
  recipeVersionId: number | null
  status: string
  enrollmentId: number | null
  enrollmentState: EnrollmentState | null
  dueDate: string | null
  certificateId: number | null
  policy: TrainingPolicyDto | null
}

/** backend/src/BrewForge.Application/Training/LearningPathService.cs */
export interface PathStageDto {
  courseType: CourseType
  prerequisiteType: CourseType | null
  blocked: boolean
  regulationId: number
  dueDays: number
  courses: Array<PathCourseDto>
}

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface PersonDto {
  id: number
  username: string
  fullName: string
  role: RoleName
}

/** backend/src/BrewForge.Application/Launch/PilotService.cs */
export interface PilotBranchDto {
  branchId: number
  branchCode: string | null
  branchName: string | null
  readinessState: PilotBranchState
  wentLiveAt: string | null
}

export const PilotBranchStateValues = ["PREPARING","READY","LIVE"] as const
export type PilotBranchState = typeof PilotBranchStateValues[number]

/** backend/src/BrewForge.Application/Launch/PilotDemoPolicy.cs */
export interface PilotCapabilitiesDto {
  demoTenMinutes: boolean
  durationMinutes: number
}

/** backend/src/BrewForge.Domain/Launch/PilotCriteria.cs */
export interface PilotCriterion {
  type: CriterionType
  cupsPerDayPerBranch: number | null
  controlRecipeId: number | null
  minPercentOfControl: number | null
  maxDropSecondHalfPct: number | null
}

/** backend/src/BrewForge.Application/Launch/PilotService.cs */
export interface PilotCriterionRequest {
  type: CriterionType | null
  cupsPerDayPerBranch: number | null
  controlRecipeId: number | null
  minPercentOfControl: number | null
  maxDropSecondHalfPct: number | null
}

/** backend/src/BrewForge.Application/Launch/PilotService.cs */
export interface PilotDto {
  id: number
  recipeVersionId: number
  recipeId: number
  recipeCode: string
  recipeName: string
  versionNo: number
  name: string
  startDate: string
  endDate: string
  minCertifiedStaff: number
  state: PilotState
  createdBy: number
  criteria: Array<PilotCriterion>
  branches: Array<PilotBranchDto>
  decision: LaunchDecisionDto | null
  isDemo: boolean
  demoStartedAt: string | null
  demoEndsAt: string | null
  serverNow: string
}

/** backend/src/BrewForge.Domain/Launch/PilotEvaluation.cs */
export interface PilotEvaluation {
  pilotId: number
  state: PilotState
  from: string
  to: string
  coverageComplete: boolean
  overall: Verdict
  criteria: Array<CriterionResult>
  byBranch: Array<BranchResult>
  byWeek: Array<WeekResult>
}

/** backend/src/BrewForge.Application/Launch/PilotService.cs */
export interface PilotReadinessDto {
  pilotId: number
  state: PilotState
  recipeVersionId: number
  minCertifiedStaff: number
  branches: Array<BranchReadinessDto>
}

/** backend/src/BrewForge.Application/Launch/PilotService.cs */
export interface PilotRequest {
  recipeVersionId: number | null
  name: string | null
  startDate: string | null
  endDate: string | null
  minCertifiedStaff: number | null
  branchIds: Array<number> | null
  criteria: Array<PilotCriterionRequest> | null
  demoTenMinutes: boolean | null
}

export const PilotStateValues = ["DRAFT","RUNNING","ENDED","CANCELLED"] as const
export type PilotState = typeof PilotStateValues[number]

/** backend/src/BrewForge.Application/Training/TrainingPolicyReconciliationService.cs */
export interface PolicyRightsImpact {
  attemptsUsedThisCycle: number
  retakesLeftBefore: number
  retakesLeftAfter: number
  attendancePercent: number
  attendanceMinimumBefore: number
  attendanceMinimumAfter: number
  attendanceMetBefore: boolean
  attendanceMetAfter: boolean
  currentlyEligible: boolean
  wouldReduceRights: boolean
}

/** backend/src/BrewForge.Application/Training/TrainingPolicyReconciliationService.cs */
export interface PolicyRulesView {
  regulationId: number | null
  dueDays: number
  maxRetakes: number
  minAttendancePct: number
}

/** backend/src/BrewForge.Application/Sales/PosImportService.cs */
export interface PosImportResultDto {
  jobId: string
  fileName: string
  accepted: number
  rejected: number
  replaced: number
  errors: Array<PosRowError>
  importedAt: string
  replayed: boolean
}

/** backend/src/BrewForge.Domain/Sales/PosImportLine.cs */
export interface PosRowError {
  row: number
  code: string
  message: string
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface PracticalEvaluationDto {
  id: number
  enrollmentId: number
  evaluatedBy: number
  passed: boolean
  evaluatedAt: string
  items: Array<ChecklistMark>
  practicalVideoId: number | null
  enrollmentState: EnrollmentState
  certificateId: number | null
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface PracticalEvaluationRequest {
  practicalVideoId: number | null
  items: Array<ChecklistMarkRequest> | null
}

/** backend/src/BrewForge.Application/Training/PracticalScheduleService.cs */
export interface PracticalScheduleDto {
  id: number
  enrollmentId: number
  courseId: number
  courseTitle: string | null
  userId: number
  traineeName: string | null
  trainerId: number
  trainerName: string | null
  scheduledAt: string
  location: string
  note: string | null
  status: ScheduleStatus
}

/** backend/src/BrewForge.Application/Training/PracticalScheduleService.cs */
export interface PracticalScheduleRequest {
  scheduledAt: string | null
  location: string | null
  note: string | null
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface PracticalVideoDto {
  id: number
  enrollmentId: number
  uploadedBy: number
  fileName: string
  contentType: string
  sizeBytes: number
  sha256: string
  uploadedAt: string
  evaluationId: number | null
}

/** backend/src/BrewForge.Application/MasterData/ProductService.cs */
export interface ProductDto {
  id: number
  productCode: string
  name: string
  categoryId: number | null
  categoryName: string | null
  recipeId: number | null
  recipeCode: string | null
  currentVersionId: number | null
  currentVersionNo: number | null
  description: string | null
  imageUrl: string | null
  status: CatalogStatus
}

/** backend/src/BrewForge.Application/MasterData/ProductService.cs */
export interface ProductRequest {
  productCode: string | null
  name: string | null
  categoryId: number | null
  recipeId: number | null
  description: string | null
  imageUrl: string | null
  status: CatalogStatus | null
}

/** backend/src/BrewForge.Application/Notifications/NotificationService.cs */
export interface PushConfigDto {
  enabled: boolean
  publicKey: string | null
}

/** backend/src/BrewForge.Application/Notifications/NotificationService.cs */
export interface PushSubscriptionDto {
  id: number
  endpoint: string
  createdAt: string
}

/** backend/src/BrewForge.Application/Notifications/NotificationService.cs */
export interface PushSubscriptionKeys {
  p256dh: string | null
  auth: string | null
}

/** backend/src/BrewForge.Application/Notifications/NotificationService.cs */
export interface PushSubscriptionRequest {
  endpoint: string | null
  keys: PushSubscriptionKeys | null
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationApprovalRequest {
  reason: string
  experts: Array<QualificationExpertRequest>
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationAttendanceRequest {
  present: boolean
  note: string
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationCandidateView {
  candidate: TrainerQualificationCandidate
  name: string
  theoryComplete: boolean
  quizPassed: boolean
  attended: boolean
  performancePassed: boolean
  teachingPassed: boolean
  certificateId: number | null
  canTeach: boolean
  currentCycle: boolean
  recordings: Array<PracticalVideoDto>
  evaluations: Array<TrainerQualificationEvaluation>
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationChecklistItem {
  item: string
  stepOrder: number
  actionText: string
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationCourse {
  id: number
  title: string
  recipeVersionId: number
  recipeName: string
  versionNo: number
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationCreateRequest {
  courseId: number
  name: string
  candidateIds: Array<number>
  teachingChecklist: Array<string>
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationEvaluationRequest {
  part: string
  practicalVideoId: number
  marks: Array<QualificationMark>
  comment: string
  submissionKey: string
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationExpertRequest {
  expertId: number
  scope: string
  rationale: string
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationMark {
  item: string
  passed: boolean
  note: string
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationOptions {
  courses: Array<QualificationCourse>
  candidates: Array<QualificationPerson>
  experts: Array<QualificationPerson>
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationPerson {
  id: number
  name: string
  role: string
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationReasonRequest {
  reason: string
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationRoundView {
  round: TrainerQualificationRound
  courseTitle: string
  experts: Array<TrainerExpertAssignment>
  sessions: Array<TrainerQualificationSession>
  attendance: Array<TrainerQualificationAttendance>
  candidates: Array<QualificationCandidateView>
  sop: QualificationSop
  performanceItems: Array<QualificationChecklistItem>
  people: Array<QualificationPerson>
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationSessionRequest {
  expertAssignmentId: number
  startsAt: string
  endsAt: string
  location: string
}

/** backend/src/BrewForge.Application/Training/TrainerQualificationService.cs */
export interface QualificationSop {
  recipeId: number
  recipeName: string
  recipeCode: string
  versionNo: number
}

/** backend/src/BrewForge.Application/Training/QuestionBankService.cs */
export interface QuestionBankDto {
  id: number
  questionType: QuestionType
  questionText: string
  options: Array<QuizOption>
  correctOptions: Array<string>
  courseId: number | null
  moduleType: ModuleType | null
  createdBy: number
  createdAt: string
}

/** backend/src/BrewForge.Application/Training/QuestionBankService.cs */
export interface QuestionBankRequest {
  questionType: QuestionType | null
  questionText: string | null
  options: Array<QuizOptionRequest> | null
  correctOptions: Array<string> | null
  courseId: number | null
  moduleType: ModuleType | null
}

export const QuestionTypeValues = ["SINGLE_CHOICE","MULTIPLE_CHOICE","TRUE_FALSE"] as const
export type QuestionType = typeof QuestionTypeValues[number]

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface QuizAnswerRequest {
  questionId: number | null
  selectedOption: string | null
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface QuizAttemptRequest {
  answers: Array<QuizAnswerRequest> | null
}

/** backend/src/BrewForge.Application/Training/AssessmentService.cs */
export interface QuizAttemptResultDto {
  attemptNo: number
  score: number
  passed: boolean
  passScore: number
  retakesLeft: number
  enrollmentState: EnrollmentState
  perModule: Array<ModuleScoreDto>
  attemptedAt: string
  certificateId: number | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface QuizDto {
  id: number
  courseId: number
  title: string
  passScore: number
  questionCount: number
  drawPerModule: number | null
  questionsPerAttempt: number
}

/** backend/src/BrewForge.Domain/Courses/Quiz.cs */
export interface QuizOption {
  key: string
  text: string
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface QuizOptionRequest {
  key: string | null
  text: string | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface QuizQuestionDto {
  id: number
  courseModuleId: number
  moduleType: ModuleType
  questionText: string
  options: Array<QuizOption>
  correctOption: string
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface QuizQuestionRequest {
  courseModuleId: number | null
  questionText: string | null
  options: Array<QuizOptionRequest> | null
  correctOption: string | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface QuizRequest {
  title: string | null
  passScore: number | null
  drawPerModule: number | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface RecertificationDto {
  fromVersionId: number
  fromVersionNo: number
  added: number
  removed: number
  changed: number
}

export const RecipeCategoryValues = ["TEA","COFFEE","OTHER"] as const
export type RecipeCategory = typeof RecipeCategoryValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface RecipeContentRequest {
  steps: Array<StepRequest> | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface RecipeDto {
  id: number
  recipeCode: string
  name: string
  category: RecipeCategory
  origin: RecipeOrigin
  status: RecipeStatus
  createdBy: number
  createdAt: string
  releasedVersionId: number | null
  releasedVersionNo: number | null
  versionCount: number
}

/** backend/src/BrewForge.Application/Recipes/RecipeFeedbackService.cs */
export interface RecipeFeedbackDto {
  id: number
  recipeId: number
  recipeCode: string | null
  recipeName: string | null
  recipeVersionId: number
  versionNo: number | null
  recipeStepId: number | null
  stepOrder: number | null
  branchId: number | null
  branchCode: string | null
  source: FeedbackSource
  category: FeedbackCategory
  content: string
  rating: number | null
  submittedBy: number
  submittedByName: string | null
  createdAt: string
  state: FeedbackState
  reviewedBy: number | null
  reviewedAt: string | null
  reviewNote: string | null
  addressedInVersionId: number | null
  addressedInVersionNo: number | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeFeedbackService.cs */
export interface RecipeFeedbackRequest {
  source: FeedbackSource | null
  category: FeedbackCategory | null
  content: string | null
  rating: number | null
  recipeVersionId: number | null
  recipeStepId: number | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeFeedbackService.cs */
export interface RecipeFeedbackSummaryDto {
  recipeId: number
  total: number
  new: number
  open: number
  rejected: number
  addressed: number
  fromStaff: number
  fromCustomers: number
  averageRating: number | null
  versions: Array<FeedbackVersionSummaryDto>
}

export const RecipeOriginValues = ["NEW","EXISTING"] as const
export type RecipeOrigin = typeof RecipeOriginValues[number]

export const RecipeStatusValues = ["ACTIVE","DISCONTINUED"] as const
export type RecipeStatus = typeof RecipeStatusValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeReleaseService.cs */
export interface RecipeStepReviewDto {
  stepOrder: number
  stepText: string
  action: ReviewAction
  comment: string | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface RecipeVersionDiffDto {
  recipeId: number
  before: VersionRefDto
  after: VersionRefDto
  hasChanges: boolean
  added: number
  removed: number
  changed: number
  unchanged: number
  steps: Array<StepChangeDto>
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface RecipeVersionDto {
  id: number
  recipeId: number
  versionNo: number
  state: VersionState
  isImmutable: boolean
  contentHash: string | null
  createdBy: number
  approvedBy: number | null
  releasedAt: string | null
  supersededAt: string | null
  steps: Array<StepDto>
  variants: Array<VariantDto>
}

/** backend/src/BrewForge.Application/Recipes/RecipeReleaseService.cs */
export interface RecipeVersionReviewDto {
  id: number
  recipeVersionId: number
  reviewerId: number
  reviewerName: string | null
  outcome: ReviewOutcome
  note: string | null
  reviewedAt: string
  steps: Array<RecipeStepReviewDto>
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface RecipeVersionSummaryDto {
  id: number
  recipeId: number
  versionNo: number
  state: VersionState
  isImmutable: boolean
  createdBy: number
  approvedBy: number | null
  releasedAt: string | null
  supersededAt: string | null
  stepCount: number
  lastValidationPassed: boolean | null
  lastValidatedAt: string | null
}

/** backend/src/BrewForge.Application/Auth/AuthService.cs */
export interface RefreshRequest {
  refreshToken: string | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeReleaseService.cs */
export interface ReleaseResultDto {
  version: RecipeVersionDto
  supersededVersionId: number | null
  replayed: boolean
}

export const RepairModeValues = ["AI","MANUAL"] as const
export type RepairMode = typeof RepairModeValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface RepairRequest {
  mode: RepairMode | null
  patch: RecipeContentRequest | null
}

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface RetrainingCourseOption {
  courseId: number
  title: string
  courseType: CourseType
  recipeVersionId: number
  currentVersion: boolean
}

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface RetrainingObligationDto {
  id: number
  employeeId: number
  status: ObligationStatus
  courseId: number | null
  recipeVersionId: number | null
  enrollmentId: number | null
  enrollmentState: EnrollmentState | null
  assignedAt: string | null
  completed: boolean
  legacy: boolean
  exemptReason: string | null
  exemptedBy: number | null
  exemptedAt: string | null
}

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface RetrainingOptionsDto {
  correctiveActionId: number
  branchAuditId: number
  auditedRecipeVersionId: number
  employeeIds: Array<number>
  courses: Array<RetrainingCourseOption>
}

export const RetrainingOutcomeValues = ["ASSIGNED","ALREADY_ENROLLED","SKIPPED"] as const
export type RetrainingOutcome = typeof RetrainingOutcomeValues[number]

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface RetrainingRequest {
  courseId: number | null
  deadline: string | null
}

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface RetrainingResultDto {
  correctiveActionId: number
  courseId: number
  results: Array<RetrainingResultItem>
  enrollmentIds: Array<number>
  alreadyEnrolled: Array<number>
}

/** backend/src/BrewForge.Application/Quality/CorrectiveActionService.cs */
export interface RetrainingResultItem {
  employeeId: number
  outcome: RetrainingOutcome
  enrollmentId: number | null
  reasonCode: string | null
  obligationId: number | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface ReturnCourseRequest {
  comment: string | null
}

export const ReviewActionValues = ["ACCEPT","EDIT","REJECT"] as const
export type ReviewAction = typeof ReviewActionValues[number]

export const ReviewOutcomeValues = ["ACCEPTED","EDITED","REJECTED"] as const
export type ReviewOutcome = typeof ReviewOutcomeValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeReleaseService.cs */
export interface ReviewRequest {
  decisions: Array<StepDecisionRequest> | null
  note: string | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeReleaseService.cs */
export interface ReviewResultDto {
  outcome: ReviewOutcome
  version: RecipeVersionDto
  reviewId: number
}

/** backend/src/BrewForge.Application/Auth/AuthService.cs */
export interface RoleDto {
  role: RoleName
  permissions: Array<string>
}

export const RoleNameValues = ["ADMIN","RD_SPECIALIST","RD_MANAGER","TRAINER","TRAINEE","QUALITY_AUDITOR","BRANCH_MANAGER","TRAINING_MANAGER"] as const
export type RoleName = typeof RoleNameValues[number]

/** backend/src/BrewForge.Application/Sales/SalesAnalyticsService.cs */
export interface SalesAggregateDto {
  recipeId: number
  recipeCode: string
  recipeName: string
  recipeVersionId: number | null
  groupBy: SalesGrouping
  from: string | null
  to: string | null
  totalCups: number
  tradingDays: number
  cupsPerDay: number
  controlRecipeId: number | null
  controlRecipeCode: string | null
  controlCups: number | null
  percentOfControl: number | null
  groups: Array<SalesGroupDto>
}

/** backend/src/BrewForge.Application/Sales/SalesService.cs */
export interface SalesCorrectionRequest {
  cupsSold: number | null
}

/** backend/src/BrewForge.Application/Sales/SalesAnalyticsService.cs */
export interface SalesGroupDto {
  key: string
  branchId: number | null
  branchCode: string | null
  from: string
  to: string
  cups: number
  tradingDays: number
  cupsPerDay: number
  changePct: number | null
  controlCups: number | null
  percentOfControl: number | null
}

export const SalesGroupingValues = ["BRANCH","DAY","WEEK"] as const
export type SalesGrouping = typeof SalesGroupingValues[number]

/** backend/src/BrewForge.Application/Sales/SalesService.cs */
export interface SalesRecordDto {
  id: number
  branchId: number
  branchCode: string | null
  recipeId: number
  recipeCode: string | null
  recipeName: string | null
  recipeVersionId: number | null
  versionNo: number | null
  tradingDate: string
  cupsSold: number
  source: SalesSource
  recordedBy: number
  recordedAt: string
}

/** backend/src/BrewForge.Application/Sales/SalesService.cs */
export interface SalesRecordRequest {
  branchId: number | null
  recipeId: number | null
  tradingDate: string | null
  cupsSold: number | null
}

export const SalesSourceValues = ["MANUAL","POS_IMPORT"] as const
export type SalesSource = typeof SalesSourceValues[number]

export const ScheduleStatusValues = ["SCHEDULED","COMPLETED","CANCELLED"] as const
export type ScheduleStatus = typeof ScheduleStatusValues[number]

/** backend/src/BrewForge.Infrastructure/Persistence/SystemInfoReader.cs */
export interface SchemaInfoDto {
  reachable: boolean
  latestScript: string | null
  expectedScripts: number
  appliedScripts: number
  missing: Array<string>
  changed: Array<string>
}

/** backend/src/BrewForge.Application/Sales/SalesService.cs */
export interface SellableDrinkDto {
  recipeId: number
  recipeCode: string
  name: string
  category: RecipeCategory
  recipeVersionId: number
  versionNo: number | null
  coverageMet: boolean
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface ServedIngredientDto {
  ingredientId: number
  ingredientCode: string | null
  ingredientName: string | null
  quantity: number
  baseQuantity: number
  unit: string
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface ServedRecipeDto {
  versionId: number
  versionNo: number
  variantCode: string
  variantName: string
  scale: number
  steps: Array<ServedStepDto>
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface ServedStepDto {
  stepId: number
  stepOrder: number
  actionText: string
  equipmentClass: string | null
  techniqueGate: string | null
  durationSeconds: number | null
  temperatureC: number | null
  pressureBar: number | null
  ingredients: Array<ServedIngredientDto>
}

/** backend/src/BrewForge.Domain/Inventory/BranchInventory.cs */
export interface ServiceHold {
  id: number
  branchId: number
  recipeId: number | null
  ingredientId: number | null
  active: boolean
  reason: string
  confirmedBy: number
  updatedAt: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface ServingVariantView {
  code: string
  name: string
  canServe: boolean
  reasons: Array<string>
  warnings: Array<string>
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface ServingView {
  recipeId: number
  name: string
  recipeVersionId: number
  canServe: boolean
  reasons: Array<string>
  warnings: Array<string>
  variants: Array<ServingVariantView>
  salesBasisNote: string
  observedSince: string
  evaluatedAt: string
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface SessionRequest {
  sessionNo: number | null
  scheduledDate: string | null
  startTime: string | null
  durationMinutes: number | null
  location: string | null
  trainerId: number | null
  moduleIds: Array<number> | null
}

/** backend/src/BrewForge.Application/MasterData/SettingsService.cs */
export interface SettingDto {
  key: string
  value: string
  updatedAt: string
  updatedBy: number | null
}

/** backend/src/BrewForge.Application/MasterData/SettingsService.cs */
export interface SettingRequest {
  value: string | null
}

/** backend/src/BrewForge.Application/Training/SkillService.cs */
export interface SkillDto {
  courseId: number
  courseTitle: string
  recipeVersionId: number | null
  status: SkillStatus
  certificateId: number | null
  issuedAt: string | null
}

export const SkillStatusValues = ["CERTIFIED","NEEDS_RECERT","TRAINING","NOT_CERTIFIED"] as const
export type SkillStatus = typeof SkillStatusValues[number]

/** backend/src/BrewForge.Application/Training/AssignmentService.cs */
export interface SkippedAssignment {
  userId: number
  reason: string
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface StepChangeDto {
  kind: StepChangeKind
  before: StepDto | null
  after: StepDto | null
  changedFields: Array<string>
  ingredientChanges: Array<IngredientChangeDto>
}

export const StepChangeKindValues = ["UNCHANGED","CHANGED","ADDED","REMOVED"] as const
export type StepChangeKind = typeof StepChangeKindValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeReleaseService.cs */
export interface StepDecisionRequest {
  stepId: number | null
  action: ReviewAction | null
  editedText: string | null
  comment: string | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface StepDependencyDto {
  stepId: number
  stepOrder: number
  type: DependencyType
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface StepDependencyRequest {
  stepOrder: number | null
  stepId: number | null
  type: DependencyType | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface StepDto {
  id: number
  stepOrder: number
  actionText: string
  equipmentClass: string | null
  techniqueGate: string | null
  durationSeconds: number | null
  ingredients: Array<StepIngredientDto>
  dependsOn: Array<StepDependencyDto>
  temperatureC: number | null
  pressureBar: number | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface StepIngredientDto {
  ingredientId: number
  ingredientCode: string | null
  ingredientName: string | null
  quantity: number
  unit: string
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface StepIngredientReference {
  ingredientCode: string
  name: string
  quantity: number
  unit: string
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface StepIngredientRequest {
  ingredientId: number | null
  ingredientCode: string | null
  quantity: number | null
  unit: string | null
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface StepReference {
  stepOrder: number
  actionText: string
  equipmentClass: string | null
  techniqueGate: string | null
  durationSeconds: number | null
  ingredients: Array<StepIngredientReference>
  dependsOnSteps: Array<number>
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface StepRequest {
  stepOrder: number | null
  actionText: string | null
  equipmentClass: string | null
  techniqueGate: string | null
  durationSeconds: number | null
  ingredients: Array<StepIngredientRequest> | null
  dependsOn: Array<StepDependencyRequest> | null
  temperatureC: number | null
  pressureBar: number | null
}

/** backend/src/BrewForge.Application/Inventory/StockService.cs */
export interface StockCountRequest {
  ingredientId: number | null
  quantity: number | null
  unit: string | null
  countedOn: string | null
}

/** backend/src/BrewForge.Domain/Inventory/BranchInventory.cs */
export interface StockEntry {
  id: number
  branchId: number
  ingredientId: number
  lotId: number | null
  salesRecordId: number | null
  quantity: number
  reason: string
  reference: string
  reversesId: number | null
  recordedBy: number
  createdAt: string
  businessDate: string
}

/** backend/src/BrewForge.Application/Inventory/StockService.cs */
export interface StockLossLineDto {
  ingredientId: number
  ingredientCode: string
  unit: string
  openingStock: number
  received: number
  closingStock: number
  actualUsed: number
  theoreticalUsed: number
  loss: number
  variancePct: number | null
  flagged: boolean
  openingCountedOn: string
  closingCountedOn: string
  workshopUsed: number
  declaredWaste: number
  transferIn: number
  transferOut: number
}

/** backend/src/BrewForge.Application/Inventory/StockService.cs */
export interface StockLossReportDto {
  branchId: number
  branchCode: string | null
  from: string
  to: string
  varianceThresholdPct: number
  lines: Array<StockLossLineDto>
}

/** backend/src/BrewForge.Domain/Inventory/BranchInventory.cs */
export interface StockLot {
  id: number
  branchId: number
  ingredientId: number
  lotCode: string
  expiresOn: string | null
  receivedOn: string
  location: string
  quantity: number
  createdBy: number
  updatedAt: string
}

/** backend/src/BrewForge.Application/Inventory/StockService.cs */
export interface StockMovementDto {
  id: number
  branchId: number
  ingredientId: number
  ingredientCode: string
  quantity: number
  unit: string
  date: string
}

/** backend/src/BrewForge.Application/Inventory/StockService.cs */
export interface StockReceiptRequest {
  ingredientId: number | null
  quantity: number | null
  unit: string | null
  receivedOn: string | null
}

/** backend/src/BrewForge.Domain/Inventory/BranchInventory.cs */
export interface StockTransfer {
  id: number
  sourceBranchId: number
  destinationBranchId: number
  lotId: number
  quantity: number
  received: number | null
  status: string
  reason: string
  recordedBy: number
  confirmedBy: number | null
  createdAt: string
}

/** backend/src/BrewForge.Infrastructure/Persistence/SystemInfoReader.cs */
export interface SystemInfoDto {
  application: string
  version: string
  commit: string | null
  environment: string
  startedAt: string
  database: SchemaInfoDto
  ready: boolean
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface TechniqueGateReference {
  stepOrder: number
  actionText: string
  techniqueGate: string | null
}

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface TraceAiDraftDto {
  id: number
  modelName: string
  schemaValid: boolean
  createdAt: string
  promptText: string
}

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface TraceBranchDto {
  branchId: number
  branchCode: string | null
  status: LaunchStatus
  liveSince: string | null
  certifiedCount: number
  coverageMet: boolean
}

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface TraceCertificateDto {
  id: number
  userId: number
  username: string | null
  fullName: string | null
  branchId: number | null
  branchCode: string | null
  courseId: number
  status: CertificateStatus
  issuedAt: string
}

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface TraceCheckDto {
  checkType: CheckType
  passed: boolean
  violations: number
  runAt: string
}

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface TraceCourseDto {
  id: number
  title: string
  courseType: CourseType
  state: CourseState
  createdBy: PersonDto | null
  approvedBy: PersonDto | null
  publishedAt: string | null
}

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface TraceVersionDto {
  id: number
  recipeId: number
  recipeCode: string
  recipeName: string
  origin: RecipeOrigin
  versionNo: number
  state: VersionState
  contentHash: string | null
  author: PersonDto | null
  approver: PersonDto | null
  releasedAt: string | null
  supersededAt: string | null
}

/** backend/src/BrewForge.Domain/Training/TrainerQualification.cs */
export interface TrainerExpertAssignment {
  id: number
  roundId: number
  expertId: number
  scope: string
  rationale: string
  approvedBy: number
  approvedAt: string
  revokedBy: number | null
  revokedAt: string | null
  revocationReason: string | null
}

/** backend/src/BrewForge.Application/Courses/CourseService.cs */
export interface TrainerOptionDto {
  id: number
  fullName: string
  branchId: number | null
  eligible: boolean
  reason: string | null
}

/** backend/src/BrewForge.Domain/Training/TrainerQualification.cs */
export interface TrainerQualificationAttendance {
  id: number
  sessionId: number
  candidateId: number
  present: boolean
  note: string
  markedBy: number
  markedAt: string
}

/** backend/src/BrewForge.Domain/Training/TrainerQualification.cs */
export interface TrainerQualificationCandidate {
  id: number
  roundId: number
  userId: number
  enrollmentId: number
  cycleStartedAt: string
}

/** backend/src/BrewForge.Domain/Training/TrainerQualification.cs */
export interface TrainerQualificationEvaluation {
  id: number
  candidateId: number
  expertAssignmentId: number
  part: string
  practicalVideoId: number
  marksJson: string
  comment: string
  passed: boolean
  evaluatedBy: number
  evaluatedAt: string
  submissionKey: string
  practicalEvaluationId: number | null
}

/** backend/src/BrewForge.Domain/Training/TrainerQualification.cs */
export interface TrainerQualificationRound {
  id: number
  courseId: number
  recipeVersionId: number
  name: string
  state: string
  performanceChecklistJson: string
  teachingChecklistJson: string
  createdBy: number
  createdAt: string
  approvedBy: number | null
  approvedAt: string | null
  approvalReason: string | null
}

/** backend/src/BrewForge.Domain/Training/TrainerQualification.cs */
export interface TrainerQualificationSession {
  id: number
  roundId: number
  expertAssignmentId: number
  startsAt: string
  endsAt: string
  location: string
  createdBy: number
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface TrainingClassDto {
  id: number
  courseId: number
  branchId: number
  name: string
  startDate: string
  endDate: string
  openedBy: number
  state: ClassState
  enrolledCount: number
  sessions: Array<TrainingSessionDto>
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface TrainingClassRequest {
  courseId: number | null
  branchId: number | null
  name: string | null
  startDate: string | null
  endDate: string | null
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface TrainingNeedDto {
  userId: number
  username: string
  fullName: string
  branchId: number | null
  courseId: number
  courseTitle: string
  courseType: CourseType
  reason: string
  regulationId: number | null
  dueDays: number
  prerequisiteType: CourseType | null
  enrollmentState: EnrollmentState | null
}

/** backend/src/BrewForge.Application/Training/TrainingPolicyReconciliationService.cs */
export interface TrainingPolicyCorrectionResultDto {
  enrollmentId: number
  applied: boolean
  transitionExceptionRecorded: boolean
  provenance: string
  reconciliationStatus: string
  message: string
  current: PolicyRulesView
  reconstructed: PolicyRulesView | null
  dueDate: string | null
  rightsImpact: PolicyRightsImpact
  sourceAuditIds: Array<number>
}

/** backend/src/BrewForge.Application/Training/TrainingPolicyReconciliationService.cs */
export interface TrainingPolicyCycleHistoryDto {
  cycleStartedAt: string | null
  resetAt: string | null
  active: boolean
  snapshotAvailable: boolean
  calendarTimeZone: string | null
  provenance: string | null
  reconciliationStatus: string | null
  effective: PolicyRulesView | null
  reconstructed: PolicyRulesView | null
  exceptionReason: string | null
  approvedBy: number | null
  approvedAt: string | null
  sourceAuditIds: Array<number>
  message: string
}

/** backend/src/BrewForge.Application/Training/TrainingPolicyReconciliationService.cs */
export interface TrainingPolicyCycleHistoryPageDto {
  items: Array<TrainingPolicyCycleHistoryDto>
  page: number
  size: number
  total: number
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface TrainingPolicyDto {
  assignedOn: string
  timeZone: string
  regulationId: number | null
  dueDays: number
  maxRetakes: number
  minAttendancePct: number
  dueExclusiveAt: string | null
  provenance: string
  reconciliationStatus: string
  effectiveMaxRetakes: number
  effectiveMinAttendancePct: number
  transitionException: TrainingPolicyTransitionDto | null
}

/** backend/src/BrewForge.Application/Training/TrainingPolicyReconciliationService.cs */
export interface TrainingPolicyReconciliationPreviewDto {
  enrollmentId: number
  evidenceComplete: boolean
  provenance: string
  reconciliationStatus: string
  previewHash: string | null
  previewedAt: string
  current: PolicyRulesView
  reconstructed: PolicyRulesView | null
  dueDate: string | null
  sourceAuditIds: Array<number>
  evidenceGaps: Array<string>
  rightsImpact: PolicyRightsImpact | null
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface TrainingPolicyTransitionDto {
  cycleStartedAt: string
  reconstructedDueDays: number
  reconstructedMaxRetakes: number
  reconstructedMinAttendancePct: number
  reason: string
  sourceAuditIds: Array<number>
  approvedBy: number
  approvedAt: string
}

/** backend/src/BrewForge.Application/Dashboards/DashboardService.cs */
export interface TrainingProgressRowDto {
  branchId: number | null
  branchCode: string | null
  courseId: number
  courseTitle: string
  recipeVersionId: number | null
  assigned: number
  inProgress: number
  eligible: number
  passed: number
  locked: number
  overdue: number
  certifiedValid: number
  needsRecertification: number
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface TrainingRegulationDto {
  id: number
  courseType: CourseType
  mandatoryForRole: RoleName | null
  prerequisiteType: CourseType | null
  dueDays: number
  maxRetakes: number
  minAttendancePct: number
  effectiveFrom: string
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface TrainingRegulationRequest {
  courseType: CourseType | null
  mandatoryForRole: RoleName | null
  prerequisiteType: CourseType | null
  dueDays: number | null
  maxRetakes: number | null
  minAttendancePct: number | null
  effectiveFrom: string | null
}

/** backend/src/BrewForge.Application/Training/TrainingDtos.cs */
export interface TrainingSessionDto {
  id: number
  trainingClassId: number
  sessionNo: number
  scheduledDate: string
  startTime: string
  durationMinutes: number
  location: string | null
  trainerId: number
  moduleIds: Array<number>
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface TransferReceiveRequest {
  quantity: number
  reason: string
  commandKey: string
}

/** backend/src/BrewForge.Application/Inventory/BranchInventoryService.cs */
export interface TransferRequest {
  destinationBranchId: number
  quantity: number
  reason: string
  commandKey: string
}

/** backend/src/BrewForge.Application/Notifications/NotificationService.cs */
export interface UnreadCountDto {
  count: number
}

/** backend/src/BrewForge.Application/Courses/CourseDtos.cs */
export interface UpdateModuleRequest {
  durationMinutes: number | null
}

/** backend/src/BrewForge.Application/Users/UserService.cs */
export interface UpdateUserRequest {
  username: string | null
  email: string | null
  password: string | null
  fullName: string | null
  role: RoleName | null
  branchId: number | null
  status: UserStatus | null
}

/** backend/src/BrewForge.Application/Users/UserService.cs */
export interface UserDto {
  id: number
  username: string
  email: string
  fullName: string
  role: RoleName
  branchId: number | null
  status: UserStatus
  createdAt: string
}

/** backend/src/BrewForge.Application/Users/UserService.cs */
export interface UserLookupDto {
  id: number
  username: string
  fullName: string
  role: RoleName
  branchId: number | null
  branchName: string | null
  active: boolean
}

export const UserStatusValues = ["ACTIVE","INACTIVE"] as const
export type UserStatus = typeof UserStatusValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface ValidationResultDto {
  versionId: number
  passed: boolean
  runAt: string
  checks: Array<CheckDto>
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface VariantDto {
  id: number
  code: string
  name: string
  scale: number
  ingredients: Array<VariantIngredientDto>
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface VariantIngredientDto {
  ingredientId: number
  ingredientCode: string | null
  ingredientName: string | null
  scale: number
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface VariantIngredientRequest {
  ingredientId: number | null
  ingredientCode: string | null
  scale: number | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface VariantRequest {
  code: string | null
  name: string | null
  scale: number | null
  ingredients: Array<VariantIngredientRequest> | null
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface VariantsRequest {
  variants: Array<VariantRequest> | null
}

export const VerdictValues = ["PASS","FAIL","INCOMPLETE"] as const
export type Verdict = typeof VerdictValues[number]

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface VersionRefDto {
  id: number
  versionNo: number
  state: VersionState
}

export const VersionStateValues = ["DRAFT","VALIDATED","REJECTED","RELEASED","SUPERSEDED"] as const
export type VersionState = typeof VersionStateValues[number]

/** backend/src/BrewForge.Application/Audit/AuditService.cs */
export interface VersionTraceDto {
  entityType: string
  entityId: number
  version: TraceVersionDto
  validation: Array<TraceCheckDto>
  aiDrafts: Array<TraceAiDraftDto>
  courses: Array<TraceCourseDto>
  certifiedStaff: Array<TraceCertificateDto>
  branches: Array<TraceBranchDto>
  cupsSold: number
  events: Array<AuditEntryDto>
}

/** backend/src/BrewForge.Application/Recipes/RecipeDtos.cs */
export interface ViolationDto {
  stepId: number | null
  stepOrder: number | null
  rule: string
  code: string | null
  message: string
  expected: string
  actual: string
  variant: string | null
}

/** backend/src/BrewForge.Domain/Launch/PilotEvaluation.cs */
export interface WeekResult {
  week: number
  from: string
  to: string
  cups: number
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopAssignRequest {
  trainerId: number
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopCourseOption {
  id: number
  title: string
  state: CourseState
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopGateDto {
  eligible: boolean
  items: Array<WorkshopGateItem>
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopGateItem {
  requirementId: number
  name: string
  met: boolean
  message: string
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopMarkRequest {
  attendance: string
  skills: Record<string, boolean> | null
  reason: string
}

/** backend/src/BrewForge.Domain/Training/Workshop.cs */
export interface WorkshopParticipant {
  cycleStartedAt: string
  id: number
  sessionId: number
  enrollmentId: number
  attendance: string | null
  skillsJson: string | null
  reason: string | null
  confirmedBy: number | null
  updatedAt: string | null
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopParticipantView {
  participant: WorkshopParticipant
  fullName: string
  userId: number
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopReplyRequest {
  accept: boolean
  reason: string
}

/** backend/src/BrewForge.Domain/Training/Workshop.cs */
export interface WorkshopRequirement {
  id: number
  courseId: number
  recipeVersionId: number | null
  name: string
  skill: string
  durationMinutes: number
  mandatory: boolean
  passCriteria: string
  criticalSkillsJson: string
  preparationModuleIdsJson: string
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopRequirementRequest {
  name: string
  skill: string
  durationMinutes: number
  mandatory: boolean
  passCriteria: string
  criticalSkills: Array<string>
  preparationModuleIds: Array<number> | null
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopRosterRequest {
  enrollmentIds: Array<number>
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopSchedulingRequest {
  branchId: number
  reason: string
}

/** backend/src/BrewForge.Domain/Training/Workshop.cs */
export interface WorkshopSession {
  id: number
  requirementId: number
  courseId: number
  recipeVersionId: number | null
  branchId: number
  startsAt: string | null
  endsAt: string | null
  timeZone: string
  room: string
  address: string
  capacity: number
  trainerId: number | null
  state: string
  equipmentClass: string | null
  assetId: number | null
  reason: string
  createdBy: number
  updatedAt: string
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopSessionRequest {
  requirementId: number
  branchId: number
  startsAt: string | null
  endsAt: string | null
  timeZone: string
  room: string
  address: string
  capacity: number
  draft: boolean
  equipmentClass: string | null
  assetId: number | null
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopSessionView {
  session: WorkshopSession
  requirement: WorkshopRequirement
  branchName: string
  trainerName: string | null
  participants: Array<WorkshopParticipantView>
  equipmentWarnings: Array<string>
}

/** backend/src/BrewForge.Application/Training/WorkshopService.cs */
export interface WorkshopUsageRequest {
  ingredientId: number
  quantity: number
  reason: string
}

export type LessonReference = OverviewReference | IngredientsReference | EquipmentListReference | StepReference | TechniqueGateReference | null

export interface EndpointContracts {
  'ImpactAnalysis.Analyze': { request: ImpactRequest; response: ImpactAnalysisDto; params: Record<string, never>; query: Record<string, never> }
  'ImpactAnalysis.Get': { request: never; response: ImpactAnalysisDto; params: {runId: string;}; query: Record<string, never> }
  'ImpactAnalysis.Commit': { request: never; response: ImpactAnalysisDto; params: {runId: string;}; query: Record<string, never> }
  'AuditLog.List': { request: never; response: PagedResult<AuditEntryDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;entityType?: string | null;entityId?: number | null;action?: string | null;userId?: number | null;branchId?: number | null;from?: string | null;to?: string | null;} }
  'AuditLog.Trace': { request: never; response: VersionTraceDto; params: {entityType: string;entityId: number;}; query: Record<string, never> }
  'Reports.Compliance': { request: never; response: Blob; params: Record<string, never>; query: {format?: string | null;from?: string | null;to?: string | null;branchId?: number | null;courseId?: number | null;recipeVersionId?: number | null;} }
  'Auth.Login': { request: LoginRequest; response: LoginResponse; params: Record<string, never>; query: Record<string, never> }
  'Auth.Refresh': { request: RefreshRequest; response: LoginResponse; params: Record<string, never>; query: Record<string, never> }
  'Auth.Logout': { request: RefreshRequest; response: Blob; params: Record<string, never>; query: Record<string, never> }
  'Auth.Me': { request: never; response: MeResponse; params: Record<string, never>; query: Record<string, never> }
  'Auth.UpdateMe': { request: OwnAccountRequest; response: MeResponse; params: Record<string, never>; query: Record<string, never> }
  'Branches.List': { request: never; response: PagedResult<BranchDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;status?: string | null;} }
  'Branches.Get': { request: never; response: BranchDto; params: {id: number;}; query: Record<string, never> }
  'Branches.Create': { request: BranchRequest; response: BranchDto; params: Record<string, never>; query: Record<string, never> }
  'Branches.Update': { request: BranchRequest; response: BranchDto; params: {id: number;}; query: Record<string, never> }
  'Branches.Deactivate': { request: never; response: BranchDto; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.Read': { request: never; response: InventoryView; params: Record<string, never>; query: {branchId?: number | null;} }
  'BranchInventory.Receive': { request: LotReceiptRequest; response: number; params: Record<string, never>; query: Record<string, never> }
  'BranchInventory.Replenish': { request: LotMoveRequest; response: number; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.Waste': { request: LotMoveRequest; response: number; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.Reconcile': { request: LotReconcileRequest; response: number; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.TransferAsset': { request: AssetTransferRequest; response: number; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.Count': { request: LotMoveRequest; response: number; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.Transfer': { request: TransferRequest; response: number; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.ReceiveTransfer': { request: TransferReceiveRequest; response: number; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.Asset': { request: AssetRequest; response: BranchAsset; params: Record<string, never>; query: Record<string, never> }
  'BranchInventory.AssetState': { request: AssetStateRequest; response: BranchAsset; params: {id: number;}; query: Record<string, never> }
  'BranchInventory.Hold': { request: HoldRequest; response: ServiceHold; params: Record<string, never>; query: Record<string, never> }
  'Products.List': { request: never; response: PagedResult<ProductDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;categoryId?: number | null;status?: string | null;} }
  'Products.Get': { request: never; response: ProductDto; params: {id: number;}; query: Record<string, never> }
  'Products.Create': { request: ProductRequest; response: ProductDto; params: Record<string, never>; query: Record<string, never> }
  'Products.Update': { request: ProductRequest; response: ProductDto; params: {id: number;}; query: Record<string, never> }
  'Products.Deactivate': { request: never; response: ProductDto; params: {id: number;}; query: Record<string, never> }
  'QuestionBank.List': { request: never; response: PagedResult<QuestionBankDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;courseId?: number | null;recipeVersionId?: number | null;questionType?: string | null;} }
  'QuestionBank.Get': { request: never; response: QuestionBankDto; params: {id: number;}; query: Record<string, never> }
  'QuestionBank.Create': { request: QuestionBankRequest; response: QuestionBankDto; params: Record<string, never>; query: Record<string, never> }
  'QuestionBank.Update': { request: QuestionBankRequest; response: QuestionBankDto; params: {id: number;}; query: Record<string, never> }
  'QuestionBank.Delete': { request: never; response: Blob; params: {id: number;}; query: Record<string, never> }
  'QuestionBank.AddToCourse': { request: never; response: QuizQuestionDto; params: {id: number;courseId: number;}; query: Record<string, never> }
  'Assignments.List': { request: never; response: PagedResult<AssignmentDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;branchId?: number | null;courseId?: number | null;stage?: string | null;overdue?: boolean | null;} }
  'Assignments.Assign': { request: AssignmentRequest; response: AssignmentResultDto; params: Record<string, never>; query: Record<string, never> }
  'PracticalSchedules.List': { request: never; response: PagedResult<PracticalScheduleDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;status?: string | null;from?: string | null;to?: string | null;} }
  'PracticalSchedules.ForEnrollment': { request: never; response: Array<PracticalScheduleDto>; params: {id: number;}; query: Record<string, never> }
  'PracticalSchedules.Create': { request: PracticalScheduleRequest; response: PracticalScheduleDto; params: {id: number;}; query: Record<string, never> }
  'PracticalSchedules.Reschedule': { request: PracticalScheduleRequest; response: PracticalScheduleDto; params: {id: number;}; query: Record<string, never> }
  'PracticalSchedules.Cancel': { request: never; response: PracticalScheduleDto; params: {id: number;}; query: Record<string, never> }
  'PracticalSchedules.Complete': { request: never; response: PracticalScheduleDto; params: {id: number;}; query: Record<string, never> }
  'Skills.Mine': { request: never; response: Array<SkillDto>; params: Record<string, never>; query: Record<string, never> }
  'Skills.Employees': { request: never; response: Array<EmployeeSkillSummaryDto>; params: Record<string, never>; query: {branchId?: number | null;} }
  'Settings.List': { request: never; response: Array<SettingDto>; params: Record<string, never>; query: Record<string, never> }
  'Settings.Update': { request: SettingRequest; response: SettingDto; params: {key: string;}; query: Record<string, never> }
  'Categories.List': { request: never; response: PagedResult<CategoryDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;kind?: string | null;status?: string | null;} }
  'Categories.Get': { request: never; response: CategoryDto; params: {id: number;}; query: Record<string, never> }
  'Categories.Create': { request: CategoryRequest; response: CategoryDto; params: Record<string, never>; query: Record<string, never> }
  'Categories.Update': { request: CategoryRequest; response: CategoryDto; params: {id: number;}; query: Record<string, never> }
  'Categories.Deactivate': { request: never; response: CategoryDto; params: {id: number;}; query: Record<string, never> }
  'Certificates.Mine': { request: never; response: Array<CertificateDto>; params: Record<string, never>; query: Record<string, never> }
  'Certificates.Get': { request: never; response: CertificateDto; params: {id: number;}; query: Record<string, never> }
  'Dashboards.TrainingProgress': { request: never; response: Array<TrainingProgressRowDto>; params: Record<string, never>; query: {branchId?: number | null;courseId?: number | null;} }
  'Dashboards.BranchPerformance': { request: never; response: BranchPerformanceDto; params: Record<string, never>; query: {branchId?: number | null;recipeId?: number | null;from?: string | null;to?: string | null;} }
  'Dashboards.CourseEffectiveness': { request: never; response: Array<CourseEffectivenessDto>; params: Record<string, never>; query: {courseId?: number | null;} }
  'Courses.List': { request: never; response: PagedResult<CourseDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;state?: string | null;courseType?: string | null;recipeVersionId?: number | null;} }
  'Courses.Create': { request: CreateCourseRequest; response: CourseDetailDto; params: Record<string, never>; query: Record<string, never> }
  'Courses.Get': { request: never; response: CourseDetailDto; params: {id: number;}; query: Record<string, never> }
  'Courses.Modules': { request: never; response: Array<CourseModuleDto>; params: {id: number;}; query: Record<string, never> }
  'Courses.EligibleTrainers': { request: never; response: PagedResult<TrainerOptionDto>; params: {id: number;}; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;branchId?: number | null;} }
  'Courses.GetQuiz': { request: never; response: QuizDto; params: {id: number;}; query: Record<string, never> }
  'Courses.UpdateQuiz': { request: QuizRequest; response: QuizDto; params: {id: number;}; query: Record<string, never> }
  'Courses.ListQuestions': { request: never; response: Array<QuizQuestionDto>; params: {id: number;}; query: Record<string, never> }
  'Courses.AddQuestion': { request: QuizQuestionRequest; response: QuizQuestionDto; params: {id: number;}; query: Record<string, never> }
  'Courses.SetPracticalChecklist': { request: ChecklistRequest; response: Array<ChecklistItemDto>; params: {id: number;}; query: Record<string, never> }
  'Courses.Submit': { request: never; response: CourseDetailDto; params: {id: number;}; query: Record<string, never> }
  'Courses.Approve': { request: never; response: CourseDetailDto; params: {id: number;}; query: Record<string, never> }
  'Courses.Return': { request: ReturnCourseRequest; response: CourseDetailDto; params: {id: number;}; query: Record<string, never> }
  'Courses.ReturnHistory': { request: never; response: Array<CourseReturnHistoryDto>; params: {id: number;}; query: Record<string, never> }
  'Courses.Rebuild': { request: never; response: CourseDetailDto; params: {id: number;}; query: Record<string, never> }
  'CourseModules.Update': { request: UpdateModuleRequest; response: CourseModuleDto; params: {id: number;}; query: Record<string, never> }
  'CourseModules.Regenerate': { request: never; response: CourseModuleDto; params: {id: number;}; query: Record<string, never> }
  'CourseModules.ListLessons': { request: never; response: Array<LessonDto>; params: {id: number;}; query: Record<string, never> }
  'CourseModules.AddLesson': { request: LessonRequest; response: LessonDto; params: {id: number;}; query: Record<string, never> }
  'Lessons.Update': { request: LessonRequest; response: LessonDto; params: {id: number;}; query: Record<string, never> }
  'Lessons.Delete': { request: never; response: Blob; params: {id: number;}; query: Record<string, never> }
  'Lessons.AddMedia': { request: never; response: LessonMediaDto; params: {id: number;}; query: Record<string, never> }
  'LessonMedia.Get': { request: never; response: Blob; params: {id: number;}; query: Record<string, never> }
  'LessonMedia.Delete': { request: never; response: Blob; params: {id: number;}; query: Record<string, never> }
  'EquipmentClasses.List': { request: never; response: PagedResult<EquipmentClassDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;status?: string | null;} }
  'EquipmentClasses.Get': { request: never; response: EquipmentClassDto; params: {id: number;}; query: Record<string, never> }
  'EquipmentClasses.Create': { request: EquipmentClassRequest; response: EquipmentClassDto; params: Record<string, never>; query: Record<string, never> }
  'EquipmentClasses.Update': { request: EquipmentClassRequest; response: EquipmentClassDto; params: {id: number;}; query: Record<string, never> }
  'EquipmentClasses.Deactivate': { request: never; response: EquipmentClassDto; params: {id: number;}; query: Record<string, never> }
  'Ingredients.List': { request: never; response: PagedResult<IngredientDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;unit?: string | null;status?: string | null;} }
  'Ingredients.Get': { request: never; response: IngredientDto; params: {id: number;}; query: Record<string, never> }
  'Ingredients.Create': { request: IngredientRequest; response: IngredientDto; params: Record<string, never>; query: Record<string, never> }
  'Ingredients.Update': { request: IngredientRequest; response: IngredientDto; params: {id: number;}; query: Record<string, never> }
  'Ingredients.Deactivate': { request: never; response: IngredientDto; params: {id: number;}; query: Record<string, never> }
  'LearningPath.Mine': { request: never; response: LearningPathDto; params: Record<string, never>; query: Record<string, never> }
  'LearningPath.Get': { request: never; response: LearningPathDto; params: {userId: number;}; query: Record<string, never> }
  'LearningPath.Assign': { request: never; response: PathAssignmentDto; params: {userId: number;}; query: Record<string, never> }
  'LearningRequests.List': { request: never; response: Array<LearningRequestDto>; params: {id: number;}; query: Record<string, never> }
  'LearningRequests.Send': { request: LearningRequestCreateRequest; response: Blob; params: {id: number;}; query: Record<string, never> }
  'Notifications.PushConfig': { request: never; response: PushConfigDto; params: Record<string, never>; query: Record<string, never> }
  'Notifications.Inbox': { request: never; response: PagedResult<NotificationDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;unread?: boolean | null;} }
  'Notifications.UnreadCount': { request: never; response: UnreadCountDto; params: Record<string, never>; query: Record<string, never> }
  'Notifications.MarkRead': { request: never; response: NotificationDto; params: {id: number;}; query: Record<string, never> }
  'Notifications.MarkAllRead': { request: never; response: UnreadCountDto; params: Record<string, never>; query: Record<string, never> }
  'Notifications.Mine': { request: never; response: Array<PushSubscriptionDto>; params: Record<string, never>; query: Record<string, never> }
  'Notifications.Subscribe': { request: PushSubscriptionRequest; response: PushSubscriptionDto; params: Record<string, never>; query: Record<string, never> }
  'Notifications.Unsubscribe': { request: never; response: Blob; params: Record<string, never>; query: {endpoint?: string | null;} }
  'Pilots.Capabilities': { request: never; response: PilotCapabilitiesDto; params: Record<string, never>; query: Record<string, never> }
  'Pilots.List': { request: never; response: PagedResult<PilotDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;state?: string | null;recipeVersionId?: number | null;} }
  'Pilots.Create': { request: PilotRequest; response: PilotDto; params: Record<string, never>; query: Record<string, never> }
  'Pilots.Get': { request: never; response: PilotDto; params: {id: number;}; query: Record<string, never> }
  'Pilots.Update': { request: PilotRequest; response: PilotDto; params: {id: number;}; query: Record<string, never> }
  'Pilots.Readiness': { request: never; response: PilotReadinessDto; params: {id: number;}; query: Record<string, never> }
  'Pilots.Start': { request: never; response: PilotDto; params: {id: number;}; query: Record<string, never> }
  'Pilots.Cancel': { request: never; response: PilotDto; params: {id: number;}; query: Record<string, never> }
  'Pilots.GoLive': { request: never; response: PilotDto; params: {id: number;branchId: number;}; query: Record<string, never> }
  'Pilots.Evaluation': { request: never; response: PilotEvaluation; params: {id: number;}; query: Record<string, never> }
  'Pilots.Decide': { request: DecisionRequest; response: PilotDto; params: {id: number;}; query: Record<string, never> }
  'BranchLaunchStatus.List': { request: never; response: Array<BranchLaunchStatusDto>; params: Record<string, never>; query: {branchId?: number | null;recipeId?: number | null;status?: string | null;} }
  'BranchLaunchStatus.ConfirmReadiness': { request: never; response: BranchLaunchStatusDto; params: {id: number;}; query: Record<string, never> }
  'BranchLaunchStatus.Withdraw': { request: never; response: BranchLaunchStatusDto; params: {id: number;}; query: Record<string, never> }
  'BranchAudits.List': { request: never; response: PagedResult<BranchAuditDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;branchId?: number | null;recipeVersionId?: number | null;result?: string | null;from?: string | null;to?: string | null;} }
  'BranchAudits.Summary': { request: never; response: AuditSummaryDto; params: Record<string, never>; query: {from?: string | null;to?: string | null;} }
  'BranchAudits.UploadEvidence': { request: FormData; response: EvidenceDto; params: Record<string, never>; query: Record<string, never> }
  'BranchAudits.Evidence': { request: never; response: Blob; params: {key: string;}; query: Record<string, never> }
  'BranchAudits.Get': { request: never; response: BranchAuditDto; params: {id: number;}; query: Record<string, never> }
  'BranchAudits.Create': { request: BranchAuditRequest; response: BranchAuditDto; params: Record<string, never>; query: Record<string, never> }
  'CorrectiveActions.List': { request: never; response: PagedResult<CorrectiveActionDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;branchId?: number | null;status?: string | null;} }
  'CorrectiveActions.Get': { request: never; response: CorrectiveActionDto; params: {id: number;}; query: Record<string, never> }
  'CorrectiveActions.Start': { request: never; response: CorrectiveActionDto; params: {id: number;}; query: Record<string, never> }
  'CorrectiveActions.RetrainingOptions': { request: never; response: RetrainingOptionsDto; params: {id: number;}; query: Record<string, never> }
  'CorrectiveActions.AssignRetraining': { request: RetrainingRequest; response: RetrainingResultDto; params: {id: number;}; query: Record<string, never> }
  'CorrectiveActions.ExemptObligation': { request: ExemptObligationRequest; response: CorrectiveActionDto; params: {id: number;employeeId: number;}; query: Record<string, never> }
  'CorrectiveActions.Close': { request: CloseCorrectiveActionRequest; response: CorrectiveActionDto; params: {id: number;}; query: Record<string, never> }
  'RecipeFeedback.Choices': { request: never; response: Array<FeedbackChoiceDto>; params: Record<string, never>; query: Record<string, never> }
  'RecipeFeedback.Submit': { request: RecipeFeedbackRequest; response: RecipeFeedbackDto; params: {id: number;}; query: Record<string, never> }
  'RecipeFeedback.Summary': { request: never; response: RecipeFeedbackSummaryDto; params: {id: number;}; query: Record<string, never> }
  'RecipeFeedback.List': { request: never; response: PagedResult<RecipeFeedbackDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;recipeId?: number | null;state?: string | null;source?: string | null;category?: string | null;branchId?: number | null;mine?: boolean;} }
  'RecipeFeedback.Get': { request: never; response: RecipeFeedbackDto; params: {id: number;}; query: Record<string, never> }
  'RecipeFeedback.Accept': { request: FeedbackReviewRequest; response: RecipeFeedbackDto; params: {id: number;}; query: Record<string, never> }
  'RecipeFeedback.Reject': { request: FeedbackReviewRequest; response: RecipeFeedbackDto; params: {id: number;}; query: Record<string, never> }
  'RecipeFeedback.Address': { request: FeedbackAddressRequest; response: RecipeFeedbackDto; params: {id: number;}; query: Record<string, never> }
  'Recipes.List': { request: never; response: PagedResult<RecipeDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;category?: string | null;origin?: string | null;status?: string | null;} }
  'Recipes.Create': { request: CreateRecipeRequest; response: RecipeDto; params: Record<string, never>; query: Record<string, never> }
  'Recipes.ImportExisting': { request: ImportExistingRecipeRequest; response: ImportedRecipeDto; params: Record<string, never>; query: Record<string, never> }
  'Recipes.Get': { request: never; response: RecipeDto; params: {id: number;}; query: Record<string, never> }
  'Recipes.ListVersions': { request: never; response: Array<RecipeVersionSummaryDto>; params: {id: number;}; query: Record<string, never> }
  'Recipes.CreateVersion': { request: CreateVersionRequest; response: RecipeVersionDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Get': { request: never; response: RecipeVersionDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Diff': { request: never; response: RecipeVersionDiffDto; params: {id: number;}; query: {against?: number | null;} }
  'RecipeVersions.Update': { request: RecipeContentRequest; response: RecipeVersionDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.GenerateDraft': { request: GenerateDraftRequest; response: DraftResultDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.ReplaceVariants': { request: VariantsRequest; response: RecipeVersionDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Served': { request: never; response: ServedRecipeDto; params: {id: number;code: string;}; query: Record<string, never> }
  'RecipeVersions.ExtractDocument': { request: never; response: ExtractionResultDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Extraction': { request: never; response: ExtractionReportDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Validate': { request: never; response: ValidationResultDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Repair': { request: RepairRequest; response: DraftResultDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Submit': { request: never; response: ValidationResultDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Review': { request: ReviewRequest; response: ReviewResultDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Reviews': { request: never; response: Array<RecipeVersionReviewDto>; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Release': { request: never; response: ReleaseResultDto; params: {id: number;}; query: Record<string, never> }
  'RecipeVersions.Rollback': { request: never; response: RecipeVersionDto; params: {id: number;}; query: Record<string, never> }
  'Roles.List': { request: never; response: Array<RoleDto>; params: Record<string, never>; query: Record<string, never> }
  'Sales.List': { request: never; response: PagedResult<SalesRecordDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;branchId?: number | null;recipeId?: number | null;from?: string | null;to?: string | null;} }
  'Sales.Drinks': { request: never; response: Array<SellableDrinkDto>; params: Record<string, never>; query: {branchId?: number | null;tradingDate?: string | null;} }
  'Sales.Create': { request: SalesRecordRequest; response: SalesRecordDto; params: Record<string, never>; query: Record<string, never> }
  'Sales.Correct': { request: SalesCorrectionRequest; response: SalesRecordDto; params: {id: number;}; query: Record<string, never> }
  'Sales.Import': { request: FormData; response: PosImportResultDto; params: Record<string, never>; query: Record<string, never> }
  'Sales.ImportResult': { request: never; response: PosImportResultDto; params: {jobId: string;}; query: Record<string, never> }
  'Sales.Aggregate': { request: never; response: SalesAggregateDto; params: Record<string, never>; query: {recipeVersionId?: number | null;recipeId?: number | null;groupBy?: string | null;branchId?: number | null;from?: string | null;to?: string | null;controlRecipeId?: number | null;} }
  'Stock.Receive': { request: StockReceiptRequest; response: StockMovementDto; params: Record<string, never>; query: Record<string, never> }
  'Stock.Count': { request: StockCountRequest; response: StockMovementDto; params: Record<string, never>; query: Record<string, never> }
  'Stock.LossReport': { request: never; response: StockLossReportDto; params: Record<string, never>; query: {branchId?: number | null;from?: string | null;to?: string | null;} }
  'System.Info': { request: never; response: SystemInfoDto; params: Record<string, never>; query: Record<string, never> }
  'TrainerQualifications.Options': { request: never; response: QualificationOptions; params: Record<string, never>; query: Record<string, never> }
  'TrainerQualifications.List': { request: never; response: Array<TrainerQualificationRound>; params: Record<string, never>; query: Record<string, never> }
  'TrainerQualifications.Get': { request: never; response: QualificationRoundView; params: {id: number;}; query: Record<string, never> }
  'TrainerQualifications.Create': { request: QualificationCreateRequest; response: TrainerQualificationRound; params: Record<string, never>; query: Record<string, never> }
  'TrainerQualifications.Approve': { request: QualificationApprovalRequest; response: TrainerQualificationRound; params: {id: number;}; query: Record<string, never> }
  'TrainerQualifications.AssignExpert': { request: QualificationExpertRequest; response: boolean; params: {id: number;}; query: Record<string, never> }
  'TrainerQualifications.Revoke': { request: QualificationReasonRequest; response: boolean; params: {id: number;assignmentId: number;}; query: Record<string, never> }
  'TrainerQualifications.Session': { request: QualificationSessionRequest; response: TrainerQualificationSession; params: {id: number;}; query: Record<string, never> }
  'TrainerQualifications.Attendance': { request: QualificationAttendanceRequest; response: TrainerQualificationAttendance; params: {id: number;sessionId: number;candidateId: number;}; query: Record<string, never> }
  'TrainerQualifications.Upload': { request: FormData; response: PracticalVideoDto; params: {id: number;candidateId: number;}; query: Record<string, never> }
  'TrainerQualifications.Content': { request: never; response: Blob; params: {id: number;candidateId: number;videoId: number;}; query: Record<string, never> }
  'TrainerQualifications.Evaluate': { request: QualificationEvaluationRequest; response: TrainerQualificationEvaluation; params: {id: number;candidateId: number;}; query: Record<string, never> }
  'TrainingRegulations.List': { request: never; response: Array<TrainingRegulationDto>; params: Record<string, never>; query: Record<string, never> }
  'TrainingRegulations.Create': { request: TrainingRegulationRequest; response: TrainingRegulationDto; params: Record<string, never>; query: Record<string, never> }
  'TrainingRegulations.Update': { request: TrainingRegulationRequest; response: TrainingRegulationDto; params: {id: number;}; query: Record<string, never> }
  'TrainingNeeds.List': { request: never; response: Array<TrainingNeedDto>; params: Record<string, never>; query: {branchId?: number | null;courseId?: number | null;} }
  'TrainingClasses.List': { request: never; response: PagedResult<TrainingClassDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;state?: string | null;branchId?: number | null;courseId?: number | null;} }
  'TrainingClasses.Create': { request: TrainingClassRequest; response: TrainingClassDto; params: Record<string, never>; query: Record<string, never> }
  'TrainingClasses.Get': { request: never; response: TrainingClassDto; params: {id: number;}; query: Record<string, never> }
  'TrainingClasses.Update': { request: TrainingClassRequest; response: TrainingClassDto; params: {id: number;}; query: Record<string, never> }
  'TrainingClasses.AddSession': { request: SessionRequest; response: TrainingSessionDto; params: {id: number;}; query: Record<string, never> }
  'TrainingClasses.Open': { request: OpenClassRequest; response: OpenClassResultDto; params: {id: number;}; query: Record<string, never> }
  'TrainingClasses.Close': { request: never; response: TrainingClassDto; params: {id: number;}; query: Record<string, never> }
  'TrainingClasses.Cancel': { request: CancelClassRequest; response: TrainingClassDto; params: {id: number;}; query: Record<string, never> }
  'TrainingSessions.Update': { request: SessionRequest; response: TrainingSessionDto; params: {id: number;}; query: Record<string, never> }
  'TrainingSessions.Delete': { request: never; response: Blob; params: {id: number;}; query: Record<string, never> }
  'TrainingSessions.GetAttendance': { request: never; response: AttendanceSheetDto; params: {id: number;}; query: Record<string, never> }
  'TrainingSessions.RecordAttendance': { request: AttendanceRequest; response: AttendanceSheetDto; params: {id: number;}; query: Record<string, never> }
  'Enrollments.Mine': { request: never; response: Array<EnrollmentDto>; params: Record<string, never>; query: Record<string, never> }
  'Enrollments.Get': { request: never; response: EnrollmentDto; params: {id: number;}; query: Record<string, never> }
  'Enrollments.Modules': { request: never; response: Array<EnrollmentModuleDto>; params: {id: number;}; query: Record<string, never> }
  'Enrollments.CompleteModule': { request: never; response: EnrollmentDto; params: {id: number;moduleId: number;}; query: Record<string, never> }
  'Enrollments.CompleteLesson': { request: never; response: LessonCompletionDto; params: {id: number;lessonId: number;}; query: Record<string, never> }
  'Enrollments.Eligibility': { request: never; response: EligibilityDto; params: {id: number;}; query: Record<string, never> }
  'Enrollments.Quiz': { request: never; response: LearnerQuizDto; params: {id: number;}; query: Record<string, never> }
  'Enrollments.AttemptQuiz': { request: QuizAttemptRequest; response: QuizAttemptResultDto; params: {id: number;}; query: Record<string, never> }
  'Enrollments.QuizAttempts': { request: never; response: Array<QuizAttemptResultDto>; params: {id: number;}; query: Record<string, never> }
  'Enrollments.UploadPracticalVideo': { request: FormData; response: PracticalVideoDto; params: {id: number;}; query: Record<string, never> }
  'Enrollments.PracticalVideos': { request: never; response: Array<PracticalVideoDto>; params: {id: number;}; query: Record<string, never> }
  'Enrollments.PracticalVideoContent': { request: never; response: Blob; params: {id: number;}; query: Record<string, never> }
  'Enrollments.EvaluatePractical': { request: PracticalEvaluationRequest; response: PracticalEvaluationDto; params: {id: number;}; query: Record<string, never> }
  'Enrollments.Close': { request: never; response: EnrollmentDto; params: {id: number;}; query: Record<string, never> }
  'Enrollments.Reset': { request: never; response: EnrollmentDto; params: {id: number;}; query: Record<string, never> }
  'TrainingPolicyReconciliation.Preview': { request: never; response: TrainingPolicyReconciliationPreviewDto; params: {id: number;}; query: Record<string, never> }
  'TrainingPolicyReconciliation.History': { request: never; response: TrainingPolicyCycleHistoryPageDto; params: {id: number;}; query: {page?: number | null;size?: number | null;sort?: string | null;} }
  'TrainingPolicyReconciliation.Approve': { request: ApproveTrainingPolicyCorrectionRequest; response: TrainingPolicyCorrectionResultDto; params: {id: number;}; query: Record<string, never> }
  'Users.List': { request: never; response: PagedResult<UserDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;role?: string | null;branchId?: number | null;status?: string | null;} }
  'Users.Get': { request: never; response: UserDto; params: {id: number;}; query: Record<string, never> }
  'Users.Create': { request: CreateUserRequest; response: UserDto; params: Record<string, never>; query: Record<string, never> }
  'Users.Update': { request: UpdateUserRequest; response: UserDto; params: {id: number;}; query: Record<string, never> }
  'Users.Deactivate': { request: never; response: UserDto; params: {id: number;}; query: Record<string, never> }
  'UserLookup.Lookup': { request: never; response: PagedResult<UserLookupDto>; params: Record<string, never>; query: {page?: number | null;size?: number | null;sort?: string | null;q?: string | null;role?: string | null;branchId?: number | null;includeInactive?: boolean;ids?: string | null;} }
  'Workshops.List': { request: never; response: Array<WorkshopSessionView>; params: Record<string, never>; query: Record<string, never> }
  'Workshops.RequestScheduling': { request: WorkshopSchedulingRequest; response: Blob; params: {courseId: number;}; query: Record<string, never> }
  'Workshops.Courses': { request: never; response: Array<WorkshopCourseOption>; params: Record<string, never>; query: Record<string, never> }
  'Workshops.Requirements': { request: never; response: Array<WorkshopRequirement>; params: {courseId: number;}; query: Record<string, never> }
  'Workshops.Requirement': { request: WorkshopRequirementRequest; response: WorkshopRequirement; params: {courseId: number;}; query: Record<string, never> }
  'Workshops.Create': { request: WorkshopSessionRequest; response: WorkshopSession; params: Record<string, never>; query: Record<string, never> }
  'Workshops.Reschedule': { request: WorkshopSessionRequest; response: WorkshopSession; params: {id: number;}; query: Record<string, never> }
  'Workshops.Participants': { request: WorkshopRosterRequest; response: Blob; params: {id: number;}; query: Record<string, never> }
  'Workshops.Assign': { request: WorkshopAssignRequest; response: Blob; params: {id: number;}; query: Record<string, never> }
  'Workshops.Reply': { request: WorkshopReplyRequest; response: Blob; params: {id: number;}; query: Record<string, never> }
  'Workshops.Cancel': { request: WorkshopReplyRequest; response: Blob; params: {id: number;}; query: Record<string, never> }
  'Workshops.Mark': { request: WorkshopMarkRequest; response: Blob; params: {id: number;enrollmentId: number;}; query: Record<string, never> }
  'Workshops.Gate': { request: never; response: WorkshopGateDto; params: {enrollmentId: number;}; query: Record<string, never> }
  'Workshops.Usage': { request: WorkshopUsageRequest; response: Blob; params: {id: number;}; query: Record<string, never> }
  'Workshops.Scope': { request: never; response: Blob; params: {trainerId: number;branchId: number;}; query: Record<string, never> }
}
export type Operation = keyof EndpointContracts
