# Cloudinary video bài giảng — unsigned test, 18/11/2026

**Đã chạy thật:** TRAINER tải một video tổng hợp nhỏ lên Cloudinary, nhận URL, lưu vào đúng lesson qua `Lessons.Update`, F5 đọc lại và TRAINEE phát/pause/seek. Upload không tự lưu bài hoặc đánh dấu hoàn thành. Đây là tích hợp test công khai tạm thời; **không production-ready, không private storage**.

Yêu cầu unsigned/FE-only mới nhất thay thế phần signed/BE trong prompt trước. Không sửa BE, schema, migration, generated contracts, API client/auth hoặc luồng practical. Không dùng API key, API secret, chữ ký hoặc Cloudinary Admin API. Không commit/push.

## Contract và cấu hình

| Bước | Operation/tham số thực tế | Kết quả |
| --- | --- | --- |
| Upload từ browser | POST `https://api.cloudinary.com/v1_1/{cloud_name}/video/upload`; FormData đúng hai trường `file`, `upload_preset` | resource_type phải video; secure_url HTTPS, host res.cloudinary.com, đúng cloud và đường dẫn video; không có credentials trong URL |
| Gắn URL | `Lessons.Update`, PUT `/api/v1/lessons/{id}`; title/content/mediaUrl hiện có | Không thêm public_id, asset_id, duration hoặc endpoint BE mới |
| Thêm bài | `CourseModules.AddLesson` dùng LessonRequest hiện có | MediaUrl vẫn là trường URL; không nhét file/base64 vào JSON |

Biến public: `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `VITE_ENABLE_CLOUDINARY_TEST_UPLOAD=true`. `.env.local` đã có đủ cấu hình do người dùng cung cấp và được Git ignore; **không sửa file này**. `.env.example` thêm tên biến/placeholder, flag mặc định false. Không đổi VITE_API_BASE_URL/credentials. Runtime browser dùng cấu hình thật thành công; không restart/dừng FE của người dùng hoặc BE.

Preset cần unsigned và cho phép video/container cần dùng; policy dung lượng/định dạng, namespace test phải đặt ở Console. FE giới hạn **20 MiB**, MP4/MOV/WEBM theo extension để hỗ trợ UX; **không phải kiểm soát bảo mật server**. Không xác minh toàn bộ policy/account plan từ Console; successful upload chỉ chứng minh preset chấp nhận fixture nhỏ. Không thêm transformation/eager/chunk upload hoặc cấu hình account.

Tham chiếu chính thức: [client-side upload](https://cloudinary.com/documentation/client_side_uploading), [Upload API](https://cloudinary.com/documentation/image_upload_api_reference), [unsigned preset](https://cloudinary.com/documentation/upload_presets). Public preset có thể bị phát hiện và lạm dụng. HTTPS/secure_url không bảo đảm quyền riêng tư; ai có URL public có thể xem. Không dùng luồng này cho nội dung nội bộ nhạy cảm.

## Hành vi UI và giới hạn

- Chỉ hiện upload khi flag bật và form lesson cho phép chỉnh sửa: TRAINER, DRAFT, module authored hoặc phần được phép của mixed. Không mở generated/published content, không cho learner upload.
- Native XHR riêng, không dùng BrewForge apiClient/interceptor; không gửi Bearer/cookie BrewForge sang Cloudinary. Không tự đặt Content-Type; browser tạo multipart boundary.
- File picker, progress, hủy, lỗi và retry có chủ ý. Có ref lock chặn upload đôi; nút lưu bài bị chặn khi upload đang chạy. Hủy không bảo đảm Cloudinary chưa nhận tệp.
- Upload thành công điền mediaUrl và preview, hiện **Video đã tải lên, bài học chưa được lưu**. Chỉ thao tác Lưu thông tin mới gửi API BrewForge; thành công hiện **Đã lưu video vào bài học**.
- Save lỗi giữ URL/draft để retry save, không tự upload lại. Đổi lesson/đóng form hủy transport và bỏ state cũ; sửa URL thủ công không giữ preview upload cũ sai URL.
- Thay URL hoặc xóa giá trị MediaUrl chỉ thay liên kết khi lưu bài. Không gọi destroy/Admin API, không tuyên bố đã xóa asset khỏi Cloudinary. Upload xong nhưng hủy/save lỗi có thể tạo orphan.
- Direct URL dùng player hiện có với play/pause/seek, không autoplay hoặc auto-complete. Processing/provider/codec chưa hỗ trợ đầy đủ sẽ báo lỗi phát hoặc mở link; chưa có processing queue/asset verification/caption resource từ BE.

## Kết quả kiểm thử lượt này

| Case | Trạng thái | Bằng chứng/phạm vi |
| --- | --- | --- |
| Upload Cloudinary thật | PASS_LIVE_UI | File tổng hợp WebM33,089byte; request không có Authorization BrewForge; response thật; upload xong GET lesson vẫn mediaUrl=null trước save |
| Save/F5/instructor/learner | PASS_LIVE_UI | Course16/lesson122, enrollment78; PUT lesson thật; F5 giữ URL; TRAINEE play/pause/seek và readLessonIds vẫn rỗng |
| Resume | PASS_LIVE_UI | Dùng checkpoint cũ, không upload lại asset hoặc tạo lại course/enrollment |
| Sai file/quá20MiB, response400/sai resource/sai host | PASS_ISOLATED | File35 chỉ giả transport Cloudinary; không gửi file lỗi/quá cỡ ra dịch vụ thật |
| Flag off/thiếu preset | PASS_ISOLATED | Ẩn control hoặc báo chưa cấu hình; không fake success |
| Cancel/network pending | PASS_ISOLATED | Hủy transport, thông báo không bảo đảm xóa asset, retry chỉ do người dùng |
| Save lesson409 sau upload | PASS_ISOLATED | Chặn PUT bằng fixture; giữ URL/draft, không tự upload lại; readback API thật xác nhận lesson gốc không đổi |
| Kiểm contract helper | PASS_ISOLATED |15 Node checks: configuration, file, exact form keys, endpoint, no credentials, wrong host/cloud/resource/URL, pre-cancel |
| Flag/config UI và submit đôi | PASS_ISOLATED |3 SSR checks cho flag off/thiếu cấu hình/có cấu hình; browser kiểm ref lock một request khi bấm đôi và khóa lưu trong lúc pending |
| Practical media regression | PASS_LIVE_UI | File08 decode/protected playback/SPA source switch và range206/100byte; không đổi practical upload/evaluate code. Không tạo một practical/certificate mới trong lượt Cloudinary |
| G-19 | FAIL giữ nguyên | File29 đọc lại action5 đã tái hiện trong lượt training trước; không tạo/close action mới trong lượt Cloudinary; assertion không đổi |

Lượt gộp5 Playwright wrappers: **4pass/1G-19FAIL, exit1**. Một wrapper là fault injection riêng, không gọi đó là live pass. File34 đã có một lần upload thật rồi resume readback; không đếm các lần retest thành workflow mới. Các số18wrappers của lượt training trước không cộng vào lượt này.

Typecheck/lint/E2E TypeScript/build PASS; npm test93 checks PASS; helper Cloudinary15 và config UI SSR3 checks PASS; browser authoring74/session11/public5 PASS. Flag off/thiếu cấu hình kiểm bằng SSR cô lập, không sửa env thật. Browser authoring/session dùng TEST_ONLY transport, không phải BE live acceptance. BE worktree sạch, không chạy migration/BE tests hoặc thay schema. Stock/POS/SOP/impact và toàn bộ codec/provider/processing/quota matrix không được chạy lại.

`verify-cloudinary-ui.mjs` bổ sung3 SSR checks.8PNG có kiểm link/PNG signature/hash và credential/JWT text scan; đã xem trực quan ảnh mobile, không tuyên bố OCR. Một thử nghiệm inject config trực tiếp vào module Vite trong browser bị lệch module HMR; đã thay bằng SSR config tests độc lập, giữ browser tests cho upload/error/cancel/save, không sửa BE/assertion G-19.

UI UX Pro Max: query `file upload` không có match; query `progress indicators` có match Feedback/Progress Indicators, dùng progress bar và phân biệt upload/save. Không dựng design system mới hoặc cài thư viện.

## Ảnh

| Trạng thái | Desktop | Mobile390px |
| --- | --- | --- |
| Before course16/lesson122 | [Before](../ui-test-results/CLD_20261118/UPLOAD-EDITOR/TRAINER-1440x900/before.png) | [Before](../ui-test-results/CLD_20261118/UPLOAD-EDITOR/TRAINER-390x900/before.png) |
| After upload, chưa save | [After](../ui-test-results/CLD_20261118/UPLOAD-EDITOR/TRAINER-1440x900/after.png) | [After](../ui-test-results/CLD_20261118/UPLOAD-EDITOR/TRAINER-390x900/after.png) |
| Learner sau F5 | [Retest](../ui-test-results/CLD_20261118/LEARNER-PLAYBACK/TRAINEE-1440x900/retest.png) | [Retest](../ui-test-results/CLD_20261118/LEARNER-PLAYBACK/TRAINEE-390x900/retest.png) |
| Final copy/control trên draft14 | [Retest](../ui-test-results/CLD_20261118/FINAL-EDITOR/TRAINER-1440x900/retest.png) | [Retest](../ui-test-results/CLD_20261118/FINAL-EDITOR/TRAINER-390x900/retest.png) |

Before được chụp trên lesson122 thật bằng cách tạm tắt riêng control upload mới; không sửa dữ liệu hoặc BE. Initial after cùng role/lesson/viewport được chụp sau upload trước save. Sau publication, wording/cancel clarification cuối được retest trên draft14: **khác dữ liệu**, không giả là cùng cặp before/after. Mask identity/PII và trường URL; không trace/HAR/storageState hoặc ảnh env/DevTools headers. Artifacts ignored.

## Asset và cleanup

Đã tạo **một asset video tổng hợp nhỏ** và giữ lại để lesson122/enrollment78 vẫn phát được. Ledger ignored `e2e-private/cloudinary-20261118.json` lưu course/lesson/enrollment và URL public, không có mật khẩu/token/raw response. Không upload lại khi resume. Không tự delete asset cũ, gọi destroy hoặc xóa namespace khác.

Không thêm folder/public_id vào request: placement do preset quyết định; chưa xác minh namespace Console. Người vận hành có thể tìm asset bằng URL trong ledger và cleanup có chủ ý sau khi bỏ liên kết test. Bỏ liên kết trong FE không xóa file trên Cloudinary.

## Trước production

Cần BE signed upload intent gắn user/lesson và policy authoring, xác minh asset/cloud/resource/metadata, quota/rate limit, lifecycle/orphan cleanup và delivery authorization. Restricted/signed playback cần BE kiểm quyền enrollment/lesson. HTTPS hoặc unsigned upload không thay thế các phần này. Metadata asset/duration/caption chưa có field để lưu trong LessonRequest; không tự thêm DTO hoặc migration ở lượt này.

## File chính và chạy lại

Service: `src/services/cloudinaryTestUpload.ts`; UI: `LessonVideoUpload.tsx`, `ContractForm.tsx`, `ActionDialog.tsx`; public example: `.env.example`; tests34/35 và `scripts/verify-cloudinary.mjs`. Player/practical service/wire contracts giữ nguyên.

```powershell
cd D:\capstone\BrewForge\frontend
$env:E2E_ALLOW_BUSINESS_WRITES='true'
$env:CLOUDINARY_PHASE='after'
npx.cmd playwright test --config=playwright.final-flows.config.ts 34-cloudinary-live.spec.ts 35-cloudinary-isolated.spec.ts 08-retest.spec.ts 29-obligation-pilot-live.spec.ts
node scripts/verify-cloudinary.mjs
node scripts/verify-cloudinary-ui.mjs
node scripts/verify-cloudinary-evidence.mjs
node scripts/verify-cloudinary-ui.mjs
node scripts/verify-cloudinary-evidence.mjs
npm.cmd run typecheck
npm.cmd run lint
npx.cmd tsc --noEmit -p e2e/tsconfig.json
npm.cmd test
npm.cmd run build
$env:FE_SMOKE_URL='http://localhost:5173'
node scripts/browser-authoring.mjs
node scripts/browser-session.mjs
node scripts/browser-smoke.mjs
```

Giữ checkpoint. Không chạy phase before trên course đã PUBLISHED hoặc xóa ledger để upload/tạo lại mù dữ liệu. Lệnh gộp vẫn exit1 do G-19; không hạ assertion để làm xanh.
