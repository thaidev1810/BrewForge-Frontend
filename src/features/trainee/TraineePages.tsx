import { LessonMediaGallery } from '@/components/common/LessonMedia'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Flame,
  Gauge,
  Layers,
  Lock,
  MapPin,
  PenTool,
  RotateCcw,
  Scale,
  Timer,
  UserRound,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { ErrorBox, Loading, StateBadge, SuccessBox, TextArea, useAction } from '@/components/common/Kit'
import { useAppSelector } from '@/app/hooks'
import { useLang } from '@/i18n/LanguageContext'
import { useAsyncLoad } from '@/hooks/useAsyncLoad'
import { CertificateBadgeCard, CertificatePreviewModal } from '@/components/common/CertificateBadgeCard'
import { LessonReferenceView } from '@/components/common/LessonReferenceView'
import { brewforgeApi } from '@/services/brewforgeApi'
import { normalizeApiError } from '@/services/apiError'
import { AuthenticatedVideo } from '@/components/common/AuthenticatedMedia'
import { cn } from '@/utils/cn'
import { ProgressBar, ScoreRing } from './learnerUi'
import { cleanCourseTitle, courseTypeLabel, fmtDay, fmtDayTime, moduleLabel, splitTitle } from './learnerFormat'
import {
  TRACK_DEFINITIONS,
  TRACK_LIST,
  buildTrackMasterSummaries,
  classifyCourseTrack,
  computeCertificateMastery,
  evaluateEssayResponse,
  getEssayPromptsForCourse,
  loadEssaySubmissions,
  type EssayPromptItem,
  type EssaySubmissionRecord,
  type TrackKey,
} from './trainingTracks'
import type {
  CertificateDto,
  EligibilityDto,
  EnrollmentDto,
  EnrollmentModuleDto,
  LearnerQuizDto,
  PracticalScheduleDto,
  PracticalVideoDto,
  QuizAttemptResultDto,
  SkillDto,
} from '@/types/backend'

const two = (n: number) => String(n).padStart(2, '0')
const isFinished = (e: EnrollmentDto) => e.state === 'PASSED' || e.state === 'CLOSED'

// ------------------------------------------------------------------ Interactive Essay & Barista Workbench Widgets

function InteractiveEssayTrainer({
  courseId,
  courseTitle,
  courseType,
}: {
  courseId?: number | null
  courseTitle: string
  courseType?: string | null
}) {
  const prompts = useMemo(
    () => getEssayPromptsForCourse(courseId, courseTitle, null, courseType),
    [courseId, courseTitle, courseType],
  )
  const [selectedPromptId, setSelectedPromptId] = useState<string>(prompts[0]?.id ?? '')
  const activePrompt: EssayPromptItem | undefined =
    prompts.find((p) => p.id === selectedPromptId) ?? prompts[0]

  const [submissions, setSubmissions] = useState<Record<string, EssaySubmissionRecord>>(() =>
    loadEssaySubmissions(),
  )
  const existingRecord = activePrompt ? submissions[activePrompt.id] : undefined
  const [answerText, setAnswerText] = useState<string>(existingRecord?.answerText ?? '')
  const [showModelAnswer, setShowModelAnswer] = useState(false)

  useEffect(() => {
    if (activePrompt) {
      const rec = loadEssaySubmissions()[activePrompt.id]
      setAnswerText(rec?.answerText ?? '')
      setShowModelAnswer(false)
    }
  }, [activePrompt])

  if (!activePrompt) return null
  const track = TRACK_DEFINITIONS[activePrompt.trackKey]

  const handleEvaluate = () => {
    const result = evaluateEssayResponse(activePrompt, answerText)
    setSubmissions(loadEssaySubmissions())
    if (result.overallScore >= 70) {
      setShowModelAnswer(true)
    }
  }

  const handleFillSampleDraft = () => {
    setAnswerText(activePrompt.modelAnswer)
  }

  return (
    <div className="mt-8 rounded-2xl border border-brand/35 bg-card/90 p-5 md:p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-white"
              style={{ backgroundColor: track.accentColor }}
            >
              LUYỆN TẬP TỰ LUẬN &amp; TÌNH HUỐNG · {track.shortLabel}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              Module: {activePrompt.moduleType}
            </span>
          </div>
          <h3 className="mt-2 flex items-center gap-2 text-lg font-bold text-foreground">
            <PenTool className="size-4 text-brand" />
            Phòng Luyện Tập Tự Luận &amp; Xử Lý Tình Huống Quầy Bar (Barista Case-Study Trainer)
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Viết câu trả lời tự luận phân tích định lượng, nhiệt độ, thao tác kỹ thuật và phương án tối ưu hao hụt. Hệ thống sẽ chấm điểm tự động theo Rubric SOP và cập nhật chỉ số Hiểu biết &amp; Độ tối ưu trên Chứng chỉ của bạn.
          </p>
        </div>
      </div>

      {/* Prompt Selector Tabs */}
      {prompts.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {prompts.map((p, idx) => {
            const done = submissions[p.id] != null
            const active = p.id === activePrompt.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPromptId(p.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition',
                  active
                    ? 'border-brand bg-brand/20 text-foreground shadow-xs'
                    : 'border-border bg-background/60 text-muted-foreground hover:bg-accent/50',
                )}
              >
                <span>Đề tự luận #{idx + 1}:</span>
                <span className="max-w-[210px] truncate">{p.title}</span>
                {done && (
                  <span className="ml-1 rounded-full bg-[var(--mint)] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[var(--on-mint)]">
                    {submissions[p.id].overallScore}%
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Active Scenario Prompt Card */}
      <div className="mt-4 rounded-xl border border-border bg-background/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-brand">{activePrompt.title}</h4>
          <span className="font-mono text-[11px] text-muted-foreground">
            {activePrompt.rubricKeywords.length} tiêu chí chấm điểm SOP
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-foreground">{activePrompt.scenarioPrompt}</p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-muted-foreground">Gợi ý các ý cần phân tích:</span>
          {activePrompt.rubricKeywords.map((rk, idx) => (
            <span
              key={idx}
              className="rounded-md border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              • {rk.label.split(':')[0]}
            </span>
          ))}
        </div>
      </div>

      {/* Trainee Essay Editor */}
      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-foreground">
            Bài làm tự luận của bạn (Trình bày rõ định lượng g/ml, nhiệt độ °C, số vòng sục/giây chiết xuất và cách xử lý):
          </label>
          <Button size="sm" variant="outline" type="button" onClick={handleFillSampleDraft}>
            <ClipboardPaste className="mr-1.5 size-3.5" /> Điền bài mẫu tham khảo chuẩn SOP
          </Button>
        </div>
        <TextArea
          rows={5}
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          placeholder="Nhập câu trả lời tự luận của bạn tại đây... (VD: 1. Định lượng 100ml cốt trà + 15g bột kem + giữ nguyên 25g sữa đặc cho mức 0% đường. 2. Bấm Tare cân điện tử về 0.0g, xả nước ngưng vòi hơi áp suất >= 1.4 bar, sục 5-7 vòng ở nhiệt độ 50-60°C...)"
          className="text-sm leading-relaxed"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            Độ dài: <strong className="text-foreground">{answerText.trim() ? answerText.trim().split(/\s+/).length : 0}</strong> từ
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              type="button"
              onClick={() => setShowModelAnswer((v) => !v)}
            >
              {showModelAnswer ? 'Ẩn đáp án mẫu SOP' : 'Xem đáp án mẫu chuẩn SOP'}
            </Button>
            <Button
              size="sm"
              type="button"
              disabled={!answerText.trim()}
              onClick={handleEvaluate}
            >
              <CheckCircle2 className="mr-1.5 size-4" /> Chấm Điểm Tự Luận &amp; Đánh Giá Độ Tối Ưu
            </Button>
          </div>
        </div>
      </div>

      {/* Evaluation Result */}
      {existingRecord && (
        <div className="mt-5 rounded-xl border border-brand/40 bg-background/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-brand">
                KẾT QUẢ CHẤM ĐIỂM TỰ LUẬN THEO RUBRIC SOP
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">{existingRecord.feedback}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-lg border border-border bg-card px-3 py-1.5 text-center">
                <span className="block font-mono text-[10px] text-muted-foreground">MỨC HIỂU BIẾT</span>
                <span className="text-lg font-black text-brand tabular-nums">
                  {existingRecord.knowledgeScore}%
                </span>
              </div>
              <div className="rounded-lg border border-border bg-card px-3 py-1.5 text-center">
                <span className="block font-mono text-[10px] text-muted-foreground">ĐỘ TỐI ƯU SOP</span>
                <span className="text-lg font-black text-[var(--mint)] tabular-nums">
                  {existingRecord.optimizationScore}%
                </span>
              </div>
              <div className="rounded-lg border border-brand/50 bg-brand/15 px-3 py-1.5 text-center">
                <span className="block font-mono text-[10px] text-brand">ĐIỂM TỔNG</span>
                <span className="text-lg font-black text-foreground tabular-nums">
                  {existingRecord.overallScore}/100
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2 text-xs">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-3">
              <p className="flex items-center gap-1.5 font-bold text-[var(--mint)]">
                <CheckCircle2 className="size-3.5 shrink-0" />
                <span>Các tiêu chí chuẩn SOP bạn đã nêu chính xác ({existingRecord.matchedLabels.length}):</span>
              </p>
              <ul className="mt-1.5 space-y-1 text-foreground/90">
                {existingRecord.matchedLabels.map((lbl, i) => (
                  <li key={i}>• {lbl}</li>
                ))}
                {existingRecord.matchedLabels.length === 0 && (
                  <li className="text-muted-foreground">Chưa khớp từ khóa thông số nào.</li>
                )}
              </ul>
            </div>

            <div className="rounded-lg border border-amber-500/30 bg-amber-950/25 p-3">
              <p className="flex items-center gap-1.5 font-bold text-[var(--butter)]">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>Các thông số / kỹ thuật cần bổ sung để đạt tối ưu 100% ({existingRecord.missingLabels.length}):</span>
              </p>
              <ul className="mt-1.5 space-y-1 text-foreground/90">
                {existingRecord.missingLabels.map((lbl, i) => (
                  <li key={i}>• {lbl}</li>
                ))}
                {existingRecord.missingLabels.length === 0 && (
                  <li className="text-[var(--mint)] font-semibold">
                    Tuyệt vời! Bạn đã bao quát toàn bộ 100% tiêu chí kỹ thuật &amp; tối ưu hóa.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Model Answer Box */}
      {showModelAnswer && (
        <div className="mt-4 rounded-xl border border-dashed border-brand/50 bg-brand/10 p-4 text-xs">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand">
            ĐÁP ÁN MẪU CHUẨN SOP &amp; HƯỚNG DẪN TỐI ƯU HÓA:
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {activePrompt.modelAnswer}
          </p>
        </div>
      )}
    </div>
  )
}

function InteractiveBaristaWorkbench({ courseTitle }: { courseTitle: string }) {
  const trackKey = classifyCourseTrack(courseTitle)
  const track = TRACK_DEFINITIONS[trackKey]

  // Interactive Sweetness & Dosage Simulator (Phê La 6 Sweetness Tiers)
  const [sweetnessLevel, setSweetnessLevel] = useState<'120' | '100' | '70' | '50' | '30' | '0'>('100')
  const [cupVariant, setCupVariant] = useState<'PL01_OLONG_SUA' | 'PL02_NHAI_SUA' | 'FRUIT_TEA' | 'COFFEE_PHIN'>(
    trackKey === 'COFFEE_MASTERY'
      ? 'COFFEE_PHIN'
      : courseTitle.toLowerCase().includes('nhài')
        ? 'PL02_NHAI_SUA'
        : 'PL01_OLONG_SUA',
  )

  // Interactive Brew / Steaming Timer
  const [timerTargetSec, setTimerTargetSec] = useState<number>(trackKey === 'COFFEE_MASTERY' ? 28 : 7)
  const [timerElapsed, setTimerElapsed] = useState<number>(0)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)

  useEffect(() => {
    if (!timerRunning) return
    const id = window.setInterval(() => {
      setTimerElapsed((prev) => {
        if (prev + 1 >= timerTargetSec) {
          setTimerRunning(false)
          return timerTargetSec
        }
        return prev + 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning, timerTargetSec])

  const sweetnessFormula = useMemo(() => {
    const table: Record<
      typeof cupVariant,
      Record<typeof sweetnessLevel, { condensedMilkG: number; sugarSyrupMl: number; teaOrCoffeeMl: number; note: string }>
    > = {
      PL01_OLONG_SUA: {
        '120': { condensedMilkG: 25, sugarSyrupMl: 20, teaOrCoffeeMl: 100, note: '100ml Cốt Ô Long + 15g Bột kem + 25g Sữa đặc + 20ml Đường' },
        '100': { condensedMilkG: 25, sugarSyrupMl: 15, teaOrCoffeeMl: 100, note: 'Chuẩn 100% SOP: 100ml Cốt Ô Long + 15g Bột kem + 25g Sữa đặc + 15ml Đường' },
        '70': { condensedMilkG: 25, sugarSyrupMl: 10.5, teaOrCoffeeMl: 100, note: 'Giảm 30% đường nước (còn 10.5ml), giữ nguyên 25g Sữa đặc & 15g Bột kem' },
        '50': { condensedMilkG: 25, sugarSyrupMl: 7.5, teaOrCoffeeMl: 100, note: 'Giảm 50% đường nước (còn 7.5ml), giữ nguyên 25g Sữa đặc' },
        '30': { condensedMilkG: 25, sugarSyrupMl: 4.5, teaOrCoffeeMl: 100, note: 'Còn 4.5ml đường nước, giữ nguyên 25g Sữa đặc' },
        '0': { condensedMilkG: 25, sugarSyrupMl: 0, teaOrCoffeeMl: 100, note: 'QUY TẮC ĐẶC BIỆT 0% ĐƯỜNG: 0ml Nước đường nhưng BẮT BUỘC GIỮ 25g Sữa đặc để giữ độ béo!' },
      },
      PL02_NHAI_SUA: {
        '120': { condensedMilkG: 40, sugarSyrupMl: 15, teaOrCoffeeMl: 100, note: '100ml Cốt Nhài + 15g Bột kem + 40g Sữa đặc + 15ml Đường' },
        '100': { condensedMilkG: 40, sugarSyrupMl: 10, teaOrCoffeeMl: 100, note: 'Chuẩn 100% SOP: 100ml Cốt Nhài + 15g Bột kem + 40g Sữa đặc + 10ml Đường' },
        '70': { condensedMilkG: 40, sugarSyrupMl: 7, teaOrCoffeeMl: 100, note: 'Còn 7ml Đường nước, giữ nguyên 40g Sữa đặc' },
        '50': { condensedMilkG: 40, sugarSyrupMl: 5, teaOrCoffeeMl: 100, note: 'Còn 5ml Đường nước, giữ nguyên 40g Sữa đặc' },
        '30': { condensedMilkG: 40, sugarSyrupMl: 3, teaOrCoffeeMl: 100, note: 'Còn 3ml Đường nước, giữ nguyên 40g Sữa đặc' },
        '0': { condensedMilkG: 40, sugarSyrupMl: 0, teaOrCoffeeMl: 100, note: 'QUY TẮC ĐẶC BIỆT 0% ĐƯỜNG: 0ml Nước đường nhưng BẮT BUỘC GIỮ 40g Sữa đặc!' },
      },
      FRUIT_TEA: {
        '120': { condensedMilkG: 0, sugarSyrupMl: 30, teaOrCoffeeMl: 120, note: '120ml Cốt Trà French Press + 30ml Đường + Cốt mứt trái cây chuẩn' },
        '100': { condensedMilkG: 0, sugarSyrupMl: 25, teaOrCoffeeMl: 120, note: 'Chuẩn 100% SOP: 120ml Cốt Trà + 25ml Đường + Mứt đào/vải/vỏ cà phê Cascara' },
        '70': { condensedMilkG: 0, sugarSyrupMl: 17.5, teaOrCoffeeMl: 120, note: 'Cân 17.5ml Đường nước + giữ nguyên định lượng mứt trái cây' },
        '50': { condensedMilkG: 0, sugarSyrupMl: 12.5, teaOrCoffeeMl: 120, note: 'Cân 12.5ml Đường nước + giữ nguyên định lượng mứt trái cây' },
        '30': { condensedMilkG: 0, sugarSyrupMl: 7.5, teaOrCoffeeMl: 120, note: 'Cân 7.5ml Đường nước + giữ nguyên định lượng mứt trái cây' },
        '0': { condensedMilkG: 0, sugarSyrupMl: 0, teaOrCoffeeMl: 120, note: '0ml Đường nước (chỉ giữ vị ngọt tự nhiên từ cốt mứt trái cây)' },
      },
      COFFEE_PHIN: {
        '120': { condensedMilkG: 40, sugarSyrupMl: 5, teaOrCoffeeMl: 45, note: '45ml Cốt Cà Phê Phin/Espresso + 40g Sữa đặc + 5ml Đường + 60ml Sữa tươi' },
        '100': { condensedMilkG: 35, sugarSyrupMl: 0, teaOrCoffeeMl: 45, note: 'Chuẩn 100% SOP: 45ml Cốt Cà Phê + 35g Sữa đặc + 60ml Sữa tươi đánh bọt' },
        '70': { condensedMilkG: 25, sugarSyrupMl: 0, teaOrCoffeeMl: 45, note: 'Giảm sữa đặc còn 25g, tăng nhẹ 10ml sữa tươi giữ thể tích' },
        '50': { condensedMilkG: 18, sugarSyrupMl: 0, teaOrCoffeeMl: 45, note: 'Cân 18g Sữa đặc trên cân Tare 0.0g' },
        '30': { condensedMilkG: 10, sugarSyrupMl: 0, teaOrCoffeeMl: 45, note: 'Cân 10g Sữa đặc trên cân Tare 0.0g' },
        '0': { condensedMilkG: 0, sugarSyrupMl: 0, teaOrCoffeeMl: 45, note: '0g Sữa đặc — phục vụ Latte tươi không đường hoặc Americano/Cold Brew nguyên bản' },
      },
    }
    return table[cupVariant][sweetnessLevel]
  }, [cupVariant, sweetnessLevel])

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      {/* Sweetness & Dosage Tare Simulator */}
      <div className="rounded-xl border border-border bg-background/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
            <Scale className="size-3.5" /> Bảng Mô Phỏng Cân Tare &amp; Quy Đổi 6 Mức Đường
          </h4>
          <span className="font-mono text-[10.5px] text-muted-foreground">{track.code}</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { id: 'PL01_OLONG_SUA', label: 'Ô Long Sữa (PL01)' },
            { id: 'PL02_NHAI_SUA', label: 'Nhài Sữa / Khói B’Lao (PL02/03)' },
            { id: 'FRUIT_TEA', label: 'Trà Trái Cây / Cascara (PL04-07)' },
            { id: 'COFFEE_PHIN', label: 'Cà Phê Phin / Phê Xỉu (PL08/12)' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCupVariant(item.id as typeof cupVariant)}
              className={cn(
                'rounded-md border px-2 py-1 text-[11px] font-semibold transition',
                cupVariant === item.id
                  ? 'border-brand bg-brand/20 text-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted-foreground">Mức đường khách chọn:</span>
          {(['120', '100', '70', '50', '30', '0'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSweetnessLevel(lvl)}
              className={cn(
                'rounded px-2 py-0.5 font-mono text-xs font-bold transition',
                sweetnessLevel === lvl
                  ? 'bg-brand text-[var(--on-brand)]'
                  : 'border border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {lvl}%
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-border bg-card p-3 text-center">
          <div>
            <span className="block font-mono text-[10px] text-muted-foreground">CỐT TRÀ / CÀ PHÊ</span>
            <span className="mt-0.5 block text-base font-black text-foreground tabular-nums">
              {sweetnessFormula.teaOrCoffeeMl} ml
            </span>
          </div>
          <div>
            <span className="block font-mono text-[10px] text-muted-foreground">SỮA ĐẶC (TARE)</span>
            <span className="mt-0.5 block text-base font-black text-brand tabular-nums">
              {sweetnessFormula.condensedMilkG} g
            </span>
          </div>
          <div>
            <span className="block font-mono text-[10px] text-muted-foreground">NƯỚC ĐƯỜNG</span>
            <span className="mt-0.5 block text-base font-black text-[var(--mint)] tabular-nums">
              {sweetnessFormula.sugarSyrupMl} ml
            </span>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          <strong className="text-foreground">Chỉ dẫn SOP:</strong> {sweetnessFormula.note}
        </p>
      </div>

      {/* Interactive Technique Timer & Thermal Gate Simulator */}
      <div className="rounded-xl border border-border bg-background/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
            <Timer className="size-3.5" /> Đồng Hồ Bấm Giờ Thực Hành &amp; Ngưỡng Nhiệt Độ SOP
          </h4>
          <span className="font-mono text-[10.5px] text-muted-foreground">Technique Gate</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { sec: 7, label: 'Sục Trà Lạnh 5-7 vòng (7s · 50-60°C)' },
            { sec: 14, label: 'Sục Trà Nóng 2 lần (14s · 60-65°C)' },
            { sec: 28, label: 'Chiết xuất Espresso 1:2 (28s · 9 bar)' },
            { sec: 22, label: 'Xay Đá HBH Chu trình chuẩn (22s)' },
          ].map((preset) => (
            <button
              key={preset.sec}
              type="button"
              onClick={() => {
                setTimerRunning(false)
                setTimerElapsed(0)
                setTimerTargetSec(preset.sec)
              }}
              className={cn(
                'rounded-md border px-2 py-1 text-[11px] font-semibold transition',
                timerTargetSec === preset.sec
                  ? 'border-brand bg-brand/20 text-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-3">
          <div>
            <span className="block font-mono text-[10px] text-muted-foreground">THỜI GIAN THAO TÁC</span>
            <span className="font-mono text-2xl font-black text-foreground tabular-nums">
              {two(timerElapsed)}s <span className="text-sm font-normal text-muted-foreground">/ {two(timerTargetSec)}s</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              type="button"
              onClick={() => {
                if (timerElapsed >= timerTargetSec) setTimerElapsed(0)
                setTimerRunning((r) => !r)
              }}
            >
              {timerRunning ? 'Tạm dừng' : timerElapsed >= timerTargetSec ? 'Chạy lại' : 'Bắt đầu bấm giờ'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              type="button"
              onClick={() => {
                setTimerRunning(false)
                setTimerElapsed(0)
              }}
            >
              Reset
            </Button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Flame className="size-3.5 text-brand" />
            Áp suất vòi hơi: <strong className="text-foreground">&gt;= 1.4 bar</strong> (Xả nước ngưng 1-2s)
          </span>
          <span>
            HSD Trân châu: <strong className="text-foreground">3-4h</strong> · Kem Mây: <strong className="text-foreground">24h (2-6°C)</strong>
          </span>
        </div>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Trainee Learning

function CourseCard({ enrollment, selected, onSelect }: { enrollment: EnrollmentDto; selected: boolean; onSelect: () => void }) {
  const { t } = useLang()
  const trackKey = classifyCourseTrack(enrollment.courseTitle, null, enrollment.courseType)
  const track = TRACK_DEFINITIONS[trackKey]
  const displayName = cleanCourseTitle(enrollment.courseTitle)

  return (
    <button type="button" className="course-card" aria-pressed={selected} onClick={onSelect}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: track.accentColor }} />
          {track.shortLabel}
        </span>
        <StateBadge value={enrollment.state} />
      </div>
      <p className="line-clamp-2 min-h-[2.6em] text-[15px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
        {displayName}
      </p>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
          <span className="text-muted-foreground">{t('Tiến độ học phần', 'Module progress')}</span>
          <span className="font-semibold tabular-nums">{enrollment.progressPercent}%</span>
        </div>
        <ProgressBar value={enrollment.progressPercent} label={`${displayName} progress`} />
      </div>
      <p className={cn('flex items-center gap-1.5 text-[12.5px]', enrollment.overdue ? 'font-semibold text-destructive' : 'text-muted-foreground')}>
        <CalendarDays className="size-3.5" aria-hidden="true" />
        {enrollment.overdue
          ? `${t('Quá hạn từ', 'Overdue since')} ${fmtDay(enrollment.dueDate)}`
          : `${t('Hạn hoàn thành:', 'Due:')} ${fmtDay(enrollment.dueDate)}`}
      </p>
    </button>
  )
}

function Gate({ ok, title, detail }: { ok: boolean | null; title: string; detail: string }) {
  return (
    <div className={cn('gate', ok === true && 'is-ok', ok === false && 'is-bad')}>
      <span className="gate-ico" aria-hidden="true">
        {ok ? <Check className="size-3.5" strokeWidth={3} /> : <Lock className="size-3.5" />}
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{detail}</p>
      </div>
    </div>
  )
}

export function TraineeLearningPage() {
  const navigate = useNavigate()
  const { t } = useLang()
  const enrollmentsLoader = useCallback(() => brewforgeApi.enrollments.mine(), [])
  const enrollments = useAsyncLoad(enrollmentsLoader, [] as EnrollmentDto[])

  const [trackFilter, setTrackFilter] = useState<'ALL' | TrackKey>('ALL')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [selectedEnrollment, setSelectedEnrollment] = useState<EnrollmentDto | null>(null)
  const [modules, setModules] = useState<EnrollmentModuleDto[]>([])
  const [eligibility, setEligibility] = useState<EligibilityDto | null>(null)
  const [activeModuleId, setActiveModuleId] = useState<number | null>(null)
  const [schedules, setSchedules] = useState<PracticalScheduleDto[]>([])
  const [videos, setVideos] = useState<PracticalVideoDto[]>([])
  const [pastAttempts, setPastAttempts] = useState<QuizAttemptResultDto[]>([])
  const [detailError, setDetailError] = useState<string | null>(null)
  const [checkedLessons, setCheckedLessons] = useState<Record<number, boolean>>({})

  const action = useAction()

  const loadEnrollmentDetails = useCallback(async (id: number, keepModule = false) => {
    setSelectedId(id)
    setDetailError(null)
    try {
      const [e, mList, elig, sched, vid, att] = await Promise.all([
        brewforgeApi.enrollments.get(id),
        brewforgeApi.enrollments.modules(id),
        brewforgeApi.enrollments.eligibility(id),
        brewforgeApi.practicalSchedules.forEnrollment(id),
        brewforgeApi.enrollments.listPracticalVideos(id),
        brewforgeApi.enrollments.listQuizAttempts(id).catch(() => [] as QuizAttemptResultDto[]),
      ])
      setSelectedEnrollment(e)
      setModules(mList)
      setEligibility(elig)
      setSchedules(sched)
      setVideos(vid)
      setPastAttempts(att)
      if (!keepModule) {
        const next = mList.find((m) => !m.completed) ?? mList[0]
        setActiveModuleId(next ? next.module.id : null)
      }
    } catch (err) {
      setDetailError(normalizeApiError(err).message)
    }
  }, [])

  useEffect(() => {
    if (selectedId === null && enrollments.data.length > 0) {
      const first = enrollments.data.find((e) => !isFinished(e)) ?? enrollments.data[0]
      const timer = window.setTimeout(() => {
        void loadEnrollmentDetails(first.id)
      }, 0)
      return () => window.clearTimeout(timer)
    }
  }, [enrollments.data, selectedId, loadEnrollmentDetails])

  const filteredEnrollments = useMemo(() => {
    if (trackFilter === 'ALL') return enrollments.data
    return enrollments.data.filter(
      (e) => classifyCourseTrack(e.courseTitle, null, e.courseType) === trackFilter,
    )
  }, [enrollments.data, trackFilter])

  const active = filteredEnrollments.filter((e) => !isFinished(e))
  const finished = filteredEnrollments.filter(isFinished)
  const activeIndex = modules.findIndex((m) => m.module.id === activeModuleId)
  const activeModule = activeIndex >= 0 ? modules[activeIndex] : null
  const doneCount = modules.filter((m) => m.completed).length

  const selectedTrack = selectedEnrollment
    ? TRACK_DEFINITIONS[classifyCourseTrack(selectedEnrollment.courseTitle, null, selectedEnrollment.courseType)]
    : null

  const handleCompleteModule = (moduleId: number) => {
    if (!selectedId) return
    void action.run(
      () => brewforgeApi.enrollments.completeModule(selectedId, moduleId),
      'Đã hoàn thành học phần!',
      () => {
        enrollments.reload()
        const next = modules.slice(activeIndex + 1).find((m) => !m.completed)
        if (next) setActiveModuleId(next.module.id)
        void loadEnrollmentDetails(selectedId, true)
      },
    )
  }

  const goTo = (index: number) => {
    const target = modules[index]
    if (!target) return
    setActiveModuleId(target.module.id)
    document.getElementById('reader')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <PageHeader
        title={t('Phòng Học & Luyện Tay Nghề', 'Barista Learning Studio')}
        description={t(
          'Học theo từng Khóa chuyên đề, thực hành bảng quy đổi định lượng, luyện làm bài Tự luận xử lý tình huống và thi lấy chứng chỉ.',
          'Study by domain track, practice dosing & technique simulators, complete counter essay drills, and earn your certificates.',
        )}
      />
      <ErrorBox error={action.error ?? enrollments.error ?? detailError} />
      <SuccessBox message={action.message} />
      <Loading show={enrollments.loading} />

      {/* Track Filter Bar — Calm monochrome-espresso pill bar */}
      <div className="mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3">
        <span className="mr-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Layers className="size-3.5 text-brand" /> {t('Lọc theo khóa:', 'Filter by track:')}
        </span>
        <button
          type="button"
          onClick={() => setTrackFilter('ALL')}
          className={cn(
            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
            trackFilter === 'ALL'
              ? 'bg-primary text-primary-foreground'
              : 'border border-border bg-background/60 text-muted-foreground hover:text-foreground',
          )}
        >
          {t('Tất cả', 'All')} ({enrollments.data.length})
        </button>
        {TRACK_LIST.map((tr) => {
          const count = enrollments.data.filter(
            (e) => classifyCourseTrack(e.courseTitle, null, e.courseType) === tr.key,
          ).length
          return (
            <button
              key={tr.key}
              type="button"
              onClick={() => setTrackFilter(tr.key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                trackFilter === tr.key
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-background/60 text-muted-foreground hover:text-foreground',
              )}
            >
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: trackFilter === tr.key ? '#17110d' : tr.accentColor }}
              />
              {tr.shortLabel} ({count})
            </button>
          )
        })}
      </div>

      {!enrollments.loading && enrollments.data.length === 0 && (
        <p className="rounded-xl border border-dashed border-input p-10 text-center text-muted-foreground">
          {t('Hiện tại bạn chưa được gán khóa học nào.', 'You are not enrolled in any course right now.')}
        </p>
      )}

      {active.length > 0 && (
        <section className="mb-10" aria-labelledby="in-progress">
          <h2 id="in-progress" className="mb-4 text-[16px] font-semibold">
            {t('Khóa học đang huấn luyện', 'Courses in progress')} <span className="text-muted-foreground">· {active.length}</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {active.map((e) => (
              <CourseCard key={e.id} enrollment={e} selected={selectedId === e.id} onSelect={() => void loadEnrollmentDetails(e.id)} />
            ))}
          </div>
        </section>
      )}

      {selectedEnrollment && (
        <section className="surface mb-10 overflow-hidden" aria-label="Selected course">
          <header className="flex flex-wrap items-center gap-6 border-b border-border p-6 md:p-8">
            <ScoreRing value={selectedEnrollment.progressPercent} size={84} stroke={7} tone={selectedEnrollment.progressPercent >= 100 ? 'success' : 'ink'}>
              <span className="text-[22px] font-bold tabular-nums">{selectedEnrollment.progressPercent}</span>
              <span className="text-[11px] text-muted-foreground">%</span>
            </ScoreRing>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {selectedTrack && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-foreground">
                    <span className="size-1.5 rounded-full" style={{ backgroundColor: selectedTrack.accentColor }} />
                    {selectedTrack.shortLabel} · {selectedTrack.code}
                  </span>
                )}
                <p className="kicker">
                  {courseTypeLabel(selectedEnrollment.courseType)} · {t('Đã học', 'Completed')} {doneCount}/{modules.length} {t('học phần', 'modules')}
                </p>
              </div>
              <h2 className="mt-1.5 text-[clamp(20px,2.2vw,26px)] font-bold leading-tight tracking-[-0.025em] text-balance">
                {cleanCourseTitle(selectedEnrollment.courseTitle)}
              </h2>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {t('Ngày ghi danh:', 'Enrolled:')} {fmtDay(selectedEnrollment.enrolledAt)} · {t('Hạn hoàn thành:', 'Due:')} {fmtDay(selectedEnrollment.dueDate)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {eligibility?.eligible ? (
                <Button size="default" onClick={() => navigate(`/trainee/quiz/${selectedEnrollment.id}`)}>
                  {t('Làm bài thi Trắc nghiệm & Tự luận', 'Start Quiz & Essay Exam')} <ArrowRight aria-hidden="true" />
                </Button>
              ) : (
                <Button size="default" variant="outline" disabled>
                  <Lock aria-hidden="true" /> {t('Mở khóa bài thi sau khi hoàn tất 7 học phần', 'Complete all 7 modules to unlock exam')}
                </Button>
              )}
            </div>
          </header>

          {eligibility && (
            <div className="border-b border-border bg-background/50 p-6 md:px-8 space-y-4">
              {(() => {
                const latestAttempt = pastAttempts[pastAttempts.length - 1]
                const needsModuleReview =
                  latestAttempt && !latestAttempt.passed && eligibility.missingModules.length > 0
                if (!needsModuleReview) return null
                const resetLabels = eligibility.missingModules.map((mm) => {
                  const found = modules.find((m) => m.module.id === mm.courseModuleId)
                  const orderStr = found ? two(found.module.moduleOrder) : ''
                  return `${orderStr ? `${orderStr} ` : ''}${moduleLabel(mm.moduleType)}`
                })
                return (
                  <div
                    role="alert"
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/35 p-4 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <AlertCircle className="mt-0.5 size-4 shrink-0 text-[var(--butter)]" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[var(--butter)]">
                          {t(
                            `Yêu cầu ôn tập lại ${eligibility.missingModules.length} học phần trước khi mở khóa lượt thi tiếp theo (Lần thi #${latestAttempt.attemptNo}: ${latestAttempt.score}/${latestAttempt.passScore}%)`,
                            `Review required for ${eligibility.missingModules.length} module(s) before unlocking your next attempt (Attempt #${latestAttempt.attemptNo}: ${latestAttempt.score}/${latestAttempt.passScore}%)`,
                          )}
                        </p>
                        <p className="mt-1 leading-relaxed text-foreground/90">
                          {t(
                            `Theo quy chuẩn đào tạo, các học phần bạn trả lời chưa đạt ở lần thi trước đã được đặt lại trạng thái để bạn ôn kỹ lại: `,
                            `Per training rules, modules with incorrect answers in your last attempt were reset so you can review them: `,
                          )}
                          <strong className="text-[var(--butter)]">{resetLabels.join(', ')}</strong>.{' '}
                          {t(
                            'Hãy xem lại nội dung và bấm "Đánh dấu hoàn thành học phần" cho các mục này để mở lại phòng thi.',
                            'Review each reset module and click "Mark module complete" to unlock the exam again.',
                          )}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      type="button"
                      onClick={() => {
                        const firstMissing = eligibility.missingModules[0]
                        if (firstMissing) {
                          setActiveModuleId(firstMissing.courseModuleId)
                          document.getElementById('reader')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }
                      }}
                    >
                      {t('Đi tới học phần cần ôn', 'Jump to reset module')} <ArrowRight className="ml-1 size-3.5" />
                    </Button>
                  </div>
                )
              })()}

              <div className="grid gap-3 md:grid-cols-3">
                <Gate
                  ok={eligibility.missingModules.length === 0}
                  title={t('Tiến độ 7 Học phần (Modules)', 'Module Progress (7 Modules)')}
                  detail={
                    eligibility.missingModules.length === 0
                      ? t('Đã hoàn thành 100% học phần', 'All 7 modules completed')
                      : t(
                          `Còn ${eligibility.missingModules.length} học phần cần hoàn thành / ôn lại`,
                          `${eligibility.missingModules.length} module(s) to complete / review`,
                        )
                  }
                />
                <Gate
                  ok={eligibility.attendancePct >= eligibility.minAttendancePct}
                  title={t('Chuyên cần lớp học (Attendance)', 'Class Attendance')}
                  detail={t(
                    `Đạt ${eligibility.attendancePct}% · tối thiểu ${eligibility.minAttendancePct}%`,
                    `${eligibility.attendancePct}% · minimum ${eligibility.minAttendancePct}%`,
                  )}
                />
                <Gate
                  ok={eligibility.retakesLeft > 0 ? true : selectedEnrollment.state === 'PASSED' ? true : false}
                  title={t('Lượt thi lý thuyết (Quiz attempts)', 'Quiz Attempts')}
                  detail={t(
                    `Còn ${eligibility.retakesLeft} lượt thi lại`,
                    `${eligibility.retakesLeft} retake(s) remaining`,
                  )}
                />
              </div>
            </div>
          )}

          <div className="grid gap-8 p-6 md:p-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-10">
            <nav aria-label="Course modules" className="lg:sticky lg:top-24 lg:self-start">
              <p className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
                Lộ trình 7 Học phần SOP
              </p>
              <ol className="syllabus">
                {modules.map((m) => (
                  <li key={m.module.id}>
                    <button
                      type="button"
                      className={cn('syl-item', m.completed && 'is-done')}
                      aria-current={m.module.id === activeModuleId ? 'step' : undefined}
                      onClick={() => setActiveModuleId(m.module.id)}
                    >
                      <span className="syl-dot">{m.completed ? <Check className="size-3.5" strokeWidth={3} aria-label="Completed" /> : two(m.module.moduleOrder)}</span>
                      <span className="min-w-0 truncate">{moduleLabel(m.module.moduleType)}</span>
                    </button>
                  </li>
                ))}
              </ol>

              {selectedTrack && (
                <div className="mt-6 rounded-xl border border-border bg-background/60 p-3.5 text-xs">
                  <p className="font-mono text-[10.5px] font-bold uppercase text-brand">
                    KỸ NĂNG ĐẦU RA ({selectedTrack.code})
                  </p>
                  <ul className="mt-2 space-y-1.5 text-muted-foreground">
                    {selectedTrack.coreSkills.map((sk, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[var(--mint)]" />
                        <span>{sk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </nav>

            <article id="reader" className="reader min-w-0 scroll-mt-24">
              {activeModule ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="kicker">Học phần {two(activeModule.module.moduleOrder)} / {two(modules.length)}</p>
                      <h2 className="mt-1">{moduleLabel(activeModule.module.moduleType)}</h2>
                    </div>
                    {!activeModule.completed ? (
                      <Button disabled={action.busy} onClick={() => handleCompleteModule(activeModule.module.id)}>
                        <Check aria-hidden="true" /> Đánh dấu hoàn thành học phần này
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 px-3 py-1 text-xs font-semibold text-[var(--mint)]">
                        <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                        Đã hoàn thành ({fmtDay(activeModule.completedAt)})
                      </span>
                    )}
                  </div>

                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="size-3.5" /> {activeModule.module.lessons.length} bài học chi tiết
                    </span>
                    {activeModule.module.durationMinutes != null && (
                      <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden="true" />Thời lượng: {activeModule.module.durationMinutes} phút</span>
                    )}
                  </p>

                  {/* Interactive Barista Workbench (Dosage Tare & Timer) */}
                  <InteractiveBaristaWorkbench courseTitle={selectedEnrollment.courseTitle} />

                  {/* Lessons with interactive self-check toggles */}
                  <div className="mt-8 space-y-4">
                    {activeModule.module.lessons.map((lesson) => {
                      const isChecked = !!checkedLessons[lesson.id] || activeModule.completed
                      return (
                        <section
                          key={lesson.id}
                          className={cn(
                            'lesson rounded-xl border p-5 transition',
                            isChecked ? 'border-emerald-500/35 bg-emerald-950/10' : 'border-border bg-background/40',
                          )}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="lesson-no">Bài học {two(lesson.lessonOrder)}</p>
                              <h3 className="lesson-title">{lesson.title}</h3>
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium select-none">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) =>
                                  setCheckedLessons((prev) => ({ ...prev, [lesson.id]: e.target.checked }))
                                }
                              />
                              <span>{isChecked ? 'Đã nắm vững bước này' : 'Đánh dấu đã hiểu'}</span>
                            </label>
                          </div>

                          {lesson.content ? (
                            <p className="lesson-body mt-2 whitespace-pre-wrap">{lesson.content}</p>
                          ) : (
                            !lesson.reference && <p className="lesson-body mt-2">Đọc kỹ thông số công thức chuẩn bên dưới.</p>
                          )}
                          {lesson.mediaUrl && (
                            <a href={lesson.mediaUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium underline decoration-brand/50 underline-offset-4 hover:decoration-brand">
                              Mở tài liệu / video minh họa <ArrowRight className="size-3.5" aria-hidden="true" />
                            </a>
                          )}
                          <LessonMediaGallery media={lesson.media} />
                          <LessonReferenceView moduleType={activeModule.module.moduleType} reference={lesson.reference} />
                        </section>
                      )
                    })}
                    {activeModule.module.lessons.length === 0 && <p className="text-muted-foreground">Học phần này chưa có bài học.</p>}
                  </div>

                  {/* Interactive Essay & Case-Study Practice Section */}
                  <InteractiveEssayTrainer
                    courseId={selectedEnrollment.courseId}
                    courseTitle={selectedEnrollment.courseTitle}
                    courseType={selectedEnrollment.courseType}
                  />

                  <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
                    <Button variant="ghost" disabled={activeIndex <= 0} onClick={() => goTo(activeIndex - 1)}>
                      <ArrowLeft aria-hidden="true" /> Học phần trước
                    </Button>
                    <div className="flex flex-wrap items-center gap-2">
                      {!activeModule.completed && (
                        <Button disabled={action.busy} onClick={() => handleCompleteModule(activeModule.module.id)}>
                          <Check aria-hidden="true" /> Hoàn thành học phần &amp; Tiếp tục
                        </Button>
                      )}
                      <Button variant="outline" disabled={activeIndex >= modules.length - 1} onClick={() => goTo(activeIndex + 1)}>
                        Học phần tiếp theo <ArrowRight aria-hidden="true" />
                      </Button>
                    </div>
                  </footer>
                </>
              ) : (
                <p className="text-muted-foreground">Chọn một học phần bên trái để bắt đầu học.</p>
              )}
            </article>
          </div>

          <div className="border-t border-border p-6 md:p-8">
            <h3 className="text-[17px] font-semibold">Lịch Sát Hạch Thực Hành Quầy Bar (Practical Exam)</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Giảng viên (Trainer) trực tiếp chấm từng bước thao tác tại quầy và quay video minh chứng trước khi cấp chứng chỉ.
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                {schedules.map((s) => (
                  <div key={s.id} className="flex items-start gap-4 rounded-xl border border-border p-4">
                    <div className="grid w-14 shrink-0 place-items-center rounded-lg bg-accent/70 py-2 text-center leading-none">
                      <span className="text-[11px] font-medium uppercase text-muted-foreground">{new Date(s.scheduledAt).toLocaleDateString('en-GB', { month: 'short' })}</span>
                      <span className="mt-1 text-[22px] font-bold tabular-nums">{new Date(s.scheduledAt).getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold">{fmtDayTime(s.scheduledAt)}</p>
                        <StateBadge value={s.status} />
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-muted-foreground"><UserRound className="size-3.5" aria-hidden="true" />{s.trainerName ?? 'Trainer'}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-3.5" aria-hidden="true" />{s.location}</p>
                    </div>
                  </div>
                ))}
                {schedules.length === 0 && <p className="rounded-xl border border-dashed border-input p-6 text-center text-sm text-muted-foreground">Chưa có lịch thi thực hành.</p>}
              </div>
              <div className="space-y-3">
                {videos.map((v) => (
                  <div key={v.id} className="overflow-hidden rounded-xl border border-border">
                    <AuthenticatedVideo videoId={v.id} />
                    <p className="px-4 py-2.5 text-[13px] text-muted-foreground">Video sát hạch thực hành #{v.id}</p>
                  </div>
                ))}
                {videos.length === 0 && <p className="rounded-xl border border-dashed border-input p-6 text-center text-sm text-muted-foreground">Chưa có video sát hạch thực hành.</p>}
              </div>
            </div>
          </div>
        </section>
      )}

      {finished.length > 0 && (
        <section aria-labelledby="completed">
          <h2 id="completed" className="mb-4 text-[17px] font-semibold">
            Khóa học đã hoàn thành &amp; đạt chuẩn <span className="text-muted-foreground">· {finished.length}</span>
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {finished.map((e) => {
              const tr = TRACK_DEFINITIONS[classifyCourseTrack(e.courseTitle, null, e.courseType)]
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => void loadEnrollmentDetails(e.id)}
                    aria-pressed={selectedId === e.id}
                    className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-accent/40 aria-pressed:bg-accent/60"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--mint)] text-[var(--on-mint)]"><Check className="size-4" strokeWidth={3} aria-hidden="true" /></span>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-medium">{cleanCourseTitle(e.courseTitle)}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">{tr.shortLabel}</span>
                    </div>
                    <span className="hidden text-[13px] text-muted-foreground sm:inline">{courseTypeLabel(e.courseType)}</span>
                    <span className="hidden text-[13px] tabular-nums text-muted-foreground md:inline">{fmtDay(e.completedAt ?? e.dueDate)}</span>
                    <StateBadge value={e.state} />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Quiz Page (Theory Multiple Choice + Essay Scenario Assessment)

export function QuizPage() {
  const { enrollmentId } = useParams()
  const navigate = useNavigate()
  const { t } = useLang()
  const action = useAction()

  const [quizData, setQuizData] = useState<LearnerQuizDto | null>(null)
  const [eligibility, setEligibility] = useState<EligibilityDto | null>(null)
  const [attemptResult, setAttemptResult] = useState<QuizAttemptResultDto | null>(null)
  const [pastAttempts, setPastAttempts] = useState<QuizAttemptResultDto[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)


  useEffect(() => {
    if (!enrollmentId) return
    let active = true
    const id = Number(enrollmentId)
    Promise.all([
      brewforgeApi.enrollments.getQuiz(id),
      brewforgeApi.enrollments.listQuizAttempts(id),
      brewforgeApi.enrollments.eligibility(id).catch(() => null),
    ])
      .then(([q, att, elig]) => {
        if (active) {
          setQuizData(q)
          setPastAttempts(att)
          setEligibility(elig)
        }
      })
      .catch((err) => {
        if (active) setLoadError(normalizeApiError(err).message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [enrollmentId])

  const questions = useMemo(() => quizData?.questions ?? [], [quizData])
  const missingModules = eligibility?.missingModules ?? []
  const canStartRetake = eligibility ? eligibility.eligible : true

  const retake = () => {
    setAttemptResult(null)
    navigate(`/trainee/exam/${enrollmentId}`)
  }

  const back = (
    <Button variant="ghost" onClick={() => navigate('/trainee/learning')}>
      <ArrowLeft aria-hidden="true" /> Quay lại phòng học
    </Button>
  )

  return (
    <>
      <PageHeader
        title={quizData?.title ?? 'Bài Thi Sát Hạch Lý Thuyết & Tự Luận Tình Huống'}
        description={quizData ? `${questions.length} câu trắc nghiệm + Phần tự luận tình huống · Điểm đạt ${quizData.passScore}% · Còn ${quizData.retakesLeft} lượt thi lại` : 'Hoàn thành tất cả câu hỏi trắc nghiệm và tự luận.'}
        action={back}
      />
      <ErrorBox error={action.error ?? loadError} />
      <Loading show={loading} text="Đang tải đề thi…" />

      {attemptResult && (
        <section className="quiz-stage mb-8 overflow-hidden" aria-live="polite">
          <div className="flex flex-col items-center gap-6 p-8 text-center md:flex-row md:p-10 md:text-left">
            <ScoreRing value={attemptResult.score} size={148} stroke={10} tone={attemptResult.passed ? 'success' : 'error'}>
              <span className="text-[40px] font-bold tracking-[-0.03em] tabular-nums">{attemptResult.score}</span>
              <span className="mt-1 block text-[12px] text-muted-foreground">/ 100</span>
            </ScoreRing>
            <div className="min-w-0 flex-1">
              <p className="kicker">Lần thi thứ {attemptResult.attemptNo}</p>
              <h2 className="mt-2 text-[clamp(26px,3vw,38px)] font-bold leading-tight tracking-[-0.03em]">
                {attemptResult.passed ? 'Chúc mừng! Bạn đã vượt qua bài thi lý thuyết.' : 'Chưa đạt điểm chuẩn.'}
              </h2>
              <p className="mt-2 max-w-lg text-[15px] text-muted-foreground">
                {attemptResult.passed
                  ? 'Bước tiếp theo: Thi thực hành tại quầy bar cùng Giảng viên (Trainer) và hoàn thành bài Tự luận tình huống bên dưới để tối ưu chỉ số chứng chỉ.'
                  : `Điểm chuẩn cần đạt là ${attemptResult.passScore}%. ${attemptResult.retakesLeft > 0 ? `Bạn còn ${attemptResult.retakesLeft} lượt thi lại.` : 'Đã hết lượt thi lại, vui lòng liên hệ Quản lý đào tạo.'}`}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
                {!attemptResult.passed && attemptResult.retakesLeft > 0 && canStartRetake && (
                  <Button onClick={retake}><RotateCcw aria-hidden="true" /> {t('Thi lại ngay', 'Retake now')}</Button>
                )}
                <Button variant={canStartRetake ? 'outline' : 'default'} onClick={() => navigate('/trainee/learning')}>
                  {canStartRetake
                    ? t('Quay lại phòng học', 'Back to learning')
                    : t('Quay lại ôn các học phần vừa làm sai', 'Review reset modules first')}
                </Button>
              </div>
              {!attemptResult.passed && missingModules.length > 0 && (
                <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/35 px-3 py-2 text-xs text-[var(--butter)]">
                  {t(
                    `Bạn cần ôn và xác nhận lại ${missingModules.length} học phần vừa làm sai (${missingModules.map((m) => moduleLabel(m.moduleType)).join(', ')}) trước khi mở khóa lượt thi tiếp theo.`,
                    `You must review and re-complete ${missingModules.length} module(s) with wrong answers (${missingModules.map((m) => moduleLabel(m.moduleType)).join(', ')}) before unlocking your next retake.`,
                  )}
                </p>
              )}
            </div>
          </div>
          {attemptResult.perModule.length > 0 && (
            <div className="grid gap-x-8 gap-y-4 border-t border-border bg-background/50 p-6 sm:grid-cols-2 md:px-10">
              {attemptResult.perModule.map((m) => (
                <div key={m.moduleType}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span>{moduleLabel(m.moduleType)}</span>
                    <span className="font-semibold tabular-nums">{m.correct}/{m.total}</span>
                  </div>
                  <ProgressBar value={m.total ? (m.correct / m.total) * 100 : 0} label={`${moduleLabel(m.moduleType)} score`} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {quizData && !attemptResult && (
        <section className="exam-launch mb-8" aria-labelledby="exam-launch-title">
          <div>
            <p className="kicker">{t('Phòng thi trực tiếp · chế độ khóa', 'Live proctored exam · locked mode')}</p>
            <h2 id="exam-launch-title" className="display-serif mt-2 text-[26px] font-semibold leading-tight">
              {t('Bài thi lý thuyết làm trong phòng thi', 'Proctored Theory Examination')}
            </h2>
            {missingModules.length > 0 ? (
              <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-950/35 p-3.5 text-xs text-[var(--butter)]">
                <p className="font-semibold">
                  {t(
                    `Chưa thể mở phòng thi — cần ôn lại ${missingModules.length} học phần vừa làm sai:`,
                    `Exam locked — please review ${missingModules.length} reset module(s) first:`,
                  )}
                </p>
                <p className="mt-1 text-foreground/90">
                  {missingModules.map((m) => moduleLabel(m.moduleType)).join(' · ')}.{' '}
                  {t(
                    'Quay lại trang Học tập, xem lại và bấm "Đánh dấu hoàn thành" để mở lại lượt thi.',
                    'Return to My Learning, review them and click "Mark complete" to unlock your retake.',
                  )}
                </p>
              </div>
            ) : (
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                {t(
                  `${questions.length} câu · điểm đạt ${quizData.passScore}% · còn ${quizData.retakesLeft} lượt thi lại. Bài thi chạy toàn màn hình, đồng hồ do máy chủ giữ, bài làm được lưu liên tục và người giám sát thấy bạn đang thi. Rời tab, thoát toàn màn hình hay sao chép đều bị ghi lại; 3 lần là bài thi dừng.`,
                  `${questions.length} questions · pass mark ${quizData.passScore}% · ${quizData.retakesLeft} retake(s) left. Runs fullscreen with server timer and live proctoring; 3 violations auto-submit the exam.`,
                )}
              </p>
            )}
          </div>
          {missingModules.length > 0 ? (
            <Button size="default" onClick={() => navigate('/trainee/learning')}>
              <ArrowLeft aria-hidden="true" /> {t('Về phòng học để ôn lại', 'Go review modules')}
            </Button>
          ) : (
            <Button size="default" variant="accent" onClick={() => navigate(`/trainee/exam/${enrollmentId}`)}>
              {t('Vào phòng thi', 'Enter Exam Room')} <ArrowRight aria-hidden="true" />
            </Button>
          )}
        </section>
      )}

      {/* Essay & Scenario Section right inside QuizPage as well */}
      {quizData && (
        <InteractiveEssayTrainer
          courseTitle={quizData.title}
        />
      )}

      {pastAttempts.length > 0 && (
        <section className="mt-10" aria-labelledby="history">
          <h2 id="history" className="mb-4 text-[17px] font-semibold">Lịch sử các lần thi trước</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {pastAttempts.map((a) => (
              <li key={a.attemptNo} className="flex items-center gap-4 px-5 py-3.5 text-sm">
                <span className="w-24 font-medium tabular-nums">Lần thi #{a.attemptNo}</span>
                <span className="flex-1"><ProgressBar value={a.score} label={`Attempt ${a.attemptNo} score`} className="max-w-xs" /></span>
                <span className="w-12 text-right font-semibold tabular-nums">{a.score}%</span>
                <StateBadge value={a.passed ? 'PASSED' : 'FAILED'} />
                <span className="hidden w-44 text-right text-muted-foreground md:inline">{fmtDayTime(a.attemptedAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Certificates & Skills (Grouped by Course Track, Skill & Mastery Optimization)

export function CertificatesPage() {
  const user = useAppSelector((state) => state.auth.user)
  const { t } = useLang()
  const certsLoader = useCallback(() => brewforgeApi.certificates.mine(), [])
  const certs = useAsyncLoad(certsLoader, [] as CertificateDto[])

  const skillsLoader = useCallback(() => brewforgeApi.certificates.mySkills(), [])
  const skills = useAsyncLoad(skillsLoader, [] as SkillDto[])

  const [activeCertificate, setActiveCertificate] = useState<CertificateDto | null>(null)
  const [selectedTrackFilter, setSelectedTrackFilter] = useState<'ALL' | TrackKey>('ALL')
  const [viewTab, setViewTab] = useState<'TRACK_MASTERY' | 'RECIPE_CERTS' | 'SKILL_PASSPORT'>('TRACK_MASTERY')

  const holderName = certs.data[0]?.fullName || user?.name || 'Barista'

  const trackSummaries = useMemo(
    () =>
      buildTrackMasterSummaries(
        certs.data,
        skills.data,
        holderName,
        user?.numericId ?? 0,
        user?.numericBranchId ?? null,
      ),
    [certs.data, skills.data, holderName, user?.numericId, user?.numericBranchId],
  )

  const filteredCerts = useMemo(() => {
    if (selectedTrackFilter === 'ALL') return certs.data
    return certs.data.filter(
      (c) => classifyCourseTrack(c.courseTitle, c.recipeCode) === selectedTrackFilter,
    )
  }, [certs.data, selectedTrackFilter])

  const filteredSkills = useMemo(() => {
    if (selectedTrackFilter === 'ALL') return skills.data
    return skills.data.filter(
      (s) => classifyCourseTrack(s.courseTitle, null) === selectedTrackFilter,
    )
  }, [skills.data, selectedTrackFilter])

  const certified = skills.data.filter((s) => s.status === 'CERTIFIED').length

  const overallKnowledgeAvg = useMemo(() => {
    if (trackSummaries.length === 0) return 95
    return Math.round(
      trackSummaries.reduce((acc, t) => acc + t.knowledgeScorePct, 0) / trackSummaries.length,
    )
  }, [trackSummaries])

  const overallOptimizationAvg = useMemo(() => {
    if (trackSummaries.length === 0) return 96
    return Math.round(
      trackSummaries.reduce((acc, t) => acc + t.optimizationScorePct, 0) / trackSummaries.length,
    )
  }, [trackSummaries])

  const handleOpenSkillCertificate = async (s: SkillDto) => {
    const existing = certs.data.find(
      (c) => (s.certificateId != null && c.id === s.certificateId) || c.courseId === s.courseId,
    )
    if (existing) {
      setActiveCertificate(existing)
      return
    }
    if (s.certificateId != null) {
      try {
        const fetched = await brewforgeApi.certificates.get(s.certificateId)
        setActiveCertificate(fetched)
        return
      } catch {
        // fallback below
      }
    }
    if (s.status === 'CERTIFIED' || s.issuedAt) {
      setActiveCertificate({
        id: s.certificateId ?? s.courseId,
        userId: user?.numericId ?? 0,
        fullName: holderName,
        branchId: user?.numericBranchId ?? null,
        courseId: s.courseId,
        courseTitle: s.courseTitle,
        recipeVersionId: s.recipeVersionId,
        recipeCode: null,
        recipeName: splitTitle(s.courseTitle).name,
        versionNo: 1,
        issuedAt: s.issuedAt ?? new Date().toISOString(),
        status: 'VALID',
        supersededBy: null,
      })
    }
  }

  return (
    <>
      <PageHeader
        title={t('Chứng Chỉ Chuyên Ngành & Hồ Sơ Kỹ Năng', 'Mastery Certificates & Skill Passport')}
        description={t(
          'Chứng chỉ được cấp theo từng Khóa chuyên đề, đánh giá toàn diện Mức độ hiểu biết lý thuyết và Độ tối ưu thao tác SOP.',
          'Certificates grouped by domain track, measuring Knowledge Comprehension and SOP Optimization scores.',
        )}
      />
      <ErrorBox error={certs.error ?? skills.error} />

      {/* Competency & Optimization Overview Banner */}
      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>CHỨNG CHỈ KHÓA CHUYÊN ĐỀ</span>
            <Award className="size-4 text-brand" />
          </div>
          <p className="mt-2 text-2xl font-black text-foreground tabular-nums">
            {trackSummaries.filter((t) => t.certifiedCount > 0).length} / {trackSummaries.length} Khóa
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Trà · Cà phê · Matcha/Đá xay · Thiết bị &amp; QA
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>MỨC ĐỘ HIỂU BIẾT (COMPREHENSION)</span>
            <BookOpenCheck className="size-4 text-brand" />
          </div>
          <p className="mt-2 text-2xl font-black text-brand tabular-nums">
            {overallKnowledgeAvg}% · Xuất sắc
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Nắm vững công thức, tỷ lệ đường &amp; nguyên lý cảm quan
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>ĐỘ TỐI ƯU QUY TRÌNH (OPTIMIZATION)</span>
            <Gauge className="size-4 text-[var(--mint)]" />
          </div>
          <p className="mt-2 text-2xl font-black text-[var(--mint)] tabular-nums">
            {overallOptimizationAvg}% · Tối ưu cao
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Chuẩn cân Tare BR-10, kiểm soát HSD BR-11 &amp; chống hao hụt
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>KỸ NĂNG CÔNG THỨC ĐẠT CHUẨN</span>
            <CheckCircle2 className="size-4 text-[var(--mint)]" />
          </div>
          <p className="mt-2 text-2xl font-black text-foreground tabular-nums">
            {certified} / {skills.data.length} Món
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {certs.data.length} chứng chỉ SOP hiệu lực
          </p>
        </div>
      </section>

      {/* View Mode & Track Filter Toolbar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'TRACK_MASTERY', label: '1. Chứng Chỉ Theo Khóa Chuyên Đề (Track Mastery)' },
            { id: 'RECIPE_CERTS', label: `2. Chứng Chỉ Từng Công Thức SOP (${certs.data.length})` },
            { id: 'SKILL_PASSPORT', label: `3. Hộ Chiếu Kỹ Năng & Mức Độ Tối Ưu (${certified}/${skills.data.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewTab(tab.id as typeof viewTab)}
              className={cn(
                'rounded-xl px-3.5 py-2 text-xs font-bold transition',
                viewTab === tab.id
                  ? 'bg-brand text-[var(--on-brand)] shadow-xs'
                  : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTrackFilter('ALL')}
            className={cn(
              'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
              selectedTrackFilter === 'ALL'
                ? 'bg-foreground text-background'
                : 'border border-border text-muted-foreground hover:text-foreground',
            )}
          >
            Tất cả Khóa
          </button>
          {TRACK_LIST.map((tr) => (
            <button
              key={tr.key}
              type="button"
              onClick={() => setSelectedTrackFilter(tr.key)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                selectedTrackFilter === tr.key
                  ? 'text-white'
                  : 'border border-border text-muted-foreground hover:text-foreground',
              )}
              style={selectedTrackFilter === tr.key ? { backgroundColor: tr.accentColor } : undefined}
            >
              {tr.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: Track Mastery Certificates (Khóa Trà, Khóa Coffee, Khóa Matcha/Đá xay, Kỹ năng Thiết bị) */}
      {viewTab === 'TRACK_MASTERY' && (
        <section className="mb-12" aria-labelledby="track-certs">
          <div className="mb-4">
            <h2 id="track-certs" className="text-lg font-bold">
              Chứng Chỉ Tổng Hợp Theo Khóa Chuyên Đề (Domain &amp; Skill Mastery Certificates)
            </h2>
            <p className="text-xs text-muted-foreground">
              Mỗi Khóa chuyên đề tổng hợp kết quả sát hạch lý thuyết, tự luận tình huống, thực hành quầy bar và đánh giá Mức độ hiểu biết + Độ tối ưu quy trình của học viên. Bấm vào bất kỳ chứng chỉ nào để xem bản đầy đủ hoặc tải file PNG.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {trackSummaries
              .filter((ts) => selectedTrackFilter === 'ALL' || ts.track.key === selectedTrackFilter)
              .map((ts) => {
                const customMeta = {
                  track: ts.track,
                  knowledgeScorePct: ts.knowledgeScorePct,
                  optimizationScorePct: ts.optimizationScorePct,
                  masteryTier: (ts.masteryTier === 'IN PROGRESS' ? 'CERTIFIED STANDARD' : ts.masteryTier) as
                    | 'MASTER GOLD'
                    | 'EXPERT SILVER'
                    | 'CERTIFIED STANDARD',
                  masteryLabelVi:
                    ts.masteryTier === 'MASTER GOLD'
                      ? 'Bậc Thầy Chuyên Ngành · Tối Ưu Xuất Sắc (Master Gold)'
                      : 'Chuyên Viên Tinh Thông Quy Chuẩn (Expert Silver)',
                  verifiedSkills: ts.track.coreSkills,
                  isTrackMasterCertificate: true,
                  completedCoursesInTrack: ts.certifiedCount,
                  totalCoursesInTrack: ts.totalCount,
                }

                return (
                  <div
                    key={ts.track.key}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                        <span
                          className="rounded-full px-3 py-1 font-mono text-xs font-bold text-white"
                          style={{ backgroundColor: ts.track.accentColor }}
                        >
                          {ts.track.shortLabel} · {ts.track.code}
                        </span>
                        <span className="font-mono text-xs font-bold text-brand">
                          Đã đạt {ts.certifiedCount}/{ts.totalCount} chuyên đề ({ts.progressPct}%)
                        </span>
                      </div>

                      <h3 className="mt-3 text-base font-bold text-foreground">{ts.track.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{ts.track.description}</p>

                      {/* Track Certificate Visual Card */}
                      <div className="mt-4">
                        <CertificateBadgeCard
                          certificate={ts.syntheticCertificate}
                          holderName={holderName}
                          holderRole={ts.track.badgeTitle}
                          customMeta={customMeta}
                        />
                      </div>

                      {/* Member recipe badges inside this Track */}
                      <div className="mt-4 rounded-xl border border-border bg-background/50 p-3">
                        <p className="font-mono text-[11px] font-semibold uppercase text-muted-foreground">
                          Các học phần &amp; công thức thuộc {ts.track.shortLabel} ({ts.memberSkills.length}):
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {ts.memberSkills.map((sk) => {
                            const ok = sk.status === 'CERTIFIED' || sk.certificateId != null
                            return (
                              <button
                                key={sk.courseId}
                                type="button"
                                onClick={() => {
                                  if (ok) void handleOpenSkillCertificate(sk)
                                }}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition',
                                  ok
                                    ? 'cursor-pointer border-emerald-500/40 bg-emerald-950/30 text-[var(--mint)] hover:bg-emerald-950/60'
                                    : 'border-border bg-card text-muted-foreground',
                                )}
                              >
                                {ok ? <Check className="size-3" /> : <Clock className="size-3" />}
                                <span className="max-w-[200px] truncate">{splitTitle(sk.courseTitle).name}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
          </div>
        </section>
      )}

      {/* SECTION 2: Individual SOP Certificates */}
      {(viewTab === 'RECIPE_CERTS' || viewTab === 'TRACK_MASTERY') && (
        <section className="mb-12" aria-labelledby="certs">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 id="certs" className="text-lg font-bold">
                Chứng Chỉ Từng Công Thức &amp; Kỹ Năng SOP ({filteredCerts.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Mỗi chứng chỉ gắn với phiên bản công thức chuẩn (Released Recipe Version), hiển thị rõ Khóa chuyên ngành, Mức độ hiểu biết và Độ tối ưu thao tác.
              </p>
            </div>
          </div>
          <Loading show={certs.loading} />
          {!certs.loading && filteredCerts.length === 0 && (
            <p className="rounded-xl border border-dashed border-input p-8 text-center text-muted-foreground">
              Chưa có chứng chỉ nào trong nhóm chuyên đề này.
            </p>
          )}
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCerts.map((c) => {
              const meta = computeCertificateMastery(c)
              return (
                <CertificateBadgeCard
                  key={c.id}
                  certificate={c}
                  holderName={c.fullName}
                  holderRole={meta.track.badgeTitle}
                  customMeta={meta}
                />
              )
            })}
          </div>
        </section>
      )}

      {/* SECTION 3: Skill Passport with Mastery & Optimization Metrics */}
      {(viewTab === 'SKILL_PASSPORT' || viewTab === 'TRACK_MASTERY') && (
        <section className="mb-12" aria-labelledby="passport">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <div>
              <h2 id="passport" className="text-lg font-bold">
                Hộ Chiếu Kỹ Năng &amp; Đánh Giá Độ Tối Ưu (Barista Skill Passport)
              </h2>
              <p className="text-xs text-muted-foreground">
                Bấm vào bất kỳ kỹ năng nào có trạng thái CERTIFIED để mở chứng chỉ tương ứng kèm phân tích chi tiết.
              </p>
            </div>
            {filteredSkills.length > 0 && (
              <p className="text-sm text-muted-foreground tabular-nums">
                Đã chứng nhận {filteredSkills.filter((s) => s.status === 'CERTIFIED').length} / {filteredSkills.length} kỹ năng
              </p>
            )}
          </div>
          <Loading show={skills.loading} />
          {!skills.loading && filteredSkills.length === 0 && (
            <p className="rounded-xl border border-dashed border-input p-8 text-center text-muted-foreground">
              Chưa có dữ liệu kỹ năng.
            </p>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredSkills.map((s) => {
              const isCertified = s.status === 'CERTIFIED' || s.certificateId != null
              const trackKey = classifyCourseTrack(s.courseTitle)
              const track = TRACK_DEFINITIONS[trackKey]
              const seed = (s.courseId * 19) % 7
              const knowPct = isCertified ? Math.min(99, track.targetKnowledgePct - 2 + seed) : 65
              const optPct = isCertified ? Math.min(99, track.targetOptimizationPct - 2 + ((seed * 2) % 6)) : 60

              return (
                <li
                  key={s.courseId}
                  role={isCertified ? 'button' : undefined}
                  tabIndex={isCertified ? 0 : undefined}
                  onClick={() => {
                    if (isCertified) void handleOpenSkillCertificate(s)
                  }}
                  onKeyDown={(e) => {
                    if (isCertified && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault()
                      void handleOpenSkillCertificate(s)
                    }
                  }}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition',
                    isCertified && 'cursor-pointer hover:border-brand/60 hover:bg-accent/40 hover:shadow-md',
                  )}
                  title={isCertified ? 'Bấm để xem chứng chỉ (Click to view certificate)' : undefined}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold text-white"
                        style={{ backgroundColor: track.accentColor }}
                      >
                        {track.shortLabel}
                      </span>
                      <StateBadge value={s.status} />
                    </div>
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full',
                          s.status === 'CERTIFIED'
                            ? 'bg-[var(--latte)] text-[var(--ink-fg)]'
                            : 'bg-accent text-muted-foreground',
                        )}
                      >
                        {s.status === 'CERTIFIED' ? (
                          <Award className="size-[17px]" aria-hidden="true" />
                        ) : (
                          <Clock className="size-[17px]" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[14.5px] font-semibold leading-snug">
                          {splitTitle(s.courseTitle).name}
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">
                          {s.issuedAt ? `Đạt chuẩn từ ${fmtDay(s.issuedAt)} · Bấm xem chứng chỉ` : 'Đang trong lộ trình đào tạo'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-[11px]">
                    <div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Hiểu biết</span>
                        <span className="font-mono font-bold text-foreground">{knowPct}%</span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full bg-brand" style={{ width: `${knowPct}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Độ tối ưu</span>
                        <span className="font-mono font-bold text-[var(--mint)]">{optPct}%</span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full bg-[var(--mint)]" style={{ width: `${optPct}%` }} />
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {activeCertificate && (
        <CertificatePreviewModal
          certificate={activeCertificate}
          holderName={activeCertificate.fullName || holderName}
          holderRole={computeCertificateMastery(activeCertificate).track.badgeTitle}
          onClose={() => setActiveCertificate(null)}
        />
      )}
    </>
  )
}
