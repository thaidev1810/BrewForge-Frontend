import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { NotFound, RouteError, LoginPage } from '@/components/common/RoutePages'
import { ROLES, type Role } from '@/features/auth/authTypes'
import { PublicRoute } from '@/features/auth/PublicRoute'
import { ProtectedRoute } from '@/features/auth/ProtectedRoute'
import { RoleBasedRoute } from '@/features/auth/RoleBasedRoute'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { RoleDashboard } from '@/components/common/RoleDashboard'
import { roleConfig } from '@/constants/roles'
import {
  LandingPage,
  UsersPage,
  BranchesPage,
  CategoriesPage,
  IngredientsPage,
  EquipmentPage,
  SettingsPage,
  AdminAuditLogsPage,
  ProductsPage,
  RecipesPage,
  RdManagerRecipesPage,
  PilotsPage,
  ImpactAnalysisPage,
  SalesAnalyticsPage,
  ComplianceAndTracePage,
  TrainerCoursesPage,
  QuestionBankPage,
  MediaLibraryPage,
  TrainingClassesPage,
  TrainerAssignmentsPage,
  PracticalAssessmentsPage,
  TrainerLearningPage,
  CourseApprovalsPage,
  TrainingRegulationsPage,
  EnrollmentGovernancePage,
  TrainingEffectivenessPage,
  BranchAuditsPage,
  CorrectiveActionsPage,
  AuditorCompliancePage,
  BranchStaffReadinessPage,
  BranchLaunchesPage,
  BranchSalesPage,
  BranchQualityPage,
  TraineeLearningPage,
  QuizPage,
  CertificatesPage,
  FinanceIntelligencePage,
  SensoryTwinPage,
  TrendsPage,
  ExamPage,
  ExamLiveRoomPage,
  TestLabPage,
  BranchInventoryPage,
  WorkshopsPage,
  RecipeFeedbackPage,
} from './lazyPages'

// Pages of each role beyond its dashboard. Paths are relative to the role's prefix.
const rolePages: Record<Role, RouteObject[]> = {
  ADMIN: [
    { path: 'users', element: <UsersPage /> },
    { path: 'branches', element: <BranchesPage /> },
    { path: 'categories', element: <CategoriesPage /> },
    { path: 'ingredients', element: <IngredientsPage /> },
    { path: 'equipment', element: <EquipmentPage /> },
    { path: 'settings', element: <SettingsPage /> },
    { path: 'audit-logs', element: <AdminAuditLogsPage /> },
    { path: 'trends', element: <TrendsPage /> },
    { path: 'test-lab', element: <TestLabPage /> },
    { path: 'finance-ai', element: <FinanceIntelligencePage /> },
    { path: 'sensory-lab', element: <SensoryTwinPage /> },
    { path: 'inventory', element: <BranchInventoryPage /> },
  ],
  RD_SPECIALIST: [
    { path: 'products', element: <ProductsPage /> },
    { path: 'recipes', element: <RecipesPage /> },
    { path: 'trends', element: <TrendsPage /> },
    { path: 'feedback', element: <RecipeFeedbackPage /> },
    { path: 'sensory-lab', element: <SensoryTwinPage /> },
  ],
  RD_MANAGER: [
    { path: 'recipes', element: <RdManagerRecipesPage /> },
    { path: 'trends', element: <TrendsPage /> },
    { path: 'feedback', element: <RecipeFeedbackPage /> },
    { path: 'pilots', element: <PilotsPage /> },
    { path: 'inventory', element: <BranchInventoryPage /> },
    { path: 'impact', element: <ImpactAnalysisPage /> },
    { path: 'analytics', element: <SalesAnalyticsPage /> },
    { path: 'finance-ai', element: <FinanceIntelligencePage /> },
    { path: 'sensory-lab', element: <SensoryTwinPage /> },
    { path: 'compliance', element: <ComplianceAndTracePage /> },
  ],
  TRAINER: [
    { path: 'courses', element: <TrainerCoursesPage /> },
    { path: 'media', element: <MediaLibraryPage /> },
    { path: 'question-bank', element: <QuestionBankPage /> },
    { path: 'classes', element: <TrainingClassesPage /> },
    { path: 'workshops', element: <WorkshopsPage /> },
    { path: 'assignments', element: <TrainerAssignmentsPage /> },
    { path: 'assessments', element: <PracticalAssessmentsPage /> },
    { path: 'my-learning', element: <TrainerLearningPage /> },
    { path: 'exam/:enrollmentId', element: <ExamPage /> },
    { path: 'exam-room', element: <ExamLiveRoomPage /> },
    { path: 'feedback', element: <RecipeFeedbackPage /> },
    { path: 'sensory-lab', element: <SensoryTwinPage /> },
  ],
  TRAINING_MANAGER: [
    { path: 'courses', element: <CourseApprovalsPage /> },
    { path: 'regulations', element: <TrainingRegulationsPage /> },
    { path: 'enrollments', element: <EnrollmentGovernancePage /> },
    { path: 'workshops', element: <WorkshopsPage /> },
    { path: 'effectiveness', element: <TrainingEffectivenessPage /> },
    { path: 'exam-room', element: <ExamLiveRoomPage /> },
  ],
  QUALITY_AUDITOR: [
    { path: 'audits', element: <BranchAuditsPage /> },
    { path: 'corrective-actions', element: <CorrectiveActionsPage /> },
    { path: 'compliance', element: <AuditorCompliancePage /> },
  ],
  BRANCH_MANAGER: [
    { path: 'readiness', element: <BranchStaffReadinessPage /> },
    { path: 'launches', element: <BranchLaunchesPage /> },
    { path: 'inventory', element: <BranchInventoryPage /> },
    { path: 'workshops', element: <WorkshopsPage /> },
    { path: 'feedback', element: <RecipeFeedbackPage /> },
    { path: 'sales', element: <BranchSalesPage /> },
    { path: 'finance-ai', element: <FinanceIntelligencePage /> },
    { path: 'quality', element: <BranchQualityPage /> },
  ],
  TRAINEE: [
    { path: 'learning', element: <TraineeLearningPage /> },
    { path: 'quiz/:enrollmentId', element: <QuizPage /> },
    { path: 'exam/:enrollmentId', element: <ExamPage /> },
    { path: 'workshops', element: <WorkshopsPage /> },
    { path: 'feedback', element: <RecipeFeedbackPage /> },
    { path: 'certificates', element: <CertificatesPage /> },
  ],
}

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <LandingPage /> },
      { element: <PublicRoute />, children: [{ path: '/login', element: <LoginPage /> }] },

      // Legacy backwards compatibility redirects for old barista / store-manager paths
      { path: '/barista/*', element: <Navigate to="/trainee/learning" replace /> },
      { path: '/store-manager/*', element: <Navigate to="/branch-manager/readiness" replace /> },

      {
        element: <ProtectedRoute />,
        children: ROLES.map((role) => ({
          path: roleConfig[role].prefix,
          element: <RoleBasedRoute allowedRoles={[role]} />,
          children: [
            {
              element: <DashboardLayout />,
              children: [
                { index: true, element: <Navigate to="dashboard" replace /> },
                { path: 'dashboard', element: <RoleDashboard role={role} /> },
                ...(rolePages[role] ?? []),
              ],
            },
          ],
        })),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
