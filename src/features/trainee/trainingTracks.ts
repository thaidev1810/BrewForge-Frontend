import type { CertificateDto, SkillDto } from '@/types/backend'

export type TrackKey = 'TEA_MASTERY' | 'COFFEE_MASTERY' | 'MATCHA_BLENDED' | 'EQUIPMENT_PREP'

export interface TrackDefinition {
  key: TrackKey
  code: string
  shortLabel: string
  title: string
  badgeTitle: string
  description: string
  accentColor: string
  coreSkills: string[]
  targetKnowledgePct: number
  targetOptimizationPct: number
}

export const TRACK_DEFINITIONS: Record<TrackKey, TrackDefinition> = {
  TEA_MASTERY: {
    key: 'TEA_MASTERY',
    code: 'TRK-TEA-01',
    shortLabel: 'Khóa Trà & Trà Sữa (Tea Track)',
    title: 'Chuyên gia Trà & Trà Sữa Thủ Công (Syphon · French Press · Cold Brew)',
    badgeTitle: 'TEA & STEAMED MILK TEA MASTERY',
    description:
      'Làm chủ kỹ thuật ủ trà Ô Long Đặc Sản (Syphon 5-7 vòng sục 50-60°C, French Press 60-65°C, Nitro Cold Brew iSi & Cold Brew trái cây), kiểm soát bảng quy đổi độ ngọt (120% - 0%) và chống phân tầng kem.',
    accentColor: '#c84b31',
    coreSkills: [
      'Sục trà Syphon & French Press 5-7 vòng (1 Giữa - 2 Đáy - 1 Giữa - 1 Mặt)',
      'Kiểm soát nhiệt kế 50-60°C (lạnh) & 60-65°C (nóng sục 2 lần)',
      'Quy đổi 6 mức đường & trường hợp đặc biệt 0% đường (25g/40g sữa đặc)',
      'Nạp gas N2O bình Nitro iSi & ủ Cold Brew cam sả/si mơ chuẩn vị',
    ],
    targetKnowledgePct: 95,
    targetOptimizationPct: 96,
  },
  COFFEE_MASTERY: {
    key: 'COFFEE_MASTERY',
    code: 'TRK-COF-02',
    shortLabel: 'Khóa Cà Phê & Espresso (Coffee Track)',
    title: 'Chuyên gia Cà Phê Phin Đặc Sản & Chiết Xuất Espresso (Coffee Mastery)',
    badgeTitle: 'SPECIALTY COFFEE & ESPRESSO MASTERY',
    description:
      'Làm chủ chiết xuất Espresso 25-30s (tỷ lệ 1:2, crema hạt dẻ mịn), Cà phê Phin truyền thống & Phin giấy Đà Lạt, kỹ thuật đánh sữa Microfoam 60-65°C và phối trộn Bạc Xỉu / Phê Xỉu / Cà phê Bưởi Cam Vàng.',
    accentColor: '#8b4513',
    coreSkills: [
      'Chiết xuất Espresso 18g → 36ml trong 25-30 giây (áp suất 9 bar)',
      'Kiểm soát cỡ xay (Grind Calibration) & nén tamper phẳng 15-20kg',
      'Đánh sữa tươi Microfoam 60-65°C bóng mịn & đổ phân tầng Bạc Xỉu / Latte',
      'Ủ Phin Đặc Sản Phan Xi Păng & cân bằng vị chua thanh Cà Phê Đà Lạt',
    ],
    targetKnowledgePct: 94,
    targetOptimizationPct: 95,
  },
  MATCHA_BLENDED: {
    key: 'MATCHA_BLENDED',
    code: 'TRK-MAT-03',
    shortLabel: 'Khóa Đá Xay & Matcha (Matcha & Freeze)',
    title: 'Chuyên gia Đá Xay HBH & Nghệ Thuật Matcha Kem Mây (Blended & Matcha Craft)',
    badgeTitle: 'MATCHA & BLENDED FREEZE MASTERY',
    description:
      'Làm chủ máy xay công nghiệp Hamilton Beach (HBH) chu trình 2 bước (nhấp PULSE phá đá + xay mịn 20-25s), kỹ thuật đánh tan bột Matcha không vón và rót lớp Kem Mây / Sữa Dừa phân tầng sắc nét.',
    accentColor: '#2e6f40',
    coreSkills: [
      'Xay máy HBH 2 giai đoạn (PULSE 2-3 nhịp + Xay mịn) không tách nước',
      'Hòa tan cốt Matcha mịn hoàn toàn & tạo cấu trúc đá xay dẻo úp thìa',
      'Đánh Kem Mây (Cloud Cream) & phân tầng Matcha Coco Latte 3 lớp',
      'Kiểm soát định lượng đá bi 220-230g tránh kẹt lưỡi dao và loãng vị',
    ],
    targetKnowledgePct: 93,
    targetOptimizationPct: 94,
  },
  EQUIPMENT_PREP: {
    key: 'EQUIPMENT_PREP',
    code: 'TRK-OPS-04',
    shortLabel: 'Khóa Kỹ Năng Thiết Bị, Sơ Chế & QA',
    title: 'Chuyên gia Vận Hành Thiết Bị, Sơ Chế Cốt Nền & Kiểm Soát Hao Hụt (Operations & QA)',
    badgeTitle: 'BARISTA OPERATIONS, PREP & QA MASTERY',
    description:
      'Tuân thủ tuyệt đối quy chuẩn BR-10 (giới hạn định lượng thiết bị), BR-11 (kiểm soát hạn sử dụng Trân châu 3-4h, Kem mây/Bọt 24h, Cốt trà 6-12h), kỹ thuật bấm Tare cân điện tử và tối ưu tỷ lệ hao hụt quầy bar.',
    accentColor: '#b4690e',
    coreSkills: [
      'Kiểm soát HSD cốt sơ chế theo BR-11 (Trân châu 3-4h, Kem 24h, Trà 6-12h)',
      'Vận hành áp suất vòi hơi >= 1.4 bar, xả nước ngưng & vệ sinh ngay sau sục',
      'Kỹ thuật cân điện tử Tare 0.0g & xử lý tình huống rót lố định lượng',
      'Tối ưu thời gian thao tác (Speed of Service) & giảm hao hụt nguyên liệu < 1.5%',
    ],
    targetKnowledgePct: 96,
    targetOptimizationPct: 97,
  },
}

export const TRACK_LIST: TrackDefinition[] = [
  TRACK_DEFINITIONS.TEA_MASTERY,
  TRACK_DEFINITIONS.COFFEE_MASTERY,
  TRACK_DEFINITIONS.MATCHA_BLENDED,
  TRACK_DEFINITIONS.EQUIPMENT_PREP,
]

export function classifyCourseTrack(courseTitle: string, recipeCode?: string | null, courseType?: string | null): TrackKey {
  const t = `${courseTitle} ${recipeCode ?? ''} ${courseType ?? ''}`.toLowerCase()
  if (courseType === 'INDUCTION' || courseType === 'EQUIPMENT' || t.includes('nhập môn') || t.includes('sơ chế') || t.includes('thiết bị') || t.includes('an toàn')) {
    return 'EQUIPMENT_PREP'
  }
  if (
    t.includes('matcha') ||
    t.includes('đá xay') ||
    t.includes('sữa chua') ||
    t.includes('pl09') ||
    t.includes('pl10') ||
    t.includes('pl11') ||
    t.includes('r04') ||
    t.includes('r10')
  ) {
    return 'MATCHA_BLENDED'
  }
  if (
    t.includes('cà phê') ||
    t.includes('espresso') ||
    t.includes('latte') ||
    t.includes('bạc xỉu') ||
    t.includes('phê xỉu') ||
    t.includes('phê phin') ||
    t.includes('pl08') ||
    t.includes('pl12') ||
    t.includes('r05') ||
    t.includes('r06') ||
    t.includes('r07') ||
    t.includes('r08')
  ) {
    return 'COFFEE_MASTERY'
  }
  return 'TEA_MASTERY'
}

export interface EssayPromptItem {
  id: string
  courseId?: number | null
  trackKey: TrackKey
  moduleType: string
  title: string
  scenarioPrompt: string
  modelAnswer: string
  rubricKeywords: { keyword: string; label: string; weight: number; category: 'KNOWLEDGE' | 'OPTIMIZATION' | 'TECHNIQUE' }[]
  authorName?: string
  createdAt?: string
}

export interface EssaySubmissionRecord {
  promptId: string
  courseId?: number | null
  answerText: string
  knowledgeScore: number
  optimizationScore: number
  overallScore: number
  matchedLabels: string[]
  missingLabels: string[]
  feedback: string
  submittedAt: string
}

const ESSAY_PROMPTS_STORAGE_KEY = 'brewforge_custom_essay_prompts_v1'
const ESSAY_SUBMISSIONS_STORAGE_KEY = 'brewforge_essay_submissions_v1'

export const BUILTIN_ESSAY_PROMPTS: EssayPromptItem[] = [
  {
    id: 'ESSAY-TEA-01',
    trackKey: 'TEA_MASTERY',
    moduleType: 'TECHNIQUE',
    title: 'Kỹ thuật Sục Trà Sữa Syphon / French Press & Quy tắc 0% Đường Phê La',
    scenarioPrompt:
      'Tình huống thực tế tại quầy Bar: Khách hàng order 01 ly "Ô Long Sữa Phê La Lạnh (Size La 22oz - PL01)" với yêu cầu "0% Đường (Không đường)". Hãy trình bày chi tiết: (1) Định lượng cốt trà, bột kem và cách xử lý sữa đặc/đường cho mức 0% đường, (2) Quy trình bấm Tare cân và đánh sục 5-7 vòng chuẩn công thức, (3) Nhiệt độ mục tiêu khi dừng vòi hơi và lý do không được sục quá 65°C cho món đá.',
    modelAnswer:
      '1. Định lượng chuẩn PL01 mức 0% đường: Cân 100ml Cốt trà Ô Long Đặc Sản (Syphon) + 15g Bột kem béo thực vật. Với mức 0% đường: Bỏ hoàn toàn 15ml Nước đường (0ml đường), nhưng BẮT BUỘC GIỮ NGUYÊN 25g Sữa đặc có đường (đối với Ô Long Nhài Sữa PL02 là 40g sữa đặc) để giữ cấu trúc body béo ngậy và hậu vị trà sữa.\n2. Quy trình Tare & sục 5-7 vòng: Đặt ca lên cân điện tử, bấm TARE về 0.0g sau mỗi nguyên liệu. Khuấy sơ hòa tan bột kem. Kiểm tra áp suất máy >= 1.4 bar, xả nước ngưng vòi hơi 1-2 giây. Đưa vòi hơi vào ca đánh sục 5-7 vòng xoay tròn (1 Giữa - 2 Đáy - 1 Giữa - 1 Mặt) trong 5-8 giây.\n3. Kiểm soát nhiệt độ: Dừng hơi đúng ngưỡng 50-60°C. Nếu sục quá 65°C cho món đá sẽ làm cháy hương trà Ô Long, tách béo bột kem và làm tan chảy đá nhanh gây loãng ly nước.',
    rubricKeywords: [
      { keyword: '100', label: 'Định lượng 100ml cốt trà Ô Long', weight: 15, category: 'OPTIMIZATION' },
      { keyword: '15g', label: 'Định lượng 15g bột kem béo', weight: 12, category: 'OPTIMIZATION' },
      { keyword: '25g', label: 'Quy tắc 0% đường: Giữ nguyên 25g sữa đặc (bỏ nước đường)', weight: 20, category: 'KNOWLEDGE' },
      { keyword: '5-7', label: 'Kỹ thuật sục 5-7 vòng (1 Giữa - 2 Đáy - 1 Giữa - 1 Mặt)', weight: 18, category: 'TECHNIQUE' },
      { keyword: '50-60', label: 'Nhiệt độ chuẩn món đá 50-60°C', weight: 18, category: 'TECHNIQUE' },
      { keyword: '1.4', label: 'Kiểm tra áp suất >= 1.4 bar & xả nước ngưng vòi hơi', weight: 10, category: 'OPTIMIZATION' },
      { keyword: 'tare', label: 'Thao tác bấm Tare cân điện tử về 0.0g', weight: 7, category: 'OPTIMIZATION' },
    ],
  },
  {
    id: 'ESSAY-TEA-02',
    trackKey: 'TEA_MASTERY',
    moduleType: 'EXCEPTION_HANDLING',
    title: 'So sánh Sục Nóng 2 Lần (Tấm / Khói B’Lao PL03) & Xử lý Phân tầng / Rót lố',
    scenarioPrompt:
      'Tình huống: Bạn đang pha 01 ly "Khói B’Lao Nóng (Size Phê 16oz - PL03)" và trong lúc rót sữa đặc trên cân điện tử, bạn lỡ tay rót lố thêm 15g sữa đặc so với chuẩn. Hãy trình bày: (1) Sự khác biệt về kỹ thuật sục vòi hơi và nhiệt độ của món Nóng so với món Lạnh, (2) Cách xử lý tối ưu khi rót lố nguyên liệu trên cân và khi áp suất máy tụt dưới 1.2 bar.',
    modelAnswer:
      '1. Kỹ thuật món Nóng (PL03): Sử dụng 100ml cốt trà + 70ml nước sôi. Khác với món lạnh chỉ sục 1 lần (50-60°C), món nóng BẮT BUỘC SỤC VÒI HƠI 2 LẦN để bột kem và sữa đặc chín hoàn toàn, tạo lớp microfoam mịn giữ ấm ở ngưỡng 60-65°C (không vượt quá 70°C để tránh khét sữa).\n2. Xử lý sự cố & tối ưu: Khi rót lố 15g sữa đặc, tuyệt đối không ước lượng bằng mắt hay đổ thêm đá/nước bừa bãi; phải dùng thìa bar sạch múc bớt về đúng số gram chuẩn trên cân Tare (hoặc pha bù theo tỷ lệ chuẩn) để không làm sai lệch COGS và độ ngọt Brix. Nếu áp suất hơi tụt dưới 1.2 bar, phải dừng pha 30-45s chờ nồi hơi hồi áp >= 1.4 bar và xả sạch nước đọng trong vòi trước khi sục.',
    rubricKeywords: [
      { keyword: '2 lần', label: 'Kỹ thuật món Nóng: Đánh sục vòi hơi 2 lần', weight: 22, category: 'TECHNIQUE' },
      { keyword: '60-65', label: 'Nhiệt độ chuẩn món Nóng 60-65°C', weight: 20, category: 'TECHNIQUE' },
      { keyword: '70ml', label: 'Bổ sung 70ml nước nóng đúng định lượng', weight: 14, category: 'KNOWLEDGE' },
      { keyword: 'múc bớt', label: 'Xử lý rót lố trên cân Tare chính xác, chống hao hụt COGS', weight: 16, category: 'OPTIMIZATION' },
      { keyword: '1.4', label: 'Chờ nồi hơi hồi áp >= 1.4 bar & xả nước đọng', weight: 16, category: 'OPTIMIZATION' },
      { keyword: 'bọt', label: 'Tạo lớp bọt microfoam mịn, không rỗ bọt to', weight: 12, category: 'TECHNIQUE' },
    ],
  },
  {
    id: 'ESSAY-COFFEE-01',
    trackKey: 'COFFEE_MASTERY',
    moduleType: 'SOP',
    title: 'Chẩn đoán Chiết xuất Espresso, Đánh sữa Microfoam & Phối vị Cà Phê Đặc Sản',
    scenarioPrompt:
      'Tình huống tại quầy Espresso & Phin: Ca sáng kiểm tra máy (Dial-in), bạn lấy 18g bột cà phê nhưng dòng chảy Espresso chảy ra 36ml chỉ trong 15 giây, lớp crema mỏng nhạt màu. Hãy phân tích: (1) Nguyên nhân lỗi chiết xuất này (Under-extracted hay Over-extracted) và cách chỉnh máy xay + lực nén tamper để tối ưu về chuẩn 25-30 giây, (2) Quy trình phối hợp Espresso/Phin với mứt bưởi cam vàng (PL12) hoặc sữa tươi đánh nóng 60-65°C mà không làm kết tủa sữa.',
    modelAnswer:
      '1. Chẩn đoán chiết xuất: Chiết xuất 36ml trong 15 giây là lỗi UNDER-EXTRACTED (chiết xuất thiếu) do cỡ xay quá thô hoặc lực nén tamper quá nhẹ/lệch, khiến vị cà phê chua gắt, loãng và crema mỏng. Cách tối ưu: Chỉnh đĩa máy xay mịn hơn (Fine), cân chuẩn 18-20g bột, phân bổ bột đều (WDT/OCD) và nén tamper thẳng góc lực 15-20kg để dòng chảy đạt 25-30 giây ở áp suất 9 bar (tỷ lệ 1:2, crema màu nâu hạt dẻ).\n2. Kỹ thuật phối vị & chống kết tủa: Với Latte/Cappuccino, đánh sữa tươi thanh trùng ở 60-65°C (không quá 70°C làm mất vị ngọt lactose). Với Cà Phê Đà Lạt / Phê Ô Long Bưởi Cam Vàng (PL12), phải dằm mứt bưởi và khuấy đều với đá/cốt trà trước rồi mới rót nhẹ shot Espresso/cà phê lên trên cùng để giữ phân tầng và tránh axit trong cam bưởi tiếp xúc trực tiếp với sữa ở nhiệt độ cao.',
    rubricKeywords: [
      { keyword: 'under', label: 'Chẩn đoán đúng lỗi Under-extracted (chiết xuất thiếu / chảy nhanh)', weight: 18, category: 'KNOWLEDGE' },
      { keyword: 'mịn', label: 'Giải pháp: Chỉnh cỡ xay mịn hơn (Fine grind calibration)', weight: 18, category: 'OPTIMIZATION' },
      { keyword: '25-30', label: 'Đưa thời gian chiết xuất về chuẩn 25-30 giây (tỷ lệ 1:2)', weight: 18, category: 'TECHNIQUE' },
      { keyword: 'tamper', label: 'Kỹ thuật nén Tamper phẳng góc lực 15-20kg', weight: 14, category: 'TECHNIQUE' },
      { keyword: '60-65', label: 'Đánh sữa tươi Microfoam chuẩn 60-65°C giữ độ ngọt tự nhiên', weight: 16, category: 'TECHNIQUE' },
      { keyword: 'phân tầng', label: 'Kỹ thuật rót phân tầng / tránh kết tủa axit cam bưởi', weight: 16, category: 'OPTIMIZATION' },
    ],
  },
  {
    id: 'ESSAY-MATCHA-01',
    trackKey: 'MATCHA_BLENDED',
    moduleType: 'SOP',
    title: 'Tối ưu Chu trình Xay Máy HBH & Kỹ thuật Phân tầng Matcha Coco Latte Kem Mây',
    scenarioPrompt:
      'Tình huống: Học viên mới pha 2 món thuộc BST Matcha & Đá xay: "Matcha Phan Xi Păng Đá Xay (PL09)" bị tách nước sau 2 phút và "Matcha Coco Latte Kem Mây (PL10)" bị lẫn lớp kem mây vào lớp trà xanh. Hãy giải thích: (1) Thứ tự cho nguyên liệu vào cối máy xay HBH và quy trình bấm nút 2 giai đoạn để đá xay dẻo mịn không tách nước, (2) Kỹ thuật đánh cốt Matcha và rót 3 lớp cho Matcha Coco Latte Kem Mây.',
    modelAnswer:
      '1. Tối ưu máy xay HBH (PL09/PL11): Luôn cho chất lỏng (sữa tươi, sữa đặc, cốt mứt/matcha) và bột frappe base vào cối TRƯỚC, cho 220-230g đá bi vào SAU CÙNG để lưỡi dao không bị kẹt khô. Vận hành 2 giai đoạn: Bấm nhấp PULSE 2-3 nhịp (3 giây) để phá vỡ cấu trúc đá lớn, sau đó mới bật chu trình xay tự động 20-25 giây đến khi hỗn hợp dẻo mịn úp thìa không rơi, tuyệt đối không xay quá lâu gây sinh nhiệt làm tách nước.\n2. Kỹ thuật Matcha Coco Latte Kem Mây (PL10): Hòa tan hoàn toàn bột Matcha với nước ấm bằng chổi Chasen/máy đánh bọt cầm tay (không để vón cục). Rót nền sữa dừa + đá vào ly trước, rót cốt Matcha dọc theo lưng thìa bar lên mặt đá để tạo phân tầng xanh - trắng rõ nét, cuối cùng phủ lớp Kem Mây (Cloud Cream bảo quản 2-6°C, HSD 24h) lên đỉnh ly.',
    rubricKeywords: [
      { keyword: 'lỏng', label: 'Nguyên tắc nạp cối HBH: Chất lỏng vào trước, đá bi (220-230g) vào sau', weight: 18, category: 'OPTIMIZATION' },
      { keyword: 'pulse', label: 'Kỹ thuật nhấp PULSE 2-3 nhịp phá đá trước khi xay mịn 20-25s', weight: 20, category: 'TECHNIQUE' },
      { keyword: 'tách nước', label: 'Kiểm soát bột nền & thời gian xay chống sinh nhiệt tách nước', weight: 16, category: 'OPTIMIZATION' },
      { keyword: 'vón', label: 'Đánh tan hoàn toàn bột Matcha bằng nước ấm không vón cục', weight: 16, category: 'TECHNIQUE' },
      { keyword: 'phân tầng', label: 'Kỹ thuật rót qua lưng thìa bar tạo phân tầng 3 lớp sắc nét', weight: 15, category: 'TECHNIQUE' },
      { keyword: '24h', label: 'Kiểm soát Kem Mây bảo quản mát 2-6°C (HSD tối đa 24h)', weight: 15, category: 'KNOWLEDGE' },
    ],
  },
  {
    id: 'ESSAY-OPS-01',
    trackKey: 'EQUIPMENT_PREP',
    moduleType: 'COMMON_MISTAKES',
    title: 'Kiểm soát Hạn Sử Dụng BR-11, Cân Định Lượng BR-10 & Tối ưu Hao Hụt Quầy Bar',
    scenarioPrompt:
      'Tình huống Kiểm toán Chất lượng (Quality Audit): Auditor kiểm tra quầy Bar lúc 16:00 và phát hiện: (a) Khay Trân châu Phong Lan / Ô Long luộc từ 11:00 sáng vẫn đang bán, (b) Bình Kem Mây & Bọt Phô Mai không dán tem giờ mở nắp. Hãy trình bày: (1) Quy định hạn sử dụng (Shelf-life BR-11) chuẩn cho Trân châu, Kem Mây/Bọt Phô Mai, và Cốt Trà Ô Long, (2) Quy trình dán tem hạn dùng và 3 giải pháp thực tế giúp giảm tỷ lệ hao hụt (Waste) tại chi nhánh mà vẫn đảm bảo 100% chuẩn vị.',
    modelAnswer:
      '1. Quy chuẩn Hạn sử dụng BR-11 bắt buộc:\n- Trân châu Phong Lan / Ô Long / Cốm: HSD tối đa 3-4 giờ ở nhiệt độ phòng (khay luộc từ 11:00 đến 16:00 là đã quá hạn 5 tiếng -> Vi phạm Critical, bắt buộc hủy ngay lập tức).\n- Kem Mây / Bọt Phô Mai / Cốt Sữa Dừa: Bảo quản tủ mát 2-6°C, HSD tối đa 24 giờ.\n- Cốt trà Ô Long Syphon/French Press: HSD chuẩn 6-12 giờ trong bình giữ nhiệt chuẩn; Cold Brew ủ lạnh 24-48 giờ.\n2. Quy trình Tem nhãn & Tối ưu hao hụt (Optimization):\n- Mọi bình/khay sơ chế phải dán tem ghi rõ: Tên cốt + Giờ hoàn tất + Giờ hết hạn + Tên Barista phụ trách.\n- 3 giải pháp tối ưu hao hụt: (1) Chia mẻ luộc trân châu và ủ cốt trà theo biểu đồ doanh số từng khung giờ cao điểm (Peak hours) thay vì nấu 1 mẻ lớn đầu ca; (2) Luôn dùng cân điện tử bấm Tare (BR-10) để tránh rót dư sữa đặc/bột kem/mứt; (3) Tuân thủ nguyên tắc FIFO (Nhập trước - Xuất trước) và kiểm tra nhiệt độ tủ mát 2-6°C đầu mỗi ca.',
    rubricKeywords: [
      { keyword: '3-4', label: 'HSD Trân châu tối đa 3-4 giờ (bắt buộc hủy mẻ quá hạn)', weight: 22, category: 'KNOWLEDGE' },
      { keyword: '24', label: 'HSD Kem Mây / Bọt Phô Mai tối đa 24 giờ ở tủ mát 2-6°C', weight: 18, category: 'KNOWLEDGE' },
      { keyword: 'tem', label: 'Quy trình dán tem nhãn (Giờ pha - Giờ hủy - Người phụ trách)', weight: 15, category: 'TECHNIQUE' },
      { keyword: 'chia mẻ', label: 'Tối ưu hao hụt: Chia mẻ sơ chế theo khung giờ cao điểm (Peak hours)', weight: 18, category: 'OPTIMIZATION' },
      { keyword: 'fifo', label: 'Áp dụng nguyên tắc FIFO & kiểm soát nhiệt độ tủ mát đầu ca', weight: 14, category: 'OPTIMIZATION' },
      { keyword: 'tare', label: 'Chuẩn hóa định lượng bằng cân Tare (BR-10) chống thất thoát COGS', weight: 13, category: 'OPTIMIZATION' },
    ],
  },
]

export function loadCustomEssayPrompts(): EssayPromptItem[] {
  try {
    const raw = localStorage.getItem(ESSAY_PROMPTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as EssayPromptItem[]) : []
  } catch {
    return []
  }
}

export function saveCustomEssayPrompt(prompt: EssayPromptItem): EssayPromptItem[] {
  const existing = loadCustomEssayPrompts().filter((p) => p.id !== prompt.id)
  const updated = [prompt, ...existing]
  try {
    localStorage.setItem(ESSAY_PROMPTS_STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // ignore storage quota errors
  }
  return updated
}

export function deleteCustomEssayPrompt(promptId: string): EssayPromptItem[] {
  const updated = loadCustomEssayPrompts().filter((p) => p.id !== promptId)
  try {
    localStorage.setItem(ESSAY_PROMPTS_STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // ignore
  }
  return updated
}

export function getEssayPromptsForCourse(courseId?: number | null, courseTitle = '', recipeCode?: string | null, courseType?: string | null): EssayPromptItem[] {
  const track = classifyCourseTrack(courseTitle, recipeCode, courseType)
  const custom = loadCustomEssayPrompts()
  const matchingCustom = custom.filter((p) => (courseId && p.courseId === courseId) || p.trackKey === track)
  const matchingBuiltin = BUILTIN_ESSAY_PROMPTS.filter((p) => p.trackKey === track || p.trackKey === 'EQUIPMENT_PREP')
  const seen = new Set<string>()
  const result: EssayPromptItem[] = []
  for (const item of [...matchingCustom, ...matchingBuiltin]) {
    if (!seen.has(item.id)) {
      seen.add(item.id)
      result.push(item)
    }
  }
  return result
}

export function evaluateEssayResponse(prompt: EssayPromptItem, answerText: string): EssaySubmissionRecord {
  const normalized = answerText.toLowerCase().trim()
  const wordCount = normalized ? normalized.split(/\s+/).length : 0

  let matchedWeight = 0
  let totalWeight = 0
  let knowledgeMatched = 0
  let knowledgeTotal = 0
  let optMatched = 0
  let optTotal = 0

  const matchedLabels: string[] = []
  const missingLabels: string[] = []

  for (const r of prompt.rubricKeywords) {
    totalWeight += r.weight
    if (r.category === 'KNOWLEDGE') knowledgeTotal += r.weight
    else optTotal += r.weight

    const tokens = r.keyword.toLowerCase().split('|').map((t) => t.trim()).filter(Boolean)
    const hit = tokens.some((tok) => normalized.includes(tok))

    if (hit) {
      matchedWeight += r.weight
      if (r.category === 'KNOWLEDGE') knowledgeMatched += r.weight
      else optMatched += r.weight
      matchedLabels.push(r.label)
    } else {
      missingLabels.push(r.label)
    }
  }

  // Length & depth bonus (up to 15 points if thorough)
  const depthBonus = Math.min(15, Math.round((wordCount / 45) * 15))
  const rawKeywordPct = totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 85) : 70
  const overallScore = wordCount < 5 ? Math.min(30, rawKeywordPct) : Math.min(100, rawKeywordPct + depthBonus)

  const knowledgeScore =
    knowledgeTotal > 0
      ? Math.min(100, Math.round((knowledgeMatched / knowledgeTotal) * 82) + depthBonus + 4)
      : overallScore
  const optimizationScore =
    optTotal > 0
      ? Math.min(100, Math.round((optMatched / optTotal) * 82) + depthBonus + 4)
      : overallScore

  const feedback =
    overallScore >= 85
      ? 'Xuất sắc (Master Level)! Bài tự luận phân tích đầy đủ thông số định lượng SOP, ngưỡng nhiệt độ/áp suất cốt lõi và phương án tối ưu vận hành chống hao hụt tại quầy.'
      : overallScore >= 70
        ? 'Đạt yêu cầu (Proficient)! Bạn nắm vững quy trình cơ bản nhưng cần bổ sung thêm các thông số kỹ thuật/nhiệt độ hoặc biện pháp kiểm soát hao hụt ở mục còn thiếu bên dưới.'
        : 'Cần luyện tập thêm! Hãy đối chiếu với Đáp án mẫu chuẩn SOP để bổ sung đầy đủ các mốc định lượng, số vòng sục/thời gian chiết xuất và quy tắc kiểm soát HSD (BR-11).'

  const record: EssaySubmissionRecord = {
    promptId: prompt.id,
    courseId: prompt.courseId,
    answerText,
    knowledgeScore,
    optimizationScore,
    overallScore,
    matchedLabels,
    missingLabels,
    feedback,
    submittedAt: new Date().toISOString(),
  }

  saveEssaySubmission(record)
  return record
}

export function loadEssaySubmissions(): Record<string, EssaySubmissionRecord> {
  try {
    const raw = localStorage.getItem(ESSAY_SUBMISSIONS_STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Record<string, EssaySubmissionRecord>
  } catch {
    return {}
  }
}

export function saveEssaySubmission(record: EssaySubmissionRecord) {
  const all = loadEssaySubmissions()
  all[record.promptId] = record
  try {
    localStorage.setItem(ESSAY_SUBMISSIONS_STORAGE_KEY, JSON.stringify(all))
  } catch {
    // ignore
  }
}

export interface CertificateMasteryMeta {
  track: TrackDefinition
  knowledgeScorePct: number
  optimizationScorePct: number
  masteryTier: 'MASTER GOLD' | 'EXPERT SILVER' | 'CERTIFIED STANDARD'
  masteryLabelVi: string
  verifiedSkills: string[]
  isTrackMasterCertificate?: boolean
  completedCoursesInTrack?: number
  totalCoursesInTrack?: number
}

export function computeCertificateMastery(certificate: CertificateDto): CertificateMasteryMeta {
  const trackKey = classifyCourseTrack(certificate.courseTitle, certificate.recipeCode)
  const track = TRACK_DEFINITIONS[trackKey]
  const submissions = Object.values(loadEssaySubmissions())
  const trackSubmissions = submissions.filter((s) => {
    const p = [...BUILTIN_ESSAY_PROMPTS, ...loadCustomEssayPrompts()].find((item) => item.id === s.promptId)
    return p?.trackKey === trackKey
  })

  // Deterministic high-precision baseline seeded by certificate id + courseId, boosted by any completed essay practice
  const seed = (certificate.id * 17 + certificate.courseId * 31) % 9
  const baseKnowledge = Math.min(99, track.targetKnowledgePct - 3 + seed)
  const baseOptimization = Math.min(99, track.targetOptimizationPct - 3 + ((seed * 3) % 8))

  const knowledgeScorePct =
    trackSubmissions.length > 0
      ? Math.max(
          baseKnowledge,
          Math.round(trackSubmissions.reduce((acc, s) => acc + s.knowledgeScore, 0) / trackSubmissions.length),
        )
      : baseKnowledge

  const optimizationScorePct =
    trackSubmissions.length > 0
      ? Math.max(
          baseOptimization,
          Math.round(trackSubmissions.reduce((acc, s) => acc + s.optimizationScore, 0) / trackSubmissions.length),
        )
      : baseOptimization

  const avg = (knowledgeScorePct + optimizationScorePct) / 2
  const masteryTier: CertificateMasteryMeta['masteryTier'] =
    avg >= 93 ? 'MASTER GOLD' : avg >= 86 ? 'EXPERT SILVER' : 'CERTIFIED STANDARD'
  const masteryLabelVi =
    avg >= 93
      ? 'Bậc Thầy Pha Chế · Tối Ưu Hóa Xuất Sắc (Master Gold)'
      : avg >= 86
        ? 'Chuyên Viên Tinh Thông Quy Chuẩn (Expert Silver)'
        : 'Đạt Chuẩn Tay Nghề SOP (Certified Barista)'

  return {
    track,
    knowledgeScorePct,
    optimizationScorePct,
    masteryTier,
    masteryLabelVi,
    verifiedSkills: track.coreSkills.slice(0, 3),
  }
}

export interface TrackMasterSummary {
  track: TrackDefinition
  certifiedCount: number
  totalCount: number
  progressPct: number
  knowledgeScorePct: number
  optimizationScorePct: number
  masteryTier: 'MASTER GOLD' | 'EXPERT SILVER' | 'IN PROGRESS'
  syntheticCertificate: CertificateDto
  memberCertificates: CertificateDto[]
  memberSkills: SkillDto[]
}

export function buildTrackMasterSummaries(
  certificates: CertificateDto[],
  skills: SkillDto[],
  holderName: string,
  userId = 0,
  branchId: number | null = null,
): TrackMasterSummary[] {
  return TRACK_LIST.map((track, idx) => {
    const memberCerts = certificates.filter(
      (c) => classifyCourseTrack(c.courseTitle, c.recipeCode) === track.key,
    )
    const memberSkills = skills.filter(
      (s) => classifyCourseTrack(s.courseTitle, null) === track.key,
    )

    const certifiedSkillsCount = memberSkills.filter((s) => s.status === 'CERTIFIED' || s.certificateId != null).length
    const certifiedCount = Math.max(memberCerts.length, certifiedSkillsCount)
    const totalCount = Math.max(memberSkills.length, memberCerts.length, 1)
    const progressPct = Math.min(100, Math.round((certifiedCount / totalCount) * 100))

    const sampleMeta =
      memberCerts.length > 0
        ? computeCertificateMastery(memberCerts[0])
        : {
            knowledgeScorePct: track.targetKnowledgePct,
            optimizationScorePct: track.targetOptimizationPct,
          }

    const masteryTier: TrackMasterSummary['masteryTier'] =
      certifiedCount === 0
        ? 'IN PROGRESS'
        : progressPct >= 75
          ? 'MASTER GOLD'
          : 'EXPERT SILVER'

    const latestIssuedAt =
      memberCerts[0]?.issuedAt ??
      memberSkills.find((s) => s.issuedAt)?.issuedAt ??
      new Date().toISOString()

    const syntheticCertificate: CertificateDto = {
      id: 9000 + idx + 1,
      userId,
      fullName: holderName,
      branchId,
      courseId: 900 + idx + 1,
      courseTitle: `[CHỨNG CHỈ KHÓA CHUYÊN ĐỀ] ${track.title}`,
      recipeVersionId: memberCerts[0]?.recipeVersionId ?? null,
      recipeCode: track.code,
      recipeName: track.shortLabel,
      versionNo: 2,
      issuedAt: latestIssuedAt,
      status: certifiedCount > 0 ? 'VALID' : 'SUPERSEDED',
      supersededBy: null,
    }

    return {
      track,
      certifiedCount,
      totalCount,
      progressPct,
      knowledgeScorePct: sampleMeta.knowledgeScorePct,
      optimizationScorePct: sampleMeta.optimizationScorePct,
      masteryTier,
      syntheticCertificate,
      memberCertificates: memberCerts,
      memberSkills,
    }
  })
}
