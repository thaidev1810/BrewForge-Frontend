# Training live coverage — 18/11/2026

Run TRAINING_20261118. Operation status applies only to the named variants. Observed HTTP is not complete acceptance. Old run counts are excluded.

Final combined Playwright run: **17 wrappers, 16 PASS, 1 FAIL (fresh G-19), exit1**. Additional file33 mixed-outcome wrapper PASS; file32 unreachable-video retest PASS (same wrapper, not added twice). Across these selected runs: **18 unique wrappers, 17 PASS, 1 FAIL**. File26 initial captures and file28 technical diagnostic are separate, not extra business workflows. Eight role/viewport wrappers are not eight complete business lifecycles.

## Named current cases

| Case | Status | Assertion/evidence |
| --- | --- | --- |
| LESSON-VIDEO-SAVED | PASS_LIVE_UI | Instructor URL saved via real PUT; F5 video decodes/play/pause/seek; synthetic public local media only |
| TRAINER-VIDEO-NO-AUTO-COMPLETE | PASS_LIVE_UI | Trainer learner plays synthetic lesson video; load/play does not mark any lesson read |
| TRAINER-CERT-INDUCTION | PASS_LIVE_API | Run-owned enrollment readback PASSED with VALID certificate assessed by independent trainer B; resume does not reassess |
| TRAINER-CERT-PRODUCT | PASS_LIVE_API | Run-owned enrollment readback PASSED with VALID certificate assessed by independent trainer B; resume does not reassess |
| TRAINER-EXACT-SOP-ELIGIBILITY | PASS_LIVE_API | After PRODUCT certification, live bound-course trainer directory marks trainer A eligible; no INDUCTION substitution |
| FRESH-G19 | FAIL | {"status":"FAIL","audit":7,"action":5,"closeStatus":200,"rule":"","persistedStatus":"CLOSED","newEnrollments":[],"issuedBeforeAction":true} |
| PILOT-CURRENT | PASS_LIVE_API | {"status":"PASS_LIVE_API","observedDate":"2026-11-18T09:24:07.926Z","pilot":1,"state":"ENDED","startDate":"2026-11-04","endDate":"2026-11-11","evaluation":{"coverageComplete":false,"overall":"INCOMPLETE"},"limitation":"Read/evaluation only; final decision not claimed"} |
| BULK-THREE | PASS_LIVE_UI | Three owned active learners selected via separate searches, one real bulk POST, exact three outcomes |
| BULK-DEDUP-F5 | PASS_LIVE_API | Repeat returns no new enrollments and exact existing user IDs; F5/list confirms one persisted enrollment each |
| BULK-EMPTY-WRONG-ROLE | PASS_LIVE_API | Empty named selection400; authenticated ADMIN403; persisted roster unchanged |
| TRAINER-BOUND-SESSION | PASS_LIVE_API | Certified A is persisted as bound-SOP session instructor; uncertified B409 BR-34 and no extra session. B can assess direct enrollment without this teaching certificate gate. |
| BULK-INACTIVE-WRONG-BRANCH | PASS_LIVE_API | Named batch with inactive or wrong-branch member400; eligible member gets no extra enrollment; count unchanged |
| BULK-WHOLE-BRANCH-SKIP | PASS_LIVE_UI | Intentional whole own branch confirms active count1, excludes inactive, PRODUCT skips missing induction, no enrollment side effect |
| BULK-WHOLE-BRANCH-VALID | PASS_LIVE_API | Owned branch INDUCTION result exactly one active learner; repeated call deduplicates and inactive remains excluded |
| MEDIA-NEGATIVES | PASS_LIVE_API | Generated edit409 BR-30; local Windows URL400; wrong-role403; lesson video file on image-only endpoint400; source title/URL retained |
| BULK-MIXED | PASS_LIVE_UI | Mixed request returned2new + existing user20; receipt separates outcomes; later F5/readback has exactly one enrollment per named person |
| MEDIA-UNREACHABLE-REPLACE | PASS_LIVE_UI | Own draft URL saves actual local404; F5 playback shows error; replacing with validURL persists after F5, plays, and clears previous source/error |
| TRAINER-ASSIGN-TRAINER | PASS_LIVE_API | Authenticated TRAINER also assigns named TRAINER through real operation; repeat returns existing user without duplicate |

The ignored checkpoint also retains two obsolete harness diagnostics (`failure`, `trainerFailure`). These were resolved by the final run: duplicate confirmation and quiz render timing. They are not silently counted as current business FAIL/PASS. Fresh G-19 stays FAIL.

## Main and auxiliary workflow inventory

| Capability | Current-round status | Scope / untested variants |
| --- | --- | --- |
| Auth/login/me/F5/deep link/wrong-role/logout | PASS_LIVE_UI | File13 eight roles; actual refresh failures/races PASS_ISOLATED in session suite, not live fault injection |
| Users/branch/catalog | PASS_LIVE_API | Owned account/branch create, inactive negative and directory; full catalog CRUD/settings changes NOT_RUN this round |
| SOP draft/validate/review/release/copy/rollback/version | NOT_RUN | Reused verified released SOP15; no new SOP mutation needed for training focus |
| Course authoring/quiz/review | PASS_LIVE_API | New INDUCTION authoring/submit/RD approval API_SETUP; URL save LIVE_UI; return/rebuild/question bank NOT_RUN |
| Named/whole-branch bulk | PASS_LIVE_UI | Three names, search preservation, duplicate, inactive/wrong branch, explicit branch skip; server paging exercised by isolated browser74, live page-turn stress NOT_RUN |
| Learning path | PASS_LIVE_API | Actual prerequisite graph read; assign-open mutation NOT_RUN; not equivalent to single-course bulk |
| Class/session | PASS_LIVE_API | Exact-SOP eligible A + session persisted, uncertified B denied; class open/attendance/cancel/close NOT_RUN this round |
| Quiz | PASS_LIVE_UI | Trainer own quiz; two early driver attempts scored0, third passed; intentional fail/retake/lock/reset/close workflow NOT_RUN this round |
| Practical/current cycle/certificate | PASS_LIVE_API | Independent B upload/evaluation + self403 + VALID exact SOP. Protected media LIVE_UI via08. New scheduling/reschedule/cancel NOT_RUN |
| Coverage/pilot/readiness/go-live/withdraw/decision | PASS_LIVE_API | Read current ENDED/evaluation/coverage; positive final decision BLOCKED_DATA; fresh go-live/withdraw NOT_RUN |
| Sales/POS CSV/XLSX/partial/replay/conflict | NOT_RUN | Read retained11cups only; no new import replay or overwrite this round |
| Audit/corrective/retraining | FAIL | Fresh audit7/action5 closed from pre-action pass: G-19. Evidence upload/valid retraining-close happy NOT_RUN this round |
| Impact empty/commit/replay/stale | NOT_RUN | No new impact write; avoid invalidating training source just to broaden count |
| Reports/export/inbox/account/push/stock | NOT_RUN | Selected dashboards/account/inbox metadata observed; not full behavior. No export, push subscription, LLM or stock writes |
| Lesson media | PASS_LIVE_UI | URL save/read/play/pause/seek; generated/wrong-role/file-type negative PASS_LIVE_API. Lesson video upload BLOCKED_BE; RECERTIFICATION live/captions/codec matrix NOT_RUN |

## All current source operations

Source registry: 191 operations. Complete acceptance is NOT_RUN unless a named case is linked below; even linked cases cover only the listed variants.

| Operation | Method/path | Roles | Body → response | Status / linked variants | Live HTTP observations only |
| --- | --- | --- | --- | --- | --- |
| ImpactAnalysis.Analyze | POST /api/v1/impact-analysis | RD_MANAGER | ImpactRequest → ImpactAnalysisDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| ImpactAnalysis.Get | GET /api/v1/impact-analysis/{runId} | RD_MANAGER | — → ImpactAnalysisDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| ImpactAnalysis.Commit | POST /api/v1/impact-analysis/{runId}/commit | RD_MANAGER | — → ImpactAnalysisDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| AuditLog.List | GET /api/v1/audit-log | QUALITY_AUDITOR, RD_MANAGER, ADMIN | — → PagedResult<AuditEntryDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| AuditLog.Trace | GET /api/v1/audit-log/trace/{entityType}/{entityId:long} | QUALITY_AUDITOR, RD_MANAGER | — → VersionTraceDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Reports.Compliance | GET /api/v1/reports/compliance | QUALITY_AUDITOR, RD_MANAGER | — → FileContentResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Auth.Login | POST /api/v1/auth/login |  | LoginRequest → LoginResponse | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Auth.Refresh | POST /api/v1/auth/refresh |  | RefreshRequest → LoginResponse | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Auth.Logout | POST /api/v1/auth/logout | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | RefreshRequest → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Auth.Me | GET /api/v1/auth/me | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → MeResponse | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Branches.List | GET /api/v1/branches | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → PagedResult<BranchDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Branches.Get | GET /api/v1/branches/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → BranchDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Branches.Create | POST /api/v1/branches | ADMIN | BranchRequest → BranchDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 201 |
| Branches.Update | PUT /api/v1/branches/{id:long} | ADMIN | BranchRequest → BranchDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Branches.Deactivate | POST /api/v1/branches/{id:long}/deactivate | ADMIN | — → BranchDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Products.List | GET /api/v1/products | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → PagedResult<ProductDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Products.Get | GET /api/v1/products/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → ProductDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Products.Create | POST /api/v1/products | RD_SPECIALIST | ProductRequest → ProductDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Products.Update | PUT /api/v1/products/{id:long} | RD_SPECIALIST | ProductRequest → ProductDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Products.Deactivate | POST /api/v1/products/{id:long}/deactivate | RD_SPECIALIST | — → ProductDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| QuestionBank.List | GET /api/v1/question-bank | TRAINER | — → PagedResult<QuestionBankDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| QuestionBank.Get | GET /api/v1/question-bank/{id:long} | TRAINER | — → QuestionBankDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| QuestionBank.Create | POST /api/v1/question-bank | TRAINER | QuestionBankRequest → QuestionBankDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| QuestionBank.Update | PUT /api/v1/question-bank/{id:long} | TRAINER | QuestionBankRequest → QuestionBankDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| QuestionBank.Delete | DELETE /api/v1/question-bank/{id:long} | TRAINER | — → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| QuestionBank.AddToCourse | POST /api/v1/question-bank/{id:long}/add-to-course/{courseId:long} | TRAINER | — → QuizQuestionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Assignments.List | GET /api/v1/assignments | TRAINER, TRAINING_MANAGER, BRANCH_MANAGER | — → PagedResult<AssignmentDto> | PASS_LIVE_API (listed variants): BULK-DEDUP-F5 | 200 |
| Assignments.Assign | POST /api/v1/assignments | TRAINER, TRAINING_MANAGER | AssignmentRequest → AssignmentResultDto | PASS_LIVE_API (listed variants): BULK-THREE/BULK-DEDUP-F5/BULK-WHOLE-BRANCH-SKIP/BULK-INACTIVE-WRONG-BRANCH | 201, 400, 403 |
| PracticalSchedules.List | GET /api/v1/practical-schedules | TRAINER | — → PagedResult<PracticalScheduleDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| PracticalSchedules.ForEnrollment | GET /api/v1/enrollments/{id:long}/practical-schedules | TRAINEE, TRAINER | — → IReadOnlyList<PracticalScheduleDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| PracticalSchedules.Create | POST /api/v1/enrollments/{id:long}/practical-schedules | TRAINER | PracticalScheduleRequest → PracticalScheduleDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| PracticalSchedules.Reschedule | PUT /api/v1/practical-schedules/{id:long} | TRAINER | PracticalScheduleRequest → PracticalScheduleDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| PracticalSchedules.Cancel | POST /api/v1/practical-schedules/{id:long}/cancel | TRAINER | — → PracticalScheduleDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| PracticalSchedules.Complete | POST /api/v1/practical-schedules/{id:long}/complete | TRAINER | — → PracticalScheduleDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Skills.Mine | GET /api/v1/me/skills | TRAINEE, TRAINER | — → IReadOnlyList<SkillDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Skills.Employees | GET /api/v1/dashboards/employees | BRANCH_MANAGER, TRAINER, TRAINING_MANAGER, ADMIN | — → IReadOnlyList<EmployeeSkillSummaryDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Settings.List | GET /api/v1/settings | ADMIN | — → IReadOnlyList<SettingDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Settings.Update | PUT /api/v1/settings/{key} | ADMIN | SettingRequest → SettingDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Categories.List | GET /api/v1/categories | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → PagedResult<CategoryDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Categories.Get | GET /api/v1/categories/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → CategoryDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Categories.Create | POST /api/v1/categories | ADMIN | CategoryRequest → CategoryDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Categories.Update | PUT /api/v1/categories/{id:long} | ADMIN | CategoryRequest → CategoryDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Categories.Deactivate | POST /api/v1/categories/{id:long}/deactivate | ADMIN | — → CategoryDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Certificates.Mine | GET /api/v1/me/certificates | TRAINEE, TRAINER | — → IReadOnlyList<CertificateDto> | PASS_LIVE_API (listed variants): TRAINER-CERT-PRODUCT | 200 |
| Certificates.Get | GET /api/v1/certificates/{id:long} | TRAINEE, TRAINER, QUALITY_AUDITOR | — → CertificateDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Dashboards.TrainingProgress | GET /api/v1/dashboards/training-progress | TRAINER, RD_MANAGER, BRANCH_MANAGER, QUALITY_AUDITOR | — → IReadOnlyList<TrainingProgressRowDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Dashboards.BranchPerformance | GET /api/v1/dashboards/branch-performance | RD_MANAGER, BRANCH_MANAGER, QUALITY_AUDITOR | — → BranchPerformanceDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Dashboards.CourseEffectiveness | GET /api/v1/dashboards/course-effectiveness | TRAINING_MANAGER, RD_MANAGER | — → IReadOnlyList<CourseEffectivenessDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Courses.List | GET /api/v1/courses | TRAINER, TRAINING_MANAGER, RD_MANAGER | — → PagedResult<CourseDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Courses.Create | POST /api/v1/courses | TRAINER | CreateCourseRequest → CourseDetailDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 201, 409 |
| Courses.Get | GET /api/v1/courses/{id:long} | TRAINER, TRAINING_MANAGER, RD_MANAGER | — → CourseDetailDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Courses.Modules | GET /api/v1/courses/{id:long}/modules | TRAINER, TRAINING_MANAGER, RD_MANAGER | — → IReadOnlyList<CourseModuleDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Courses.EligibleTrainers | GET /api/v1/courses/{id:long}/eligible-trainers | TRAINER, TRAINING_MANAGER | — → PagedResult<TrainerOptionDto> | PASS_LIVE_API (listed variants): TRAINER-EXACT-SOP-ELIGIBILITY | 200 |
| Courses.GetQuiz | GET /api/v1/courses/{id:long}/quiz | TRAINER | — → QuizDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Courses.UpdateQuiz | PUT /api/v1/courses/{id:long}/quiz | TRAINER | QuizRequest → QuizDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Courses.ListQuestions | GET /api/v1/courses/{id:long}/quiz/questions | TRAINER | — → IReadOnlyList<QuizQuestionDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Courses.AddQuestion | POST /api/v1/courses/{id:long}/quiz/questions | TRAINER | QuizQuestionRequest → QuizQuestionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 201 |
| Courses.SetPracticalChecklist | PUT /api/v1/courses/{id:long}/practical-checklist | TRAINER | ChecklistRequest → IReadOnlyList<ChecklistItemDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Courses.Submit | POST /api/v1/courses/{id:long}/submit | TRAINER | — → CourseDetailDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Courses.Approve | POST /api/v1/courses/{id:long}/approve | RD_MANAGER | — → CourseDetailDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Courses.Return | POST /api/v1/courses/{id:long}/return | RD_MANAGER | ReturnCourseRequest → CourseDetailDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Courses.Rebuild | POST /api/v1/courses/{id:long}/rebuild | TRAINER | — → CourseDetailDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| CourseModules.Update | PUT /api/v1/course-modules/{id:long} | TRAINER | UpdateModuleRequest → CourseModuleDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| CourseModules.Regenerate | POST /api/v1/course-modules/{id:long}/regenerate | TRAINER | — → CourseModuleDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| CourseModules.ListLessons | GET /api/v1/course-modules/{id:long}/lessons | TRAINER | — → IReadOnlyList<LessonDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| CourseModules.AddLesson | POST /api/v1/course-modules/{id:long}/lessons | TRAINER | LessonRequest → LessonDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 201 |
| Lessons.Update | PUT /api/v1/lessons/{id:long} | TRAINER | LessonRequest → LessonDto | PASS_LIVE_API (listed variants): LESSON-VIDEO-SAVED/MEDIA-NEGATIVES | 200, 409, 400, 403 |
| Lessons.Delete | DELETE /api/v1/lessons/{id:long} | TRAINER | — → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Lessons.AddMedia | POST /api/v1/lessons/{id:long}/media | TRAINER | — → LessonMediaDto | PASS_LIVE_API (listed variants): MEDIA-NEGATIVES (negative WebM only; image upload not rerun) | 400 |
| LessonMedia.Get | GET /api/v1/lesson-media/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| LessonMedia.Delete | DELETE /api/v1/lesson-media/{id:long} | TRAINER | — → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| EquipmentClasses.List | GET /api/v1/equipment-classes | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → PagedResult<EquipmentClassDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| EquipmentClasses.Get | GET /api/v1/equipment-classes/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → EquipmentClassDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| EquipmentClasses.Create | POST /api/v1/equipment-classes | ADMIN | EquipmentClassRequest → EquipmentClassDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| EquipmentClasses.Update | PUT /api/v1/equipment-classes/{id:long} | ADMIN | EquipmentClassRequest → EquipmentClassDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| EquipmentClasses.Deactivate | POST /api/v1/equipment-classes/{id:long}/deactivate | ADMIN | — → EquipmentClassDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Ingredients.List | GET /api/v1/ingredients | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → PagedResult<IngredientDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Ingredients.Get | GET /api/v1/ingredients/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → IngredientDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Ingredients.Create | POST /api/v1/ingredients | ADMIN | IngredientRequest → IngredientDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Ingredients.Update | PUT /api/v1/ingredients/{id:long} | ADMIN | IngredientRequest → IngredientDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Ingredients.Deactivate | POST /api/v1/ingredients/{id:long}/deactivate | ADMIN | — → IngredientDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| LearningPath.Mine | GET /api/v1/me/learning-path | TRAINEE, TRAINER | — → LearningPathDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| LearningPath.Get | GET /api/v1/learning-paths/{userId:long} | TRAINER, TRAINING_MANAGER | — → LearningPathDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| LearningPath.Assign | POST /api/v1/learning-paths/{userId:long}/assign | TRAINER, TRAINING_MANAGER | — → PathAssignmentDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Notifications.PushConfig | GET /api/v1/push/config | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → PushConfigDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Notifications.Inbox | GET /api/v1/me/notifications | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → PagedResult<NotificationDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Notifications.UnreadCount | GET /api/v1/me/notifications/unread-count | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → UnreadCountDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Notifications.MarkRead | POST /api/v1/me/notifications/{id:long}/read | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → NotificationDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Notifications.MarkAllRead | POST /api/v1/me/notifications/read-all | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → UnreadCountDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Notifications.Mine | GET /api/v1/me/push-subscriptions | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → IReadOnlyList<PushSubscriptionDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Notifications.Subscribe | POST /api/v1/me/push-subscriptions | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | PushSubscriptionRequest → PushSubscriptionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Notifications.Unsubscribe | DELETE /api/v1/me/push-subscriptions | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Pilots.List | GET /api/v1/pilots | RD_MANAGER | — → PagedResult<PilotDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Pilots.Create | POST /api/v1/pilots | RD_MANAGER | PilotRequest → PilotDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Pilots.Get | GET /api/v1/pilots/{id:long} | RD_MANAGER, BRANCH_MANAGER | — → PilotDto | PASS_LIVE_API (listed variants): PILOT-CURRENT | 200 |
| Pilots.Update | PUT /api/v1/pilots/{id:long} | RD_MANAGER | PilotRequest → PilotDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Pilots.Readiness | GET /api/v1/pilots/{id:long}/readiness | RD_MANAGER | — → PilotReadinessDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Pilots.Start | POST /api/v1/pilots/{id:long}/start | RD_MANAGER | — → PilotDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Pilots.Cancel | POST /api/v1/pilots/{id:long}/cancel | RD_MANAGER | — → PilotDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Pilots.GoLive | POST /api/v1/pilots/{id:long}/branches/{branchId:long}/go-live | RD_MANAGER | — → PilotDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Pilots.Evaluation | GET /api/v1/pilots/{id:long}/evaluation | RD_MANAGER | — → PilotEvaluation | PASS_LIVE_API (listed variants): PILOT-CURRENT; positive decision BLOCKED_DATA | 200 |
| Pilots.Decide | POST /api/v1/pilots/{id:long}/decision | RD_MANAGER | DecisionRequest → PilotDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| BranchLaunchStatus.List | GET /api/v1/branch-launch-status | RD_MANAGER, BRANCH_MANAGER | — → IReadOnlyList<BranchLaunchStatusDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| BranchLaunchStatus.Withdraw | POST /api/v1/branch-launch-status/{id:long}/withdraw | RD_MANAGER | — → BranchLaunchStatusDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| BranchAudits.List | GET /api/v1/branch-audits | QUALITY_AUDITOR, RD_MANAGER, ADMIN, BRANCH_MANAGER | — → PagedResult<BranchAuditDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| BranchAudits.Summary | GET /api/v1/branch-audits/summary | QUALITY_AUDITOR, RD_MANAGER, ADMIN | — → AuditSummaryDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| BranchAudits.UploadEvidence | POST /api/v1/branch-audits/evidence | QUALITY_AUDITOR | multipart file → EvidenceDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| BranchAudits.Evidence | GET /api/v1/branch-audits/evidence/{**key} | QUALITY_AUDITOR, RD_MANAGER, ADMIN, BRANCH_MANAGER | — → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| BranchAudits.Get | GET /api/v1/branch-audits/{id:long} | QUALITY_AUDITOR, RD_MANAGER, ADMIN, BRANCH_MANAGER | — → BranchAuditDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| BranchAudits.Create | POST /api/v1/branch-audits | QUALITY_AUDITOR | BranchAuditRequest → BranchAuditDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 201 |
| CorrectiveActions.List | GET /api/v1/corrective-actions | QUALITY_AUDITOR, RD_MANAGER, ADMIN, BRANCH_MANAGER | — → PagedResult<CorrectiveActionDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| CorrectiveActions.Get | GET /api/v1/corrective-actions/{id:long} | QUALITY_AUDITOR, RD_MANAGER, ADMIN, BRANCH_MANAGER | — → CorrectiveActionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| CorrectiveActions.Start | POST /api/v1/corrective-actions/{id:long}/start | QUALITY_AUDITOR, BRANCH_MANAGER | — → CorrectiveActionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| CorrectiveActions.RetrainingOptions | GET /api/v1/corrective-actions/{id:long}/retraining-options | QUALITY_AUDITOR | — → RetrainingOptionsDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| CorrectiveActions.AssignRetraining | POST /api/v1/corrective-actions/{id:long}/assign-retraining | QUALITY_AUDITOR | RetrainingRequest → RetrainingResultDto | PASS_LIVE_API (listed variants): FRESH-G19 (dedup observed; obligation FAIL) | 200 |
| CorrectiveActions.Close | POST /api/v1/corrective-actions/{id:long}/close | QUALITY_AUDITOR | CloseCorrectiveActionRequest → CorrectiveActionDto | FAIL: FRESH-G19 | 200 |
| RecipeFeedback.Submit | POST /api/v1/recipes/{id:long}/feedback | TRAINEE, TRAINER, BRANCH_MANAGER | RecipeFeedbackRequest → RecipeFeedbackDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeFeedback.Summary | GET /api/v1/recipes/{id:long}/feedback-summary | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → RecipeFeedbackSummaryDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeFeedback.List | GET /api/v1/recipe-feedback | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → PagedResult<RecipeFeedbackDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeFeedback.Get | GET /api/v1/recipe-feedback/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → RecipeFeedbackDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeFeedback.Accept | POST /api/v1/recipe-feedback/{id:long}/accept | RD_SPECIALIST, RD_MANAGER | FeedbackReviewRequest → RecipeFeedbackDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeFeedback.Reject | POST /api/v1/recipe-feedback/{id:long}/reject | RD_SPECIALIST, RD_MANAGER | FeedbackReviewRequest → RecipeFeedbackDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeFeedback.Address | POST /api/v1/recipe-feedback/{id:long}/address | RD_SPECIALIST, RD_MANAGER | FeedbackAddressRequest → RecipeFeedbackDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Recipes.List | GET /api/v1/recipes | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → PagedResult<RecipeDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Recipes.Create | POST /api/v1/recipes | RD_SPECIALIST | CreateRecipeRequest → RecipeDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Recipes.ImportExisting | POST /api/v1/recipes/import-existing | RD_SPECIALIST | ImportExistingRecipeRequest → ImportedRecipeDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Recipes.Get | GET /api/v1/recipes/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → RecipeDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Recipes.ListVersions | GET /api/v1/recipes/{id:long}/versions | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → IReadOnlyList<RecipeVersionSummaryDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Recipes.CreateVersion | POST /api/v1/recipes/{id:long}/versions | RD_SPECIALIST | CreateVersionRequest → RecipeVersionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Get | GET /api/v1/recipe-versions/{id:long} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → RecipeVersionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| RecipeVersions.Diff | GET /api/v1/recipe-versions/{id:long}/diff | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → RecipeVersionDiffDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Update | PUT /api/v1/recipe-versions/{id:long} | RD_SPECIALIST | RecipeContentRequest → RecipeVersionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.GenerateDraft | POST /api/v1/recipe-versions/{id:long}/generate-draft | RD_SPECIALIST | GenerateDraftRequest → DraftResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.ReplaceVariants | PUT /api/v1/recipe-versions/{id:long}/variants | RD_SPECIALIST | VariantsRequest → RecipeVersionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Served | GET /api/v1/recipe-versions/{id:long}/variants/{code} | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → ServedRecipeDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.ExtractDocument | POST /api/v1/recipe-versions/{id:long}/extract-document | RD_SPECIALIST | — → ExtractionResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Extraction | GET /api/v1/recipe-versions/{id:long}/extraction | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, QUALITY_AUDITOR, TRAINING_MANAGER | — → ExtractionReportDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Validate | POST /api/v1/recipe-versions/{id:long}/validate | RD_SPECIALIST, RD_MANAGER | — → ValidationResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Repair | POST /api/v1/recipe-versions/{id:long}/repair | RD_SPECIALIST | RepairRequest → DraftResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Submit | POST /api/v1/recipe-versions/{id:long}/submit | RD_SPECIALIST | — → ValidationResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Review | POST /api/v1/recipe-versions/{id:long}/review | RD_MANAGER | ReviewRequest → ReviewResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Release | POST /api/v1/recipe-versions/{id:long}/release | RD_MANAGER | — → ReleaseResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| RecipeVersions.Rollback | POST /api/v1/recipe-versions/{id:long}/rollback | RD_MANAGER | — → RecipeVersionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Roles.List | GET /api/v1/roles | ADMIN, RD_SPECIALIST, RD_MANAGER, TRAINER, TRAINEE, QUALITY_AUDITOR, BRANCH_MANAGER, TRAINING_MANAGER | — → IReadOnlyList<RoleDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Sales.List | GET /api/v1/sales | BRANCH_MANAGER, RD_MANAGER, QUALITY_AUDITOR | — → PagedResult<SalesRecordDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Sales.Drinks | GET /api/v1/sales/drinks | BRANCH_MANAGER | — → IReadOnlyList<SellableDrinkDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Sales.Create | POST /api/v1/sales | BRANCH_MANAGER | SalesRecordRequest → SalesRecordDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Sales.Correct | PUT /api/v1/sales/{id:long} | BRANCH_MANAGER | SalesCorrectionRequest → SalesRecordDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Sales.Import | POST /api/v1/sales/import | BRANCH_MANAGER | multipart file → PosImportResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Sales.ImportResult | GET /api/v1/sales/import/{jobId} | BRANCH_MANAGER | — → PosImportResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Sales.Aggregate | GET /api/v1/sales/aggregate | RD_MANAGER, TRAINING_MANAGER | — → SalesAggregateDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Stock.Receive | POST /api/v1/stock/receipts | BRANCH_MANAGER | StockReceiptRequest → StockMovementDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Stock.Count | POST /api/v1/stock/counts | BRANCH_MANAGER | StockCountRequest → StockMovementDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Stock.LossReport | GET /api/v1/stock/loss-report | BRANCH_MANAGER, RD_MANAGER, ADMIN | — → StockLossReportDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingRegulations.List | GET /api/v1/training-regulations | TRAINING_MANAGER, ADMIN | — → IReadOnlyList<TrainingRegulationDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingRegulations.Create | POST /api/v1/training-regulations | TRAINING_MANAGER | TrainingRegulationRequest → TrainingRegulationDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingRegulations.Update | PUT /api/v1/training-regulations/{id:long} | TRAINING_MANAGER | TrainingRegulationRequest → TrainingRegulationDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingNeeds.List | GET /api/v1/training-needs | TRAINER, TRAINING_MANAGER | — → IReadOnlyList<TrainingNeedDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingClasses.List | GET /api/v1/training-classes | TRAINER | — → PagedResult<TrainingClassDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingClasses.Create | POST /api/v1/training-classes | TRAINER | TrainingClassRequest → TrainingClassDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 201 |
| TrainingClasses.Get | GET /api/v1/training-classes/{id:long} | TRAINER | — → TrainingClassDto | PASS_LIVE_API (listed variants): TRAINER-BOUND-SESSION | 200 |
| TrainingClasses.Update | PUT /api/v1/training-classes/{id:long} | TRAINER | TrainingClassRequest → TrainingClassDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingClasses.AddSession | POST /api/v1/training-classes/{id:long}/sessions | TRAINER | SessionRequest → TrainingSessionDto | PASS_LIVE_API (listed variants): TRAINER-BOUND-SESSION | 201, 409 |
| TrainingClasses.Open | POST /api/v1/training-classes/{id:long}/open | TRAINER | OpenClassRequest → OpenClassResultDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingClasses.Close | POST /api/v1/training-classes/{id:long}/close | TRAINER | — → TrainingClassDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingClasses.Cancel | POST /api/v1/training-classes/{id:long}/cancel | TRAINER | CancelClassRequest → TrainingClassDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingSessions.Update | PUT /api/v1/training-sessions/{id:long} | TRAINER | SessionRequest → TrainingSessionDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingSessions.Delete | DELETE /api/v1/training-sessions/{id:long} | TRAINER | — → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingSessions.GetAttendance | GET /api/v1/training-sessions/{id:long}/attendance | TRAINER | — → AttendanceSheetDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| TrainingSessions.RecordAttendance | PUT /api/v1/training-sessions/{id:long}/attendance | TRAINER | AttendanceRequest → AttendanceSheetDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Enrollments.Mine | GET /api/v1/me/enrollments | TRAINEE, TRAINER | — → IReadOnlyList<EnrollmentDto> | PASS_LIVE_API (listed variants): TRAINER-CERT-PRODUCT | 200 |
| Enrollments.Get | GET /api/v1/enrollments/{id:long} | TRAINEE, TRAINER, TRAINING_MANAGER, BRANCH_MANAGER | — → EnrollmentDto | PASS_LIVE_API (listed variants): TRAINER-CERT-INDUCTION/TRAINER-CERT-PRODUCT | 200 |
| Enrollments.Modules | GET /api/v1/enrollments/{id:long}/modules | TRAINEE, TRAINER, TRAINING_MANAGER, BRANCH_MANAGER | — → IReadOnlyList<EnrollmentModuleDto> | PASS_LIVE_API (listed variants): TRAINER-VIDEO-NO-AUTO-COMPLETE | 200 |
| Enrollments.CompleteModule | POST /api/v1/enrollments/{id:long}/modules/{moduleId:long}/complete | TRAINEE, TRAINER | — → EnrollmentDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Enrollments.CompleteLesson | POST /api/v1/enrollments/{id:long}/lessons/{lessonId:long}/complete | TRAINEE, TRAINER | — → LessonCompletionDto | PASS_LIVE_API (listed variants): TRAINER-CERT-PRODUCT | 200 |
| Enrollments.Eligibility | GET /api/v1/enrollments/{id:long}/eligibility | TRAINEE, TRAINER, TRAINING_MANAGER, BRANCH_MANAGER | — → EligibilityDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Enrollments.Quiz | GET /api/v1/enrollments/{id:long}/quiz | TRAINEE, TRAINER | — → LearnerQuizDto | PASS_LIVE_API (listed variants): TRAINER-CERT-PRODUCT | 200, 409 |
| Enrollments.AttemptQuiz | POST /api/v1/enrollments/{id:long}/quiz-attempts | TRAINEE, TRAINER | QuizAttemptRequest → QuizAttemptResultDto | PASS_LIVE_API (listed variants): TRAINER-CERT-PRODUCT | 200 |
| Enrollments.QuizAttempts | GET /api/v1/enrollments/{id:long}/quiz-attempts | TRAINEE, TRAINER, TRAINING_MANAGER, BRANCH_MANAGER | — → IReadOnlyList<QuizAttemptResultDto> | PASS_LIVE_API (listed variants): TRAINER-CERT-PRODUCT | 200 |
| Enrollments.UploadPracticalVideo | POST /api/v1/enrollments/{id:long}/practical-videos | TRAINER | multipart file → PracticalVideoDto | PASS_LIVE_API (listed variants): TRAINER-CERT-PRODUCT (independent B + self denial) | 403, 201, 409 |
| Enrollments.PracticalVideos | GET /api/v1/enrollments/{id:long}/practical-videos | TRAINEE, TRAINER | — → IReadOnlyList<PracticalVideoDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Enrollments.PracticalVideoContent | GET /api/v1/practical-videos/{id:long} | TRAINEE, TRAINER, TRAINING_MANAGER, QUALITY_AUDITOR | — → IActionResult | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Enrollments.EvaluatePractical | POST /api/v1/enrollments/{id:long}/practical-evaluation | TRAINER | PracticalEvaluationRequest → PracticalEvaluationDto | PASS_LIVE_API (listed variants): TRAINER-CERT-PRODUCT (independent B + self denial) | 403, 200 |
| Enrollments.Close | POST /api/v1/enrollments/{id:long}/close | TRAINING_MANAGER | — → EnrollmentDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Enrollments.Reset | POST /api/v1/enrollments/{id:long}/reset | TRAINING_MANAGER | — → EnrollmentDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| Users.List | GET /api/v1/users | ADMIN | — → PagedResult<UserDto> | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Users.Get | GET /api/v1/users/{id:long} | ADMIN | — → UserDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Users.Create | POST /api/v1/users | ADMIN | CreateUserRequest → UserDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 201 |
| Users.Update | PUT /api/v1/users/{id:long} | ADMIN | UpdateUserRequest → UserDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | 200 |
| Users.Deactivate | POST /api/v1/users/{id:long}/deactivate | ADMIN | — → UserDto | NOT_RUN (full acceptance); outside focused acceptance, see workflow inventory | — |
| UserLookup.Lookup | GET /api/v1/users/lookup | ADMIN, TRAINER, TRAINING_MANAGER, QUALITY_AUDITOR, BRANCH_MANAGER | — → PagedResult<UserLookupDto> | PASS_LIVE_API (listed variants): BULK-THREE/BULK-WHOLE-BRANCH-SKIP | — |

## Route/action source inventory

Resources below are read from the current generated fixture. Actual authorization is endpoint policy; route presence is not a pass.

| Resource | List/detail/create/update/actions |
| --- | --- |
| users | Users.List, Users.Get, Users.Create, Users.Update, Users.Deactivate |
| branches | Branches.List, Branches.Get, Branches.Create, Branches.Update, Branches.Deactivate |
| ingredients | Ingredients.List, Ingredients.Get, Ingredients.Create, Ingredients.Update, Ingredients.Deactivate |
| equipment | EquipmentClasses.List, EquipmentClasses.Get, EquipmentClasses.Create, EquipmentClasses.Update, EquipmentClasses.Deactivate |
| categories | Categories.List, Categories.Get, Categories.Create, Categories.Update, Categories.Deactivate |
| products | Products.List, Products.Get, Products.Create, Products.Update, Products.Deactivate |
| recipes | Recipes.List, Recipes.Get, Recipes.Create |
| courses | Courses.List, Courses.Get, Courses.Create, Courses.Submit, Courses.Approve, Courses.Return, Courses.Rebuild |
| regulations | TrainingRegulations.List, TrainingRegulations.Create, TrainingRegulations.Update |
| needs | TrainingNeeds.List |
| classes | TrainingClasses.List, TrainingClasses.Get, TrainingClasses.Create, TrainingClasses.Update, TrainingClasses.Cancel, TrainingClasses.AddSession, TrainingClasses.Open, TrainingClasses.Close |
| assignments | Assignments.List, Assignments.Assign |
| question-bank | QuestionBank.List, QuestionBank.Get, QuestionBank.Create, QuestionBank.Update, QuestionBank.Delete, QuestionBank.AddToCourse |
| agenda | PracticalSchedules.List, PracticalSchedules.Reschedule, PracticalSchedules.Cancel, PracticalSchedules.Complete |
| learning | Enrollments.Mine, Enrollments.Get |
| certificates | Certificates.Mine, Certificates.Get |
| skills | Skills.Mine |
| employees | Skills.Employees |
| sales | Sales.List, Sales.Create, Sales.Correct |
| pilots | Pilots.List, Pilots.Get, Pilots.Create, Pilots.Update, Pilots.Start, Pilots.Cancel, Pilots.Decide |
| launch | BranchLaunchStatus.List, BranchLaunchStatus.Withdraw |
| branch-audits | BranchAudits.List, BranchAudits.Get, BranchAudits.Create |
| corrective-actions | CorrectiveActions.List, CorrectiveActions.Get, CorrectiveActions.Start, CorrectiveActions.Close, CorrectiveActions.AssignRetraining |
| audit-log | AuditLog.List |
| settings | Settings.List, Settings.Update |
| report/training-progress | Dashboards.TrainingProgress: NOT_RUN complete report/export acceptance |
| report/branch-performance | Dashboards.BranchPerformance: NOT_RUN complete report/export acceptance |
| report/course-effectiveness | Dashboards.CourseEffectiveness: NOT_RUN complete report/export acceptance |
| report/quality-summary | BranchAudits.Summary: NOT_RUN complete report/export acceptance |

Artifact verification: **90 PNG** across current + final regression folders, PNG signature and metadata JWT pattern checked, SHA256 index ignored. This is not OCR or proof of no PII.

See [full report](training-live-report-20261118.md) for source rules, before/after links, limitations and reproduction commands.
