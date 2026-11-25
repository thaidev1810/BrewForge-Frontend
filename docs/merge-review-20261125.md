# Resolve merge UI/AI + nghiệp vụ — 25/11/2026

## Git và khả năng khôi phục

FE đúng nhánh `feat/complete`; HEAD và ORIG_HEAD `865688e3263d5b99014df6e6f11126fc9ddca8ec`, MERGE_HEAD `482598aa4432ac89d9d2bdc6e6d048880eceb9e7`; merge-base `9802ec3f1775c3b46bc359cc18979efdf7864222`. Hai phía được đọc theo các SHA này và index stages, không suy từ remote tip. Không có stash lúc bắt đầu; giữ nguyên stash/backup. Không tìm thấy AGENTS.md trong các thư mục áp dụng đã kiểm tra.

Backup ngoài repository: `D:\capstone\BrewForge-merge-backup-20261125-160019`. Có bản sao 24 file conflict và các file local/staged liên quan, root docs local, binary staged/unstaged patches, index đầy đủ, index stages, refs/status/stash và metadata merge. Không sao chép env thật/credential files. Không abort/reset/clean, không pull/fetch/merge lại, không commit/continue/push. Các thay đổi root docs và submodule pointers đã có từ đầu được giữ.

## Quyết định tích hợp

| File/module | Logic giữ | UI/AI giữ | Rủi ro | Tích hợp |
| --- | --- | --- | --- | --- |
| package.json / lock | Scripts test/E2E/generator, Playwright/fflate | Dependencies UI hiện có, verify:training | Mất checks hoặc bật mock toàn cục | Hợp scripts; không thêm thư viện/nâng phiên bản; npm đồng bộ lock bằng `--package-lock-only --ignore-scripts` |
| .env.example / config | Base URL, Cloudinary public placeholders; mock=false | Proxy dev được giữ | Mock auth mặc định trong DEV; mất cơ chế video | Không bật mock qua env; không sửa env thật |
| authService/authSlice/authTypes/mockAuthService, apiClient/apiError | Bootstrap `/me`, token pair atomic, sessionStorage từng tab, generation fencing, refresh single-flight, error metadata | Alias type MeProfile cho source UI | Auth UI cũ tin role lưu trữ; refresh đệ quy/replay sai | Giữ auth/transport đã kiểm thử, không dùng mockAuth trong production; không đưa seed password vào login |
| store | RTK Query reducer/middleware/cache scope | Attendance reducer mới | Hai nguồn session/cache | Một store; attendance dùng cơ chế reset domain hiện có |
| router / roles / RoutePages | Registry quyền server, tất cả deep links `/barista`, `/store-manager` và review routes | Trang lỗi mới, route trạng thái AI | Bộ router UI bỏ nhiều chức năng/quyền duyệt sai | Một router; consumer nghiệp vụ complete; lỗi trang không lộ raw exception |
| PageHeader / RoleDashboard | Công việc thật theo role, trạng thái server | Typography, spacing và palette espresso | Tên dài tràn mobile, dashboard counters gọi sai quyền | TaskBoard thật dưới theme mới; heading cho phép ngắt token dài |
| PeoplePicker (semantic regression) | Selected IDs qua paging/search/refetch | UI lookup trong form mới | Debounce kéo trang2 về1 sau nhập/xóa nhanh | Reset page ngay trong input event; debounce chỉ đổi query khi khác, khóa paging khi search chưa áp dụng; giữ selection |
| AppHeader/AppSidebar/DashboardLayout | Notification references, logout pending, nhóm menu đầy đủ, drawer focus/Escape, breadcrumb | Theme espresso/rounded surfaces, scroll-to-top | Nút icon không tên; sidebar bỏ route | Giữ navigation theo contract; thêm accessible name cho logout mobile |
| LoginPage / index.html | Username/password thật, field errors, safe error copy | CoffeeCanvas, logo/assets, fonts, form hiện/ẩn mật khẩu | Quick-fill credentials, locator mơ hồ | Không quick login; input label và nút toggle có tên riêng; test dùng exact label |
| LandingPage / landing.css / index.css | Cleanup listeners/RAF/timers, khôi phục document, CSS scoped | Nội dung/coffee shader và palette nhánh UI | Leak CSS/animation sang workspace | Scope landing ở root; scope operational styles ở workspace; không auto-login demo |
| AI | GenerateDraft/Repair qua RecipeVersions, chưa approve/release tự động | Route tài chính/cảm quan và source UI tham khảo | BE không có `/intelligence/*`; UI gọi giả hoặc tốn phí tự động | Chỉ mount trạng thái chưa khả dụng cho nhóm này; không gửi các request không có contract |

Đã rà `.gitignore`, FILES.md, business-api-contracts, lockfile và consumer auto-merge. Các bộ trang role/RecipeStudio/IntelligencePages từ nhánh UI được giữ làm source tham khảo, không được router production mount; không có hai trang cùng phục vụ một route. Chúng không thay consumer bulk/authoring/assessment đã kiểm thử. `src/app/lazyPages.ts` là registry tham khảo, không phải router thứ hai. API production vẫn là `services/backend/operations` trên apiClient chung; brewforgeApi cũ của source tham khảo không nằm trong bundle router production.

PRODUCT trực tiếp được giữ, INDUCTION độc lập. RD_MANAGER duyệt PRODUCT gắn SOP. Giữ bulk paging/search/refetch/receipt, learning path theo regulation thật, quiz/practical/certificate theo cycle, trainer scope/self-assessment, obligations/waiver/close gate, POS idempotency, notification references và media/upload. Không sửa cơ chế video/upload.

## Backend đối chiếu

BE sạch/read-only ở `cfcd67f708ebd856237609506624d5de21ac2830`, merge first parent `f76c8d0`, đưa vào fix `a0dc9b7`. Delta committed chỉ gồm ImpactAnalysisService, RecipeReleaseService, ImpactApiTests và API_CHANGELOG. Không có BE local changes. Không sửa BE, migration/seed hoặc startup.

Source chuyển advisory lock theo trigger sang lock chung `impact-apply`; release lấy cùng lock trước khi chạm row; stale preview vẫn 409 `IMPACT_STALE` với `details`, retry committed vẫn 409 `IMPACT_ALREADY_COMMITTED`. Không thay endpoint/DTO/quyền/multipart/pagination. Chạy contract generator hiện có: **193 operations, 263 types/enums**, generated diff rỗng. Consumer FE giữ xử lý stale rõ ràng, không client lock/bypass.

GET `/api/v1/system/info` runtime localhost5113 xác nhận cùng full SHA, Development, ready=true; schema expected/applied 23/23, missing/changed rỗng. Đây là ledger checksum metadata, không phải kiểm từng constraint DB. OpenAPI 200 không được dùng thay build proof.

AI có thật: POST recipe-versions/:id/generate-draft và repair theo controller; provider adapter `OpenAiRecipeDraftModel` gọi OpenAI-compatible endpoint, config ở BE. Không kết luận provider/model runtime khi chưa gọi; không đọc key, không đưa key vào VITE_*, không gọi dịch vụ AI tốn phí trong lượt này. Finance/sensory có UI nhưng BE local không có controller/contract: **NOT_RUN live, gap còn mở**.

## Kiểm thử của lượt này

- Typecheck, lint, E2E TypeScript, production build: **PASS lần kiểm tra cuối**, sau sửa PeoplePicker. Không có version dependency hiện có bị đổi.
- `npm test`: **100 PASS_ISOLATED** (37 integration, 36 authoring, 27 session); merge-delta **11 PASS_ISOLATED**. Không cộng vào live business E2E.
- `verify:training`: PASS_ISOLATED adapter lifecycle, đăng ký mocks trực tiếp trong process test, không bật ứng dụng sang mock. Giữ đầy đủ assertions attendance/self-assessment/critical/certificate.
- CDP browser-session: **11 PASS_ISOLATED**, gồm F5/deep link, single-flight, pending logout, cache/role scope và malformed storage. Không ảnh/trace/HAR.
- Playwright selected specs21/35/37/40/42/isolated-media và44: **22 case riêng biệt PASS ở lần chạy tương ứng**, gồm retest locator và mobile logout; không cộng rerun/4width thành case mới. Thêm spec48 AI error/retry và spec49 debounce/paging: **2 PASS_ISOLATED**, tổng24case. Spec35 dùng live read-only draft để kiểm upload fixture; không upload Cloudinary thật, không sửa lesson thật.
- Live auth preflight: cả **8 role PASS_LIVE_UI**, credentials chỉ được helper dùng trong bộ nhớ, không xuất token/auth state.
- Live PRODUCT dùng ledger mới `merge-product-20261125.json`, run `MERGE_PRODUCT_20261125_mwvwiddm`: ingredient26, recipe23, SOP25, course23, enrollments180/181; dữ liệu test riêng, không dùng lại lifecycle lịch sử. Bằng chứng cuối cập nhật bên dưới.
- Cross-trigger dùng run `MERGE_CROSS_20261125_mwvwmir7`, ledger riêng, kết quả chi tiết ở phần kế tiếp.

Các lỗi trong lượt và retest: lỗi Unicode khi ghi file đã sửa; exact locator mật khẩu được cập nhật vì nút hiện/ẩn mới; logout mobile thêm tên truy cập. Lỗi long title trên learning mobile được tái hiện 390px với scrollWidth526/viewport390, không đổi assertion để che; sửa PageHeader cho phép wrap token. Chữ tràn khỏi heading, còn tab cuộn nội bộ là hợp lệ; đã gỡ các thử nghiệm CSS breadcrumb/tab không giải quyết đúng nguyên nhân. Read-only spec47 chờ nội dung/ fonts rồi xác nhận1440/768/390/360.

**FAIL_FE paging đã sửa:** directory23người cho phép tái hiện thật việc nhập/xóa search nhanh rồi next; timer cũ reset page1 dù query không đổi. Spec49 tái hiện đỏ trước sửa, xanh sau sửa;6case prerequisite/mixed/legacy/timeout spec40 vẫn xanh. Live final checkpoint qua page2→search→hai selected IDs. Không đổi assertions để che. Spec readback nhiều login được cho90s thay vì mặc định30s; assertions/payload giữ nguyên. Một lượt responsive bị HMR phá context trong khi chỉnh source đã rerun qua khi source ổn định.

Không chụp BEFORE/AFTER. Lượt CORS từ origin127.0.0.1:5175 **BLOCKED_ENV đã giải quyết** bằng origin có sẵn localhost5173, không sửa BE/env. Những preflight failure entries trong private ledger được giữ, không coi là lỗi nghiệp vụ còn tồn tại.

## Cross-trigger trên build mới

| Ca | Trigger Ingredient / RecipeVersion | Course | HTTP | Headers committed | Final state / audit | Kết quả |
| --- | --- | --- | --- | --- | --- | --- |
| Tuần tự | 27 / 26 | 24 | 200 / 409 IMPACT_STALE | true / false | OUT_OF_DATE / 1 MARK_OUT_OF_DATE | PASS_LIVE_API |
| Đồng thời vòng1 | 28 / 27 | 25 | 200 / 409 IMPACT_STALE | true / false | OUT_OF_DATE / 1 MARK_OUT_OF_DATE | PASS_LIVE_API |
| Đồng thời vòng2 | 29 / 28 | 26 | 200 / 409 IMPACT_STALE | true / false | OUT_OF_DATE / 1 MARK_OUT_OF_DATE | PASS_LIVE_API |

Mỗi preview ban đầu trỏ đúng một course riêng. Commit đầu làm preview còn lại stale; commit lại run đã thành công trả409 IMPACT_ALREADY_COMMITTED, audit không tăng. Không kết luận chỉ từ 200/409: đã đọc headers, course cuối và audit thực tế. Không load test. **FAIL_BE lịch sử trên f76c8d0 vẫn giữ nguyên** trong followup-20261120; kết quả trên cfcd67f là bằng chứng mới, không sửa assertion hoặc ghi đè ledger cũ.

## Giới hạn và review

Pilot2 đã đọc ngày25/11: ENDED, endDate20/11, evaluation PASS, coverageComplete=true, decision=null. Không còn blocker chờ21/11; chưa quyết định ROLLOUT và không tự mutate pilot này. Không suy LIVE thành ROLLOUT.

NOT_RUN: provider AI thật, Cloudinary thật, đánh giá kỹ năng người thật, live POS import mới và live legacy obligation/waiver mutations trên dữ liệu dùng chung. POS replay/key/payload/cache và obligation/waiver/gate có isolated regression; không gọi đó là live pass. Không cleanup dữ liệu test, sửa baseline, reset DB, đổi clock, migration/seed. Các khoảng trống khác giữ lịch sử đến khi có bằng chứng mới.

Merge phải giữ MERGE_HEAD và chưa commit. Sau khi review staged diff, người dùng có thể hoàn tất bằng `git commit` trong frontend. Không chạy pull hoặc merge lần nữa. Backup ngoài repo được giữ nguyên.

## Kết quả bàn giao cuối

- **PASS_LIVE_UI/API PRODUCT:** course23/SOP25; user37/38 không có INDUCTION, bulk→enrollments180/181 và dedup; user37 hoàn thành bài/quiz/practical với evaluator5 độc lập, certificate21 VALID đúng SOP/enrollment, F5/new-login giữ đúng. Practical failed không cấp cert; self403 BR-14, thiếu video409, quiz-before-reading409 BR-32, user38 hết lượt→LOCKED/BR-33; scope khác branch404. Enrollment182 là scope fixture riêng. Đây là một lifecycle liên tục, sáu checkpoint spec41; rerun không tạo lifecycle/certificate thứ hai.
- **PASS_LIVE_UI pagination:**23người, actual page2/search/selection; gap pagination17người ngày20/11 là lịch sử, không còn blocker cho lượt này. Mixed outcome receipt và refetch giữ selected IDs vẫn có fixture regression.
- **PASS_LIVE_API cross-trigger:**3graph/3course24–26 như bảng, một commit/audit mỗi graph; FAIL_BE lịch sử giữ nguyên.
- **PASS_LIVE_UI authentication:**8roles. **PASS_LIVE_UI/API readback:**bốn widths sau heading fix; pilot2 ENDED/PASS/coverageComplete/decisionnull.
- **PASS_ISOLATED:**100Node +11merge-delta +11CDP-session; verify:training adapter lifecycle;24Playwright cases như trên, gồm provider-error giữ mô tả/retry thủ công, không auto approve/release. Không gộp fixture thành business E2E.
- Merge đã resolve24file, stage theo từng path; MERGE_HEAD còn, HEAD không đổi. Không conflict marker, không unmerged; working/staged `git diff --check` sạch. FE98file staged; một số file conflict trả đúng HEAD nên không xuất hiện trong staged diff nhưng đã resolve index. Root docs có local changes từ đầu và các cập nhật mới, để unstaged để review riêng. BE sạch. Backup/stash được giữ.

Review ưu tiên: router/role navigation, auth/store/transport, PageHeader + PeoplePicker, landing/CSS scope và AI unavailable states; sau đó lockfile/docs/test harness. Lockfile không đổi version package hiện có; npm chỉ bổ sung metadata optional bundled platform dependencies. Không chạy audit fix hoặc install scripts.

FE localhost5173 được giữ chạy để review; Vite thử nghiệm5175 đã dừng. BE vốn chạy sẵn được giữ nguyên. Đọc staged diff bằng `git -C frontend diff --cached`; commit chỉ do người dùng thực hiện sau review. Không stage private ledger, env thật, credentials hoặc test output.
