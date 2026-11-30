# Route/menu inventory — UI follow-up 26/11/2026

Đối chiếu router, sidebar động theo quyền, resources và `docs/page-function-guide.md`. `PASS_LIVE_UI` ở hàng menu chỉ xác nhận mở trang/heading/quyền đọc; không xác nhận CRUD. Mọi thao tác ghi chưa có case liên kết vẫn `NOT_RUN`. Video modal và URL video riêng được phân biệt.

| Role | Route | Trạng thái | Case / giới hạn |
|---|---|---|---|
| ADMIN | `/admin/dashboard` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/users` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/categories` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/audit-log` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/settings` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/ingredients` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/equipment` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/products` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/recipes` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/sensory-lab` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/branch-inventory` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/branches` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/regulations` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/employees` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/branch-audits` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/corrective-actions` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/quality-summary` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/finance-ai` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/notifications` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/account` | PASS_LIVE_UI | REG-ADMIN |
| ADMIN | `/admin/push` | PASS_LIVE_UI | REG-ADMIN |
| RD_SPECIALIST | `/rd-specialist/dashboard` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/ingredients` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/equipment` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/products` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/recipes` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/sensory-lab` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/branches` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/categories` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/notifications` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/account` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_SPECIALIST | `/rd-specialist/push` | PASS_LIVE_UI | REG-RD_SPECIALIST |
| RD_MANAGER | `/rd-manager/dashboard` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/ingredients` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/equipment` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/products` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/recipes` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/impact` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/sensory-lab` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/courses` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/courses/pending` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/launch` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/sales` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/branch-inventory` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/branches` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/pilots` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/branch-audits` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/corrective-actions` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/trace` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/training-progress` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/branch-performance` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/course-effectiveness` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/quality-summary` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/sales-analytics` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/compliance` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/finance-ai` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/categories` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/audit-log` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/notifications` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/account` | PASS_LIVE_UI | REG-RD_MANAGER |
| RD_MANAGER | `/rd-manager/push` | PASS_LIVE_UI | REG-RD_MANAGER |
| TRAINER | `/trainer/dashboard` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/courses` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/classes` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/assignments` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/agenda` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/learning-path` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/learning` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/workshops` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/needs` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/question-bank` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/certificates` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/skills` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/employees` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/branches` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/ingredients` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/equipment` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/products` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/recipes` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/sensory-lab` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/training-progress` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/categories` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/notifications` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/account` | PASS_LIVE_UI | REG-TRAINER |
| TRAINER | `/trainer/push` | PASS_LIVE_UI | REG-TRAINER |
| TRAINEE | `/barista/dashboard` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/learning-path` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/learning` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/certificates` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/skills` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/workshops` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/branches` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/products` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/categories` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/notifications` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/account` | PASS_LIVE_UI | REG-TRAINEE |
| TRAINEE | `/barista/push` | PASS_LIVE_UI | REG-TRAINEE |
| BRANCH_MANAGER | `/store-manager/dashboard` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/launch` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/sales` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/branch-inventory` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/branches` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/workshops` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/assignments` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/employees` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/branch-audits` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/corrective-actions` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/training-progress` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/branch-performance` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/finance-ai` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/products` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/categories` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/notifications` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/account` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| BRANCH_MANAGER | `/store-manager/push` | PASS_LIVE_UI | REG-BRANCH_MANAGER |
| QUALITY_AUDITOR | `/quality-auditor/dashboard` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/branch-audits` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/corrective-actions` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/trace` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/training-progress` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/branch-performance` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/quality-summary` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/compliance` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/sales` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/branches` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/ingredients` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/equipment` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/products` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/recipes` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/categories` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/audit-log` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/notifications` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/account` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| QUALITY_AUDITOR | `/quality-auditor/push` | PASS_LIVE_UI | REG-QUALITY_AUDITOR |
| TRAINING_MANAGER | `/training-manager/dashboard` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/assignments` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/regulations` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/learning-path` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/courses` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/workshops` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/needs` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/employees` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/branch-inventory` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/branches` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/ingredients` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/equipment` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/products` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/recipes` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/course-effectiveness` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/sales-analytics` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/categories` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/notifications` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/account` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| TRAINING_MANAGER | `/training-manager/push` | PASS_LIVE_UI | REG-TRAINING_MANAGER |
| ADMIN | `/admin` | NOT_RUN | Role index redirects to dashboard in source; direct index URL not independently exercised. |
| RD_SPECIALIST | `/rd-specialist` | NOT_RUN | Role index redirects to dashboard in source; direct index URL not independently exercised. |
| RD_MANAGER | `/rd-manager` | NOT_RUN | Role index redirects to dashboard in source; direct index URL not independently exercised. |
| TRAINER | `/trainer` | NOT_RUN | Role index redirects to dashboard in source; direct index URL not independently exercised. |
| TRAINEE | `/barista` | NOT_RUN | Role index redirects to dashboard in source; direct index URL not independently exercised. |
| BRANCH_MANAGER | `/store-manager` | NOT_RUN | Role index redirects to dashboard in source; direct index URL not independently exercised. |
| QUALITY_AUDITOR | `/quality-auditor` | NOT_RUN | Role index redirects to dashboard in source; direct index URL not independently exercised. |
| TRAINING_MANAGER | `/training-manager` | NOT_RUN | Role index redirects to dashboard in source; direct index URL not independently exercised. |
| ADMIN | `/admin/users/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| ADMIN | `/admin/branches/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_SPECIALIST | `/rd-specialist/branches/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/branches/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/branches/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINEE | `/barista/branches/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| BRANCH_MANAGER | `/store-manager/branches/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/branches/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINING_MANAGER | `/training-manager/branches/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| ADMIN | `/admin/ingredients/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_SPECIALIST | `/rd-specialist/ingredients/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/ingredients/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/ingredients/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/ingredients/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINING_MANAGER | `/training-manager/ingredients/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| ADMIN | `/admin/equipment/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_SPECIALIST | `/rd-specialist/equipment/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/equipment/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/equipment/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/equipment/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINING_MANAGER | `/training-manager/equipment/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| ADMIN | `/admin/categories/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_SPECIALIST | `/rd-specialist/categories/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/categories/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/categories/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINEE | `/barista/categories/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| BRANCH_MANAGER | `/store-manager/categories/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/categories/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINING_MANAGER | `/training-manager/categories/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| ADMIN | `/admin/products/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_SPECIALIST | `/rd-specialist/products/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/products/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/products/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINEE | `/barista/products/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| BRANCH_MANAGER | `/store-manager/products/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/products/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINING_MANAGER | `/training-manager/products/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| ADMIN | `/admin/recipes/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_SPECIALIST | `/rd-specialist/recipes/:id` | PASS_LIVE_UI | REG-SOP |
| RD_MANAGER | `/rd-manager/recipes/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/recipes/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/recipes/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINING_MANAGER | `/training-manager/recipes/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/courses/:id` | PASS_LIVE_UI | W01-authoring |
| TRAINER | `/trainer/courses/:id` | PASS_LIVE_UI | W01-authoring |
| TRAINING_MANAGER | `/training-manager/courses/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/classes/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/question-bank/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/learning/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINEE | `/barista/learning/:id` | PASS_LIVE_UI | W03 |
| BRANCH_MANAGER | `/store-manager/learning/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINING_MANAGER | `/training-manager/learning/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINER | `/trainer/certificates/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| TRAINEE | `/barista/certificates/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/certificates/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/pilots/:id` | PASS_LIVE_UI | REG-PILOT |
| BRANCH_MANAGER | `/store-manager/pilots/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| ADMIN | `/admin/branch-audits/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/branch-audits/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| BRANCH_MANAGER | `/store-manager/branch-audits/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/branch-audits/:id` | PASS_LIVE_UI | REG-QUALITY |
| ADMIN | `/admin/corrective-actions/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| RD_MANAGER | `/rd-manager/corrective-actions/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| BRANCH_MANAGER | `/store-manager/corrective-actions/:id` | NOT_RUN | No independent detail-record interaction executed; collection/menu read is recorded separately. Historical API coverage is not a UI pass. |
| QUALITY_AUDITOR | `/quality-auditor/corrective-actions/:id` | PASS_LIVE_UI | REG-QUALITY |
| ADMIN | `/admin/versions/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| RD_SPECIALIST | `/rd-specialist/versions/:id` | PASS_LIVE_UI | REG-SOP |
| RD_MANAGER | `/rd-manager/versions/:id` | PASS_LIVE_UI | REG-SOP |
| TRAINER | `/trainer/versions/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| QUALITY_AUDITOR | `/quality-auditor/versions/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| TRAINING_MANAGER | `/training-manager/versions/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| TRAINER | `/trainer/learning/:id/quiz` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| TRAINEE | `/barista/learning/:id/quiz` | PASS_LIVE_UI | W03 |
| TRAINER | `/trainer/learning/:id/results` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| TRAINEE | `/barista/learning/:id/results` | PASS_LIVE_UI | W04 |
| TRAINER | `/trainer/videos/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| TRAINEE | `/barista/videos/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| QUALITY_AUDITOR | `/quality-auditor/videos/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| TRAINING_MANAGER | `/training-manager/videos/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| BRANCH_MANAGER | `/store-manager/sales/import/:jobId` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| RD_MANAGER | `/rd-manager/impact/:runId` | PASS_LIVE_UI | REG-IMPACT |
| RD_MANAGER | `/rd-manager/trace/:entityType/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| QUALITY_AUDITOR | `/quality-auditor/trace/:entityType/:id` | NOT_RUN | Dedicated URL not exercised. Modal playback/import receipts or collection read do not prove this separate route. |
| TRAINING_MANAGER | `/training-manager/enrollments/:id` | NOT_RUN | Enrollment readback used API; independent enrollment-review page not exercised in this follow-up. |
| BRANCH_MANAGER | `/store-manager/enrollments/:id` | NOT_RUN | Enrollment readback used API; independent enrollment-review page not exercised in this follow-up. |
| TRAINER | `/trainer/assessment/:id` | PASS_LIVE_UI | W03 |
| BRANCH_MANAGER | `/store-manager/pilots/:id` | NOT_RUN | Branch launch page read; separate pilot details route not exercised. |
| RD_MANAGER | `/rd-manager/courses/pending` | NOT_RUN | Approval/return used owned course detail URL. Pending-list or role redirect not independently exercised. |
| TRAINER | `/trainer/courses/pending` | NOT_RUN | Approval/return used owned course detail URL. Pending-list or role redirect not independently exercised. |
| QUALITY_AUDITOR | `/quality-auditor/certificates/:id` | NOT_RUN | Separate certificate detail route not exercised; learner certificate collection and assessment tested in W03. |
| TRAINING_MANAGER | `/training-manager/courses/pending` | NOT_RUN | Approval/return used owned course detail URL. Pending-list or role redirect not independently exercised. |
| PUBLIC | `/login` | PASS_LIVE_UI | REG-IDENTITY-SELF-DENIAL |
| PUBLIC | `/` | NOT_RUN | Landing content outside authenticated workflow; login used directly. |
| PUBLIC | `*` | NOT_RUN | Unknown-route fallback not independently exercised. |
