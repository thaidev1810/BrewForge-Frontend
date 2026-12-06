# Nghiệm thu UI kho và workshop — follow-up 26/11/2026

> **Lượt mới pilot10phút:** [kịch bản/evidence](pilot-ten-minute-20261126.md), [tỷ lệ inventory đã đối chiếu](acceptance-rates-20261126.md). Demo17/17; inventory31/54 ở đúng mức bằng chứng yêu cầu. Pilot4 đã ROLLOUT/hai nhánh LIVE trong611,543giây; pilot thường1 chờ03/12 giữ nguyên. Các số/mức chưa chạy trong báo cáo này thuộc snapshot lịch sử, không tự thay bằng kết quả mới.

K01 đã được bấm từ đầu đến cuối trên web. K01–K06, W01–W04, từng nhánh W05a–e và W06 có bằng chứng `PASS_LIVE_UI` trong lượt này. Học viên vắng đã tự gửi đề nghị học bù, học buổi bù, gửi đề nghị thi; trainer đặt lịch thi thành công. Hoàn tất workshop không tự cấp chứng chỉ.

Đây là lượt mới `UI_ACCEPTANCE_mwwxvhbq`, không thay thế lịch sử trong [báo cáo triển khai](branch-workshop-20261126.md). **Không coi toàn bộ ứng dụng đã nghiệm thu**: 154 menu/role được mở để kiểm tra đọc/quyền, không phải 154 luồng CRUD. [Inventory 256 hàng](branch-workshop-ui-inventory-20261126.md) chỉ rõ những URL động chưa chạy. [Evidence JSON](evidence/branch-workshop-ui-followup-20261126.json) chứa case, dữ liệu đọc lại, giới hạn, runtime, SHA256 và nhật ký từng lần chạy.

## Môi trường, dữ liệu và cách thực hiện

- FE `http://localhost:5177`, API `http://localhost:5115`, `Testing`, ready, schema25, không có script thiếu/thay checksum. Mỗi lần login trong spec xác nhận origin phản hồi là5115. Process5115 chạy executable trong `BrewForge-task-artifacts/ui-acceptance-final-runtime`; health commit là BE HEAD kèm working tree local, **không có commit mới**.
- DB mới: `brewforge_test_e17fae8b4f4d4c56aee66f63e907932a`. Manifest/checkpoint/raw logs nằm ngoài repo ở `D:/capstone/BrewForge-task-artifacts`, dữ liệu từng ca ở thư mục con `ui-acceptance-20261126`. Test host chỉ nhận PostgreSQL loopback và tên DB UUID do fixture sở hữu; resume kiểm tra cả thư mục lưu video tạm.
- Demo thành công trước đây giữ nguyên trong `brewforge_test_86379fb320534765acda41174dcf19fc`. Đọc lại bằng transaction **read-only**: ingredient17 COUNTER870, STORE0; certificate11/user16/course4/SOP13 vẫn VALID. Manifest cũ không bị ghi đè. Số870 thuộc DB cũ, **không phải** số cuối lượt UI mới.
- W06 dùng DB riêng `brewforge_test_3d6f6d9b031940abbf3f70771a282181`, nguồn gốc fixture thật chạy001–023 trước024/025, API5114/FE5176. Không phải snapshot production. Không sửa enrollment/certificate/stock cũ trong ca W06 này.
- Không stage/commit/push/reset/stash/pull, không sửa `.env` thật hoặc mutation DB dùng chung. Không có lệnh restart API5113. Listener cuối5113 là PID17736, khác PID16280 trong ghi nhận trước; không suy đoán nguyên nhân và không thao tác process này.
- Mọi actor đăng nhập bằng form; luồng bàn giao dùng browser context riêng. API dùng cho prerequisite, readback, kiểm tra từ chối trái quyền. Không chèn principal action bằng Redux/storage/evaluate/network interception. DOM evaluation chỉ đọc layout, tiến độ phát video và kích thước ảnh. File CSV/XLSX/ảnh/video được chọn bằng file input thật; chống gửi lặp dùng `dblclick` thật.
- `ui-ux-pro-max` được áp dụng cho focus, draft, bàn phím và bốn viewport. Không tính bốn viewport thành bốn nghiệp vụ.

## Dữ liệu để mở lại demo

| Phạm vi | ID / trạng thái cuối |
|---|---|
| Kho K01/K02/K03/K06 | Chi nhánh A1/B2; recipe12/SOP12, ingredient17, đơn vịml,180ml/ly; COUNTER cuối940 |
| Bước K01 | 2000 → bán10:200 → sửa11:20/tạm ngừng → tiếp1000:1020/phục vụ lại |
| Sổ K03 | Lots25/26/27; sale2 muộn; count đóng2. Bảng kỳ vọng được lưu trước kiểm tra trong `k03-expected-before-test.json` |
| Workshop độc lập W05 | Course4/SOP13, requirements1/2; users16–20, enrollments10/14/18/22/26; bảng chi tiết dưới |
| Khóa chính W01–W04 | Course5/SOP5 (R05 Espresso), requirements3/4, sessions15/16; `main-flow.json` |
| Học viên đạt | `mainmwx99she0`, user21/enrollment30, certificate12/SOP5 VALID; INDUCTION vẫn0% |
| Học viên vắng | `mainmwx99tfm1`, user22/enrollment34, makeup23, có đề nghị/lịch thi, chưa có certificate |
| SOP hồi quy | Recipe15/version15 RELEASED; impact chỉ chạm course6 riêng của SOP15 |
| Pilot mới | Pilot1/SOP15,26/11–03/12/2026, RUNNING, decisionnull, thiếu coverage nên chưa go-live |
| Bài giảng video | Course7 EQUIPMENT, lesson56, enrollment149; synthetic MP4 local5116, chưa hoàn thành bài |
| Audit | Audit2, corrective action trong readback `REG-QUALITY`: CLOSED sau nghĩa vụ được miễn có lý do |

K01 dùng đồ uống fixture có định mức180ml để chứng minh phép tính, không đổi tên thành Latte/sữa production. Kho A được nhập qua UI. BranchB có prerequisite chứng chỉ lịch sử và launch bằng helper fixture cô lập; vật tư/tài sản B chuẩn bị bằng API, kiểm tra phục vụ và phạm vi qua UI. Khóa chính dùng SOP5 còn trống để giữ invariant một PRODUCT/course mỗi SOP; không sửa khóa độc lập W05. Trainer được bổ sung chứng chỉ SOP5 lịch sử bằng **helper prerequisite** sau khi UI tái hiện chặn thiếu chứng chỉ; certificate12 của learner được cấp sau thi UI, không dùng helper.

## K01–K06

| Case ID | Role / Route | Dữ liệu chuẩn bị | Thao tác UI | Expected / actual | Readback | Trạng thái |
|---|---|---|---|---|---|---|
| K01 | BRANCH_MANAGER A/B; `/store-manager/sales`, `branch-inventory`, `launch` | Fixture recipe12/ingredient17/2 máy; B prerequisites như trên | Nhập/tạo lô, nhập10, sửa đúng hàng thành11, mở tồn/khả năng bán, tiếp1000, F5; kiểm món khác và B | 200→20→1020ml; dừng/mở lại đúng lý do, A/B độc lập | Counter1020 và canServetrue tại cuối K01 | PASS_LIVE_UI |
| K02 | BRANCH_MANAGER; sales/import | K01 đã nhập tay11 | Chọn CSV và XLSX thật, cùng tổng, tăng12/giảm9/về11, partial errors, retry cùng dialog khi offline, mở dialog mới chủ động | Một tổng/ngày; cùng retry giữ key, submission mới có key mới; file/draft giữ sau lỗi | Một sale11, balance1020, ledger đối chiếu | PASS_LIVE_UI |
| K03-expiry | BRANCH_MANAGER A/B; inventory | Các lô hết hạn/nguyên liệu riêng, ngày thật | Hủy vật lý bằng UI/dblclick, kiểm khả dụng và phân quyền | Hết hạn không dùng được; một sự kiện hủy, không xóa lịch sử | Lot/ledger/branch scope trong JSON | PASS_LIVE_UI |
| K03 | BRANCH_MANAGER; inventory + sales | Bảng số kỳ vọng viết trước; mốc ngày thật−3/−2; tạo lô qua form ngày | Lô EARLY500, LATER300, EXPIRED100; kiểm kê900, bán4 FEFO500+220, hủy100, chỉnh đếm80→70, kiểm kê1090; sửa sale4→5→4 muộn | Trước workshop:900+3000−1090=2810; lý thuyết2700; waste100; loss10. Sau POS muộn tồn hiện tại vẫn1090 | COUNT_RECONCILIATION ±180 tham chiếu count; báo cáo hiển thị UI | PASS_LIVE_UI |
| K04 | BRANCH_MANAGER A/B; inventory | Nguyên liệu điều chuyển riêng1000 tại A | A gửi600; B xem in-transit/chưa dùng; nhận550; dblclick | A400; B trước nhận0, sau550; thiếu50, lịch sử còn | Transfer1, cross-branch receive404 bổ sung API | PASS_LIVE_UI |
| K05 | BRANCH_MANAGER; inventory/workshop | Hai máy cùng loại và hold nguyên liệu | Báo hỏng lần lượt, xem món/workshop; sửa một máy khi hold còn; bỏ hold rồi sửa máy còn lại | Máy cuối hỏng chặn; sửa máy không xóa lý do thiếu nguyên liệu | Hai asset gốc phục hồi WORKING; thiết bị riêng W05d vẫn BROKEN có chủ ý | PASS_LIVE_UI |
| K06 | TRAINER; `/trainer/workshops`, inventory | Counter1090 sau K03 | Ghi sử dụng200, gửi lặp200, chỉnh150; đếm đóng940; xem báo cáo hai mốc | 1090→890→890→940; doanh số không tăng | Actual2960/theory2700/workshop150/waste100/loss10; ledger chênh lệch | PASS_LIVE_UI |

Giới hạn K02: offline xảy ra **trước commit**. Lượt này không giả lập mất response sau commit và không mượn kết quả lịch sử để ghi UI pass cho tình huống đó. Import receipt hiển thị không tự chứng minh URL import-result riêng đã được mở; inventory đánh dấu URL đó NOT_RUN.

## W01–W06

| Case ID | Role / Route | Dữ liệu chuẩn bị | Thao tác UI | Expected / actual | Readback | Trạng thái |
|---|---|---|---|---|---|---|
| W01-authoring | TRAINER → RD_MANAGER; `/trainer/courses`, `/rd-manager/courses/:id` | Seed catalog/SOP5; không API authoring khóa chính | Tạo PRODUCT, hai workshop, bảy module/content/quiz; gửi, bị trả, sửa, gửi và duyệt | PUBLISHED, requirements3/4; nội dung còn sau F5 | Course5 | PASS_LIVE_UI |
| W01-roster/W01 | BRANCH_MANAGER → TRAINING_MANAGER → TRAINER → hai TRAINEE; workshops | Hai user mới bằng API; không học INDUCTION | Lập giờ/phòng/địa chỉ/sức chứa, giao khóa/chọn hai enrollment vào roster trước trainer; phân/nhận; học viên xem lịch | Sessions15/16 có đủ hai người và thông tin dạy | Main manifest + session/roster readback | PASS_LIVE_UI |
| W02 | BM hai context, TM, TRAINER; workshops | Session riêng capacity1 và trainer khác nhánh | Hai BM tranh chỗ cuối; thêm trùng; thử trainer khác nhánh/thiếu chứng chỉ; từ chối/đổi/nhận; lịch trainer/phòng trùng; mở session B | 204/409, tối đa1; duplicate không tăng; chặn409 có lý do, focus lỗi/draft chọn còn; roster không mất | Sessions20/21/22; cross-scope API404 | PASS_LIVE_UI |
| W03 | TRAINEE21 → TRAINER5 độc lập; learning/notifications/assessment/certificates | Main course/sessions như trên; MP4 tổng hợp thật | Học bài/quiz, đủ workshop, đề nghị thi, trainer nhận reference/đặt lịch, chọn uploadvideo, mở/phát, chấm; F5/login lại | Certificate12 đúng user21/SOP5; chỉ một certificate; INDUCTION0% | Enrollment30 PASSED, certificate12 VALID | PASS_LIVE_UI |
| W04 | TRAINEE22 → BM → TM/TRAINER; results/workshops/assessment | Main enrollment34; thiếu requirement4 | Learner thấy buổi thiếu/nút thi khóa, tự đề nghị bù; BM xếp đúng makeup23/chọn learner; trainer điểm danh/đạt; learner tự đề nghị thi; trainer đặt lịch | Gate mở, đề nghị/lịch thi tồn tại sau F5; không cấp certificate ngay | Gateeligibletrue, certificates[] | PASS_LIVE_UI |
| W05a | TRAINER/TRAINEE16; `/trainer/workshops`, `/barista/learning/10` | `umwwxvja3w05a`; theory/quiz/requirement còn lại chuẩn bị API | Có mặt, chưa đạt Định lượng, lưu nhận xét; learner thấy kỹ năng/lý do; trainer xác nhận luyện lại | Từ chặn sang eligible, nhận xét hiển thị | Gate enrollment10 | PASS_LIVE_UI |
| W05b | TRAINER/TRAINEE17; workshops/learning14 | `umwwxvm8jw05b`; ca độc lập | Learner xem chờ xác nhận, trainer hoàn tất điểm danh/checklist, learner F5 | Chờ không thành vắng; gate cập nhật | Gate enrollment14 | PASS_LIVE_UI |
| W05c | TRAINEE18/BM/TM/TRAINER; learning18/workshops/assessment | `umwwxvobdw05c`; ca độc lập | Nghỉ có phép, learner thấy còn cần bù; đề nghị, học bù đúng, đề nghị thi/đặt lịch | Có phép không miễn requirement; makeup đúng mở gate | Gate/lịch enrollment18; không cấp certificate | PASS_LIVE_UI |
| W05d | BM/TRAINEE19; inventory/workshops/learning22 | `umwwxvqgaw05d`; asset riêng, buổi gắn máy | Báo hỏng máy, hủy buổi; learner xem trạng thái cần xếp bù | Không ghi học viên vắng vì cửa hàng hủy | Session14 CANCELLED; attendance không bị ABSENT | PASS_LIVE_UI |
| W05e | BM/TRAINER/TRAINEE20; workshops/learning26 | `umwwxvsptw05e`; ca sai kỹ năng + buổi đúng | Dự/đạt buổi sai kỹ năng vẫn thiếu; dự đúng rồi gate mở; thử roster ở SOP5 và SOP13 | Sai skill không thay; SOP5 lọc enrollment26, SOP13 có lựa chọn đúng | Gate26 eligible; `W05e-SOP` chứng minh hai picker | PASS_LIVE_UI |
| W06 | TRAINEE/BM; FE5176 learning/certificates/inventory | Fixture pre024 thực, API5114 schema25 | Mở enrollment1 cũ, nút tiếp tục học; certificate4; F5; tồn batch cũ450 | Không ép workshop snapshot mới; học tiếp/chứng chỉ và tồn cũ giữ | Gate/cert/health + manifest preScripts23 | PASS_LIVE_UI |

W05 không gộp kết quả năm nhánh: mỗi người/course snapshot độc lập. Prerequisite theory/quiz và requirement thứ hai của W05 được hoàn thành bằng API để cô lập gate; **không tuyên bố phần học đó là UI**. W03/W04 chính thực sự học/quiz qua UI. Học viên gửi đề nghị chứ không tự tạo lịch, chấm điểm hoặc cấp chứng chỉ; trainer vẫn đặt lịch và đánh giá theo quyền hiện tại.

## Hồi quy và những phần chưa nghiệm thu

| Case ID | Role / Route | Chuẩn bị / thao tác UI | Expected / actual và readback | Trạng thái |
|---|---|---|---|---|
| REG-ADMIN/RD_SPECIALIST/RD_MANAGER/TRAINER/TRAINEE/BRANCH_MANAGER/QUALITY_AUDITOR/TRAINING_MANAGER | Tám prefix theo role | Form login; mở toàn bộ154 sidebar links, heading/quyền; F5 một số trang; logout/deep-link bị đưa về login | Mỗi role mở được menu của mình. Chỉ read coverage; không suy CRUD/provider từ heading | PASS_LIVE_UI |
| REG-IDENTITY-SELF-DENIAL | TRAINEE/TRAINER; certificate/workshop | Cùng browser logout/đổi hai learner | Identity thứ hai không lộ certificate/participant cũ; self-evaluation403 là kiểm tra BE bổ sung, không giả thành thao tác UI | PASS_LIVE_UI |
| REG-SOP | RD_SPECIALIST/RD_MANAGER; recipes/versions | Tạo recipe/SOP bằng tay, validate, reject bước, sửa, review/release | Version15 RELEASED/immutable sau F5; toàn bộ principal mutation UI | PASS_LIVE_UI |
| REG-BULK | TRAINING_MANAGER; assignments |23 user API prerequisite; chọn qua page1/page2/search/refetch, mixed và giao lặp qua UI | Lần đầu1new/2already; lặp0new/3already; selection giữ, không duplicate enrollment | PASS_LIVE_UI |
| REG-RESET | TRAINEE/TRAINING_MANAGER; quiz/enrollments | Hai quiz trượt chuẩn bị API; lần3 thật UI khóa; TM reset UI, learner mở/học bài trong cycle mới | Enrollment144 được reset; lịch sử không tự hoàn thành cycle mới | PASS_LIVE_UI |
| REG-LECTURE-VIDEO | TRAINER/RD_MANAGER/TRAINEE; courses/learning | Course7 content/questions và user/assignment API prerequisites; lưu URL bài giảng/duyệt/phát UI | Lesson56 phát thật, F5 vẫn chưa hoàn thành; không phải video minh chứng thi | PASS_LIVE_UI |
| REG-QUALITY | QUALITY_AUDITOR; branch-audits/corrective-actions | Fresh employee API; tạo audit/upload PNG thật, start, close chặn, giao học lại, close chặn, miễn có lý do, close | Ảnh decode sau F5; hai409 giữ note; action CLOSED, obligation EXEMPTED. Không tuyên bố đã thi học lại cho nhân viên này | PASS_LIVE_UI |
| REG-QUALITY-PHOTO-REQUIRED | QUALITY_AUDITOR | Contract `AuditItemRequest.EvidenceUrl` tùy chọn, không có `evidenceRequired` hay rule bắt buộc theo criterion; audit critical không ảnh đã được BE nhận | Không tự thêm chính sách mới để ép case; nhánh “ảnh bắt buộc” không tồn tại theo contract hiện tại | NOT_RUN |
| REG-PILOT | RD_MANAGER/BM; pilots/launch | Tạo pilot1 qua UI26/11–03/12; start, readiness/evaluation, thử go-live409, F5; BM xem LIVE khác | RUNNING/decisionnull/coveragefalse; existing LIVE recipe12 không đồng nghĩa có ROLLOUT | PASS_LIVE_UI |
| REG-PILOT-DECISION | RD_MANAGER; pilots/1 | Ngày thực tế26/11, chưa hết03/12 | Chưa được ENDED/ghi quyết định; không đổi đồng hồ, không ghi đè pilot cũ | BLOCKED_TIME |
| REG-IMPACT | Hai RD_MANAGER contexts; impact/run | SOP15 UI; course6 được author/publish API giữa preview để gây stale | UI commit cũ409 IMPACT_STALE; phân tích lại/xem course; cùng run200/409; cả hai phục hồi “Đã áp dụng” sau F5; course6 OUT_OF_DATE | PASS_LIVE_UI |
| REG-RESPONSIVE-KEYBOARD | BM/TRAINER/TRAINEE/TM |1440/768/390/360: kho, dialog doanh số, roster, điểm danh, gate; Tab, submit sai đơn vị | Không tràn document; lỗi focus/draft giữ/refetch; lot sai không tạo; TM không hiện count-report/Sales ngoài quyền | PASS_LIVE_UI |
| REG-PROVIDERS | Tám role inbox/push/AI surfaces | Menu đọc đã mở; W03/W04 reference in-app thực | Không gửi/khẳng định external AI, SMTP, Web Push hoặc Cloudinary. Teaching direct URL và practical file là hai luồng riêng | NOT_RUN |

Các khoảng trống còn lại được đánh dấu cụ thể ở inventory: CRUD tài khoản/chi nhánh/catalog/settings; lifecycle lớp đào tạo cũ khác workshop; mọi bộ lọc/báo cáo tùy ý; URL detail của role chưa chọn record; URL video/import riêng; retraining bằng kỳ thi mới thay cho miễn; quyết định pilot sau ngày kết thúc và external delivery. Chúng chưa có thao tác độc lập trong follow-up này; việc menu mở hoặc API suite qua không đủ nâng thành UI pass. Không còn lỗi tái hiện ở các case chính được ghi PASS; điều này không phủ nhận phần chưa nghiệm thu.

## Lỗi và khoảng trống đã sửa, bằng chứng retest

| Vấn đề tái hiện | Nguyên nhân / sửa | Retest |
|---|---|---|
| Learner đủ workshop/quiz không có thao tác đề nghị học bù/thi | Bổ sung `LearningRequests` UI và GET/POST own-enrollment requests. BE kiểm ownership, current cycle, gate/quiz/open appointment; khóa và dedup; audit + in-app reference. Không tạo lịch/điểm/chứng chỉ tự động | W05c/W05e/W04/W03 và LearningRequestApiTests |
| POST request mới500 | LINQ dùng thuộc tính `IsActive` không map EF; thay điều kiện mapped `Status == Active` | API14 targeted, API622 toàn bộ và W05c/e UI |
| Lỗi roster/conflict không được focus | Đưa thông báo lỗi vào alert riêng, focus bằng effect sau render; thử timer0 vẫn hụt nên đã sửa tiếp | W02 final2:409 có lý do, selected draft giữ, focus đúng |
| Đổi session/khả năng điều chỉnh sức chứa | Form reschedule có capacity, key theo session tránh draft của buổi trước | W01 roster và W02/keyboard |
| Báo cáo hai kiểm kê/dated count có API nhưng thiếu UI | `StockPeriodPanel` dùng contract sẵn, count/report riêng; choices nguyên liệu hẹp. Chỉ render theo quyền, TM không bị gọi report/Sales ngoài quyền | K03/K06 và REG-RESPONSIVE-KEYBOARD |
| Notification đề nghị thi chưa có reference | Thêm PRACTICAL_REQUEST và route đến assessment; gửi theo nhánh/trainer hợp lệ | W03/W04 + API targeted |

Giữ nguyên assertion nghiệp vụ. Những lần dừng do **test harness** cũng được giữ log: Unicode qua PowerShell, selector khớp hai phần tử, chưa chờ React/render hoặc details đang đóng, native confirm chưa accept, giả định sai Mine là paged thay vì array, helper login giả định chỉ về dashboard, helper submit pilot chờ200 thay201, biến fixture recipe sai tên. Đây không phải lỗi BE được “sửa” bằng nới invariant. Lịch makeup thử đầu trùng lớp seed bị409 đúng; đã đổi giờ qua UI sang ngày thực tế−2. Trùng PRODUCT/SOP bị từ chối đúng, đổi sang SOP5 còn trống.

W03 principal học/quiz/upload/chấm đã thực hiện trong `ui-main-completion2.log`, rồi assertion readback Mine sai shape làm test dừng **sau cấp certificate**. `ui-main-completion3.log` sửa shape và mở lại/F5/login/phát video để kiểm dữ liệu đã lưu; không cấp certificate thứ hai. K03, impact, pilot và lecture cũng dùng checkpoint dữ liệu đã tạo khi retest selector/harness. Không tuyên bố một lần chạy sạch từ DB rỗng cho toàn bộ file.

## Kiểm tra thực sự chạy ở lượt này

- API **622/622**, skipped0: `ui-acceptance-api622.log`,8.8424 phút; gồm222 endpoint authorization matrix và API request mới. Targeted **14/14** ở `ui-fix-tests3.log` là lần kiểm nhỏ riêng, không cộng thành636 test độc lập.
- Domain **482/482**, failed0/skipped0, **đã chạy lại**, `ui-domain482.log`.
- FE **100** adapter checks mới (37 integration +36 authoring +27 session); typecheck, lint, E2E TypeScript và production build qua trong `ui-fe-final2.log`. Đây là checks cô lập, không phải100 UI flow.
- Playwright Chromium headed, workers1, retries0, không skip trong các lệnh `--grep` đã chọn. Các log kết quả cuối bên dưới ghi **35 test executions thành công**:34 UI scenarios và1 API-preparation scenario. Không gọi đây là35/35 của một full-suite run. Ba log mixed có1failed riêng; identity/reset đã chạy lại qua. Log W03 principal trước sửa helper có2failed; mọi log thất bại còn nguyên và hash được liệt kê trong JSON.
- Evidence có38 ID `PASS_LIVE_UI`,1 `PASS_LIVE_API`,1 `BLOCKED_TIME`,2 `NOT_RUN`. ID con K/W và154 lượt đọc menu không được cộng thành test count. 256 hàng inventory là coverage theo route/role, không phải248 ca thành công.
- Các con số621/482/100 trong tài liệu trước là baseline lịch sử. Số482/100 giống về giá trị nhưng có log chạy mới nêu trên.

| Log kết quả cuối (gốc `D:/capstone/BrewForge-task-artifacts`) | Passed | Ghi chú |
|---|---:|---|
| ui-w05-first.log |3| PREP API +W05a/b |
| ui-w05-retest2.log |3| W05c/e/d |
| ui-k01.log |1| K01 |
| ui-k02-operations.log |2| Expiry/K04/K05 +K02 |
| ui-k03-numeric-final.log |1| K03 checkpoint/resume |
| ui-k06.log |1| K06 |
| ui-main-authoring6.log |1| W01 course return/revise |
| ui-main-roster7.log |1| Roster/missing cert |
| ui-main-completion3.log |2| W04 +W03 retention |
| ui-w02-race-final2.log |1| Capacity/conflicts/focus |
| ui-role-inventory2.log |8| Tám role,154 menu reads |
| ui-w06-final.log |1| Legacy source23 |
| ui-quality2.log |1| Optional image/waiver close |
| ui-sop-identity2.log |1| SOP passed; identity failed trong cùng log, retest bên dưới |
| ui-bulk-reset.log |1| Bulk passed; reset failed trong cùng log, retest bên dưới |
| ui-identity-reset3.log |2| Identity/reset retest passed |
| ui-scope-identity.log |1| W05e-SOP passed; identity failed trong cùng log, retest bên trên |
| ui-responsive-impact-final.log |2| Responsive +impact |
| ui-pilot-final2.log |1| Pilot checkpoint/resume |
| ui-lecture-final.log |1| Teaching video checkpoint/resume |

## Lệnh chạy và mở lại

Các script test có mutation, không chạy mù toàn bộ file trên dữ liệu đã hoàn tất. Giữ manifest/checkpoint; chọn `--grep` đúng phase. Trạng thái certificate/publication là có chủ ý, không reset để ép suite sạch. Muốn chạy toàn bộ từ đầu cần DB UUID mới bằng test factory và thư mục artifact riêng; spec hiện tại trỏ artifact cố định nên phải đổi cùng manifest trước khi chạy.

```powershell
# Từ D:/capstone/BrewForge/frontend; FE5177 đang phục vụ API5115
$env:E2E_UI_ACCEPTANCE='true'
$env:E2E_BASE_URL='http://localhost:5177'
$env:E2E_API_BASE_URL='http://localhost:5115'
npx.cmd playwright test e2e/branch-workshop-acceptance.spec.ts --grep 'REG menu inventory|REG responsive'
```

Các phase đã chạy: `PREP W05` → `W05a|W05b` → `W05c|W05d|W05e a different` → `K01` → `K03 K04 K05|K02` → `K03 FEFO` → `K06` → `W01 course` → `W01 branch roster` → `W01 W02 main|W03 independent` → `W02 two managers` → các `REG` độc lập và `W05e incompatible`. Một số phase đã hoàn tất không có ý nghĩa lặp toàn bộ; chi tiết nguồn và checkpoint nêu trong từng case/log.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npx.cmd tsc --project e2e/tsconfig.json --noEmit
npm.cmd test
npm.cmd run build
# Từ root; artifacts mới ngoài output đang chạy
dotnet test backend/tests/BrewForge.Domain.Tests --artifacts-path D:/capstone/BrewForge-task-artifacts/recheck-domain
dotnet test backend/tests/BrewForge.Api.Tests --artifacts-path D:/capstone/BrewForge-task-artifacts/recheck-api
```

W06: đặt `E2E_UI_ACCEPTANCE=true`, `E2E_BASE_URL=http://localhost:5176`, `E2E_API_BASE_URL=http://localhost:5114`, chạy `branch-workshop-compatibility.spec.ts`. Host legacy đang giữ DB của manifest cũ. Local teaching fixture5116 chỉ phục vụ thư mục `ui-lecture-media`, không phục vụ manifests hay private evidence.

Khởi động lại **host test5115** nếu nó tắt: từ root, đặt `BREWFORGE_DEMO_ARTIFACTS=D:/capstone/BrewForge-task-artifacts/ui-acceptance-20261126`, `BREWFORGE_TEST_DB` đến PostgreSQL loopback test đã cấu hình; chạy `dotnet run --project backend/tools/BranchWorkshopDemo --artifacts-path <thư mục build mới> -- resume`. Không thêm `prepare-branch-b` hoặc `certify-main-trainer` khi chỉ mở lại. Không dùng lệnh này cho API5113. FE dùng biến process `VITE_API_BASE_URL=http://localhost:5115`; không ghi `.env` thật. Muốn xem dataset thành công cũ dùng manifest ở gốc artifacts và resume cùng guard, sau khi dừng đúng **host test5115** đang giữ cổng.

Nguồn principal: [acceptance spec](../e2e/branch-workshop-acceptance.spec.ts), [compatibility spec](../e2e/branch-workshop-compatibility.spec.ts). Bằng chứng đã lọc token/password/storage; raw logs ở artifacts, không đưa credential vào tài liệu.
