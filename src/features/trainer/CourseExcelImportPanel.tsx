import { useState } from 'react'
import * as XLSX from 'xlsx'
import { Download, FileSpreadsheet, Upload } from 'lucide-react'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { ErrorBox, SuccessBox, useAction } from '@/components/common/Kit'
import { useLang } from '@/i18n/LanguageContext'
import { brewforgeApi } from '@/services/brewforgeApi'
import { classifyCourseTrack, saveCustomEssayPrompt } from '@/features/trainee/trainingTracks'
import type { CourseDetailDto, CourseType, RecipeDto } from '@/types/backend'

interface ParsedCourseRow {
  title: string
  courseType: CourseType
  recipeCode?: string
  description?: string
}

interface ParsedLessonRow {
  moduleType: string
  title: string
  content: string
  mediaUrl?: string
}

interface ParsedQuizRow {
  moduleType: string
  prompt: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  correctOption: 'A' | 'B' | 'C' | 'D'
  explanation?: string
}

interface ParsedEssayRow {
  moduleType: string
  title: string
  scenarioPrompt: string
  rubricKeywords: string
  modelAnswer: string
}

function downloadWorkbook(wb: XLSX.WorkBook, filename: string) {
  XLSX.writeFile(wb, filename)
}

export function CourseExcelImportPanel({
  selectedCourse,
  recipes,
  onImported,
}: {
  selectedCourse: CourseDetailDto | null
  recipes: RecipeDto[]
  onImported: () => void
}) {
  const { t } = useLang()
  const action = useAction()
  const [mode, setMode] = useState<'content' | 'courses'>(selectedCourse ? 'content' : 'courses')
  const [fileName, setFileName] = useState('')
  const [parsedCourses, setParsedCourses] = useState<ParsedCourseRow[]>([])
  const [parsedLessons, setParsedLessons] = useState<ParsedLessonRow[]>([])
  const [parsedQuizzes, setParsedQuizzes] = useState<ParsedQuizRow[]>([])
  const [parsedEssays, setParsedEssays] = useState<ParsedEssayRow[]>([])
  const [parseError, setParseError] = useState<string | null>(null)

  const handleDownloadCourseTemplate = () => {
    const wb = XLSX.utils.book_new()
    const rows = [
      {
        Title: 'Chuẩn hóa Pha Chế: Trà Ô Long Kem Muối',
        CourseType: 'PRODUCT',
        RecipeCode: 'PL01',
        Description: 'Khóa đào tạo chuẩn hóa công thức và thao tác quầy bar.',
      },
      {
        Title: 'Kỹ Năng Vận Hành Máy Xay & Cân Tare',
        CourseType: 'GENERAL',
        RecipeCode: '',
        Description: 'Đào tạo chung về bảo trì thiết bị và quy chuẩn cân định lượng.',
      },
    ]
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Courses')
    downloadWorkbook(wb, 'brewforge-courses-template.xlsx')
  }

  const handleDownloadContentTemplate = () => {
    const wb = XLSX.utils.book_new()
    const lessons = [
      {
        ModuleType: 'TECHNIQUE',
        Title: 'Kỹ thuật đánh sữa Microfoam 60-65°C',
        Content: 'Đặt vòi hơi lệch tâm 1cm, tạo xoáy mịn và dừng ở 62°C để không sốc nhiệt đạm sữa.',
        MediaUrl: '',
      },
      {
        ModuleType: 'COMMON_MISTAKES',
        Title: 'Lỗi thường gặp khi đong đường 6 mức',
        Content: 'Luôn bấm Tare về 0g trước mỗi nguyên liệu; không ước lượng bằng mắt.',
        MediaUrl: '',
      },
    ]
    const quiz = [
      {
        ModuleType: 'TECHNIQUE',
        Prompt: 'Nhiệt độ đánh sữa tươi chuẩn SOP để giữ vị ngọt tự nhiên là bao nhiêu?',
        OptionA: '50-55°C',
        OptionB: '60-65°C',
        OptionC: '75-80°C',
        OptionD: '85-90°C',
        CorrectOption: 'B',
        Explanation: 'Trên 68°C đạm sữa bị biến tính gây mùi khét và mất vị ngọt tự nhiên.',
      },
    ]
    const essays = [
      {
        ModuleType: 'EXCEPTION_HANDLING',
        Title: 'Xử lý ly trà sữa bị tách lớp kem khi giao hàng',
        ScenarioPrompt: 'Khách phản ánh ly Ô Long Kem Muối bị chìm kem sau 10 phút mang đi. Bạn xử lý và hiệu chỉnh thao tác quầy như thế nào?',
        RubricKeywords: 'đánh kem:Độ đặc kem chuẩn ruy băng;nhiệt độ:Nhiệt độ kem lạnh 2-6°C;đá:Tỷ lệ đá đỡ lớp kem;xin lỗi:Quy trình đổi ly cho khách',
        ModelAnswer: 'Xin lỗi và đổi ly mới ngay; kiểm tra nhiệt độ bảo quản kem (2-6°C), đánh kem đạt độ chảy ruy băng và rót nhẹ qua mặt thìa lên trên mặt đá.',
      },
    ]
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lessons), 'Lessons')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(quiz), 'Quiz')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(essays), 'Essays')
    downloadWorkbook(wb, 'brewforge-course-content-template.xlsx')
  }

  const handleFileChange = async (file: File | null) => {
    setParseError(null)
    setParsedCourses([])
    setParsedLessons([])
    setParsedQuizzes([])
    setParsedEssays([])
    if (!file) {
      setFileName('')
      return
    }
    setFileName(file.name)
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      const sheetNames = wb.SheetNames

      if (mode === 'courses') {
        const ws = wb.Sheets['Courses'] ?? wb.Sheets[sheetNames[0]]
        const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' })
        const list: ParsedCourseRow[] = raw
          .map((r) => ({
            title: String(r.Title ?? r.title ?? '').trim(),
            courseType: (String(r.CourseType ?? r.courseType ?? 'GENERAL').trim().toUpperCase() === 'PRODUCT' ? 'PRODUCT' : 'GENERAL') as CourseType,
            recipeCode: String(r.RecipeCode ?? r.recipeCode ?? '').trim() || undefined,
            description: String(r.Description ?? r.description ?? '').trim() || undefined,
          }))
          .filter((r) => r.title.length > 0)
        setParsedCourses(list)
        if (list.length === 0) setParseError(t('Không tìm thấy dòng khóa học hợp lệ (cần cột Title).', 'No valid course rows found (Title column required).'))
      } else {
        const readSheet = (name: string) => {
          const found = sheetNames.find((s) => s.toLowerCase() === name.toLowerCase())
          return found ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[found], { defval: '' }) : []
        }
        // Support multi-sheet XLSX (Lessons, Quiz, Essays) or single-sheet CSV
        let lessonRaw = readSheet('Lessons')
        const quizRaw = readSheet('Quiz')
        const essayRaw = readSheet('Essays')
        if (lessonRaw.length === 0 && quizRaw.length === 0 && essayRaw.length === 0 && sheetNames.length > 0) {
          const firstRaw = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetNames[0]], { defval: '' })
          if (firstRaw[0] && ('OptionA' in firstRaw[0] || 'Prompt' in firstRaw[0])) {
            quizRaw.push(...firstRaw)
          } else if (firstRaw[0] && ('ScenarioPrompt' in firstRaw[0] || 'RubricKeywords' in firstRaw[0])) {
            essayRaw.push(...firstRaw)
          } else {
            lessonRaw = firstRaw
          }
        }

        const lessons: ParsedLessonRow[] = lessonRaw
          .map((r) => ({
            moduleType: String(r.ModuleType ?? r.moduleType ?? 'STANDARD_PROCEDURE').trim().toUpperCase(),
            title: String(r.Title ?? r.title ?? '').trim(),
            content: String(r.Content ?? r.content ?? '').trim(),
            mediaUrl: String(r.MediaUrl ?? r.mediaUrl ?? '').trim() || undefined,
          }))
          .filter((r) => r.title.length > 0)

        const quizzes: ParsedQuizRow[] = quizRaw
          .map((r) => {
            const corr = String(r.CorrectOption ?? r.correctOption ?? 'A').trim().toUpperCase()
            const correctOption = (['A', 'B', 'C', 'D'].includes(corr) ? corr : 'A') as 'A' | 'B' | 'C' | 'D'
            return {
              moduleType: String(r.ModuleType ?? r.moduleType ?? 'TECHNIQUE').trim().toUpperCase(),
              prompt: String(r.Prompt ?? r.prompt ?? '').trim(),
              optionA: String(r.OptionA ?? r.optionA ?? '').trim(),
              optionB: String(r.OptionB ?? r.optionB ?? '').trim(),
              optionC: String(r.OptionC ?? r.optionC ?? '').trim(),
              optionD: String(r.OptionD ?? r.optionD ?? '').trim(),
              correctOption,
              explanation: String(r.Explanation ?? r.explanation ?? '').trim() || undefined,
            }
          })
          .filter((r) => r.prompt.length > 0 && r.optionA.length > 0 && r.optionB.length > 0)

        const essays: ParsedEssayRow[] = essayRaw
          .map((r) => ({
            moduleType: String(r.ModuleType ?? r.moduleType ?? 'EXCEPTION_HANDLING').trim().toUpperCase(),
            title: String(r.Title ?? r.title ?? '').trim(),
            scenarioPrompt: String(r.ScenarioPrompt ?? r.scenarioPrompt ?? '').trim(),
            rubricKeywords: String(r.RubricKeywords ?? r.rubricKeywords ?? '').trim(),
            modelAnswer: String(r.ModelAnswer ?? r.modelAnswer ?? '').trim(),
          }))
          .filter((r) => r.title.length > 0 && r.scenarioPrompt.length > 0)

        setParsedLessons(lessons)
        setParsedQuizzes(quizzes)
        setParsedEssays(essays)
        if (lessons.length + quizzes.length + essays.length === 0) {
          setParseError(t('File không có dòng hợp lệ. Hãy tải file mẫu Excel bên cạnh để điền đúng cột.', 'No valid rows found. Download the Excel template to match the required columns.'))
        }
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse Excel/CSV file.')
    }
  }

  const handleImportCourses = () => {
    void action.run(
      async () => {
        let created = 0
        for (const row of parsedCourses) {
          const matchedRecipe = row.recipeCode
            ? recipes.find((r) => r.recipeCode.toUpperCase() === row.recipeCode!.toUpperCase() && r.releasedVersionId)
            : undefined
          await brewforgeApi.courses.create({
            title: row.title,
            courseType: matchedRecipe ? 'PRODUCT' : row.courseType,
            recipeVersionId: matchedRecipe?.releasedVersionId ?? null,
          })
          created += 1
        }
        return created
      },
      (count) => t(`Đã import thành công ${count} khóa học từ Excel!`, `Successfully imported ${count} courses from Excel!`),
      () => {
        setParsedCourses([])
        setFileName('')
        onImported()
      },
    )
  }

  const handleImportContent = () => {
    if (!selectedCourse) return
    void action.run(
      async () => {
        let lOk = 0
        let qOk = 0
        let eOk = 0
        const findModule = (mType: string) =>
          selectedCourse.modules.find((m) => m.moduleType === mType) ?? selectedCourse.modules[0]

        for (const l of parsedLessons) {
          const mod = findModule(l.moduleType)
          if (!mod) continue
          await brewforgeApi.courses.addLesson(mod.id, {
            title: l.title,
            content: l.content || null,
            mediaUrl: l.mediaUrl || null,
          })
          lOk += 1
        }

        for (const q of parsedQuizzes) {
          const mod = findModule(q.moduleType)
          if (!mod) continue
          await brewforgeApi.courses.addQuestion(selectedCourse.id, {
            courseModuleId: mod.id,
            questionText: q.prompt,
            options: [
              { key: 'A', text: q.optionA },
              { key: 'B', text: q.optionB },
              ...(q.optionC ? [{ key: 'C', text: q.optionC }] : []),
              ...(q.optionD ? [{ key: 'D', text: q.optionD }] : []),
            ],
            correctOption: q.correctOption,
          })
          qOk += 1
        }

        for (const e of parsedEssays) {
          const rubric = e.rubricKeywords
            .split(/[;\n]/)
            .map((part) => part.trim())
            .filter(Boolean)
            .map((part) => {
              const [kw, label] = part.split(':')
              return { keyword: (kw ?? '').trim(), label: (label ?? kw ?? '').trim(), weight: 25, category: 'TECHNIQUE' as const }
            })
            .filter((k) => k.keyword.length > 0)

          saveCustomEssayPrompt({
            id: `excel-essay-${Date.now()}-${eOk}`,
            courseId: selectedCourse.id,
            trackKey: classifyCourseTrack(selectedCourse.title, selectedCourse.recipeCode, selectedCourse.courseType),
            moduleType: e.moduleType,
            title: e.title,
            scenarioPrompt: e.scenarioPrompt,
            rubricKeywords: rubric.length > 0 ? rubric : [{ keyword: 'SOP', label: 'Đúng chuẩn SOP', weight: 100, category: 'KNOWLEDGE' as const }],
            modelAnswer: e.modelAnswer || e.scenarioPrompt,
          })
          const mod = findModule(e.moduleType)
          if (mod) {
            await brewforgeApi.courses.addLesson(mod.id, {
              title: `[Tự luận] ${e.title}`,
              content: `Tình huống: ${e.scenarioPrompt}\n\nĐáp án mẫu: ${e.modelAnswer}`,
              mediaUrl: null,
            })
          }
          eOk += 1
        }

        return { lOk, qOk, eOk }
      },
      ({ lOk, qOk, eOk }) =>
        t(
          `Import Excel hoàn tất: +${lOk} bài học, +${qOk} câu trắc nghiệm, +${eOk} bài tự luận!`,
          `Excel import complete: +${lOk} lessons, +${qOk} quiz questions, +${eOk} essay prompts!`,
        ),
      () => {
        setParsedLessons([])
        setParsedQuizzes([])
        setParsedEssays([])
        setFileName('')
        onImported()
      },
    )
  }

  const totalContentRows = parsedLessons.length + parsedQuizzes.length + parsedEssays.length

  return (
    <Panel
      title={t('Import hàng loạt từ Excel (.xlsx / .csv)', 'Bulk Import from Excel (.xlsx / .csv)')}
      description={t(
        'Tải file mẫu Excel đúng định dạng rồi upload để đẩy nhanh Khóa học, Bài học, Câu hỏi trắc nghiệm và Bài tập Tự luận lên hệ thống.',
        'Download the formatted Excel template and upload to bulk-import Courses, Lessons, Quiz Questions, and Essay Case Studies.',
      )}
    >
      <ErrorBox error={parseError ?? action.error} />
      <SuccessBox message={action.message} />

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Button size="sm" variant={mode === 'content' ? 'default' : 'outline'} onClick={() => setMode('content')}>
          <FileSpreadsheet className="size-4 mr-1.5" />
          {t('Import Bài học / Quiz / Tự luận', 'Import Lessons / Quiz / Essays')}
        </Button>
        <Button size="sm" variant={mode === 'courses' ? 'default' : 'outline'} onClick={() => setMode('courses')}>
          <FileSpreadsheet className="size-4 mr-1.5" />
          {t('Import Danh sách Khóa học', 'Import Courses List')}
        </Button>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={mode === 'courses' ? handleDownloadCourseTemplate : handleDownloadContentTemplate}>
            <Download className="size-4 mr-1.5" />
            {mode === 'courses'
              ? t('Tải mẫu Excel Khóa học', 'Download Courses Template (.xlsx)')
              : t('Tải mẫu Excel Bài học + Quiz + Tự luận', 'Download Content Template (.xlsx)')}
          </Button>
        </div>
      </div>

      {mode === 'content' && !selectedCourse && (
        <p className="text-xs text-amber-400 mb-3">
          {t('Hãy chọn một khóa học ở bảng danh sách trước khi import Bài học / Quiz / Tự luận.', 'Select a course from the list first to import Lessons, Quiz, or Essays into it.')}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border p-4 bg-muted/15">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-muted/40">
          <Upload className="size-4" />
          <span>{fileName || t('Chọn file .xlsx hoặc .csv…', 'Choose .xlsx or .csv file…')}</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            className="sr-only"
            onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
          />
        </label>

        {mode === 'courses' && parsedCourses.length > 0 && (
          <>
            <span className="text-xs text-muted-foreground">
              {t(`Đã đọc ${parsedCourses.length} khóa học sẵn sàng nhập.`, `Parsed ${parsedCourses.length} courses ready to import.`)}
            </span>
            <Button size="sm" disabled={action.busy} onClick={handleImportCourses}>
              {t(`Nhập ${parsedCourses.length} khóa học`, `Import ${parsedCourses.length} Courses`)}
            </Button>
          </>
        )}

        {mode === 'content' && totalContentRows > 0 && (
          <>
            <span className="text-xs text-muted-foreground">
              {t(
                `Đã đọc: ${parsedLessons.length} bài học · ${parsedQuizzes.length} câu hỏi · ${parsedEssays.length} tự luận`,
                `Parsed: ${parsedLessons.length} lessons · ${parsedQuizzes.length} quiz · ${parsedEssays.length} essays`,
              )}
            </span>
            <Button size="sm" disabled={action.busy || !selectedCourse} onClick={handleImportContent}>
              {t(`Nhập ${totalContentRows} mục vào khóa học`, `Import ${totalContentRows} Items`)}
            </Button>
          </>
        )}
      </div>
    </Panel>
  )
}
