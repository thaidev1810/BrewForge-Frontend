import { useLang } from '@/i18n/LanguageContext'
import { PageTabs, Tab, useActiveTab } from '@/components/common/PageTabs'
import { LessonMediaGallery, LessonMediaManager } from '@/components/common/LessonMedia'
import { CourseExcelImportPanel } from './CourseExcelImportPanel'
import { InlineOrDrawer, CreateDrawer } from '@/components/common/Drawer'
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import {
  DataTable,
  ErrorBox,
  Field,
  Loading,
  Pager,
  Select,
  StateBadge,
  SuccessBox,
  TextArea,
  TextInput,
  Toolbar,
  fmtDate,
  useAction,
} from '@/components/common/Kit'
import { useAsyncLoad } from '@/hooks/useAsyncLoad'
import { LessonReferenceView } from '@/components/common/LessonReferenceView'
import { brewforgeApi } from '@/services/brewforgeApi'
import {
  BUILTIN_ESSAY_PROMPTS,
  TRACK_DEFINITIONS,
  TRACK_LIST,
  classifyCourseTrack,
  deleteCustomEssayPrompt,
  getEssayPromptsForCourse,
  loadCustomEssayPrompts,
  saveCustomEssayPrompt,
  type EssayPromptItem,
  type TrackKey,
} from '@/features/trainee/trainingTracks'
import type {
  CourseDetailDto,
  CourseDto,
  CourseType,
  QuestionBankDto,
  QuestionType,
  QuizOption,
  QuizQuestionDto,
  RecipeDto,
} from '@/types/backend'

const PAGE_SIZE = 20
const COURSE_TYPES: CourseType[] = ['INDUCTION', 'PRODUCT', 'EQUIPMENT', 'RECERTIFICATION']

export function TrainerCoursesPage() {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [state, setState] = useState('')
  const [courseType, setCourseType] = useState('')
  const loader = useCallback(
    () =>
      brewforgeApi.courses.list({
        page,
        size: PAGE_SIZE,
        q: q || undefined,
        state: state || undefined,
        courseType: courseType || undefined,
      }),
    [page, q, state, courseType],
  )
  const courses = useAsyncLoad(loader, { items: [] as CourseDto[], page: 1, size: PAGE_SIZE, total: 0 })

  const recipesLoader = useCallback(async () => (await brewforgeApi.recipes.list({ page: 1, size: 100 })).items, [])
  const recipes = useAsyncLoad<RecipeDto[]>(recipesLoader, [])

  const action = useAction()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<CourseDetailDto | null>(null)

  // New course form
  const [newTitle, setNewTitle] = useState('')
  const [newType, setNewType] = useState<CourseType>('PRODUCT')
  const [newVersionId, setNewVersionId] = useState<string>('')

  // Edit module/lessons/quiz state
  const [activeModuleId, setActiveModuleId] = useState<number | null>(null)
  const [moduleDuration, setModuleDuration] = useState<string>('30')
  const [lessonTitle, setLessonTitle] = useState('')
  const [lessonContent, setLessonContent] = useState('')
  const [lessonMedia, setLessonMedia] = useState('')
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null)

  // Quiz state
  const [quizTitle, setQuizTitle] = useState('')
  const [quizPassScore, setQuizPassScore] = useState('80')
  const [questionText, setQuestionText] = useState('')
  const [optA, setOptA] = useState('')
  const [optB, setOptB] = useState('')
  const [optC, setOptC] = useState('')
  const [optD, setOptD] = useState('')
  const [correctOption, setCorrectOption] = useState('A')

  // Practical checklist
  const [selectedSteps, setSelectedSteps] = useState<number[]>([])

  const loadDetail = useCallback(async (id: number) => {
    const detail = await brewforgeApi.courses.get(id)
    setSelectedDetail(detail)
    setQuizTitle(detail.quiz.title)
    setQuizPassScore(String(detail.quiz.passScore))
    setSelectedSteps(detail.practicalChecklist.map((c) => c.recipeStepId).filter((s): s is number => s !== null))
    if (detail.modules.length > 0) {
      setActiveModuleId(detail.modules[0].id)
      setModuleDuration(String(detail.modules[0].durationMinutes ?? 30))
    }
  }, [])

  const { t } = useLang()
  const [, setTab] = useActiveTab()
  const handleSelect = (course: CourseDto) => {
    setSelectedId(course.id)
    setTab('editor')
    void loadDetail(course.id)
  }

  // /trainer/courses?course=12 opens that course (the media library links here).
  const [searchParams] = useSearchParams()
  const linkedCourse = Number(searchParams.get('course'))
  useEffect(() => {
    if (Number.isInteger(linkedCourse) && linkedCourse > 0) {
      setSelectedId(linkedCourse)
      void loadDetail(linkedCourse)
    }
  }, [linkedCourse, loadDetail])

  const handleCreateCourse = () => {
    void action.run(
      () =>
        brewforgeApi.courses.create({
          title: newTitle,
          courseType: newType,
          recipeVersionId: newType === 'PRODUCT' && newVersionId ? Number(newVersionId) : null,
        }),
      'Course created.',
      (c) => {
        setNewTitle('')
        setNewVersionId('')
        courses.reload()
        handleSelect(c)
      },
    )
  }

  const activeModule = selectedDetail?.modules.find((m) => m.id === activeModuleId)

  return (
    <>
      <PageHeader
        title="Courses & Authoring"
        description="Create courses bound to released recipes, author lessons for technique & exception handling, configure quiz questions and select practical checklist."
      />
      <ErrorBox error={action.error ?? courses.error ?? recipes.error} />
      <SuccessBox message={action.message} />


      <PageTabs actions={<>
      <CreateDrawer label="Create New Course">
        <div className="grid gap-3 md:grid-cols-4">
          <Field label="Title">
            <TextInput value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Espresso Craft & Standards" />
          </Field>
          <Field label="Course Type">
            <Select value={newType} onChange={(e) => setNewType(e.target.value as CourseType)}>
              {COURSE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label={newType === 'PRODUCT' ? 'Released Recipe Version (Required for PRODUCT)' : 'Recipe Version (Optional)'}>
            <Select value={newVersionId} onChange={(e) => setNewVersionId(e.target.value)}>
              <option value="">— select released version —</option>
              {recipes.data
                .filter((r) => r.releasedVersionId)
                .map((r) => (
                  <option key={r.id} value={r.releasedVersionId ?? ''}>
                    {r.recipeCode} · {r.name} (v{r.releasedVersionNo})
                  </option>
                ))}
            </Select>
          </Field>
          <div className="flex items-end">
            <Button size="sm" disabled={action.busy || !newTitle.trim()} onClick={handleCreateCourse}>
              Create Draft Course
            </Button>
          </div>
        </div>
      </CreateDrawer>
      </>}>
      <Tab id="catalog" label="Course Catalog">
      <Panel title="Course Catalog">
        <Toolbar>
          <Field label="Search">
            <TextInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="course title..." />
          </Field>
          <Field label="State">
            <Select value={state} onChange={(e) => { setState(e.target.value); setPage(1) }}>
              <option value="">All</option>
              <option value="DRAFT">DRAFT</option>
              <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="OUT_OF_DATE">OUT_OF_DATE</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </Select>
          </Field>
          <Field label="Type">
            <Select value={courseType} onChange={(e) => { setCourseType(e.target.value); setPage(1) }}>
              <option value="">All</option>
              {COURSE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
        </Toolbar>
        <Loading show={courses.loading} />
        <DataTable
          rows={courses.data.items}
          rowKey={(c) => c.id}
          selectedKey={selectedId}
          onRowClick={handleSelect}
          columns={[
            { header: 'Title', cell: (c) => c.title },
            { header: 'Type', cell: (c) => c.courseType },
            { header: 'Recipe', cell: (c) => (c.recipeCode ? `${c.recipeCode} (v${c.versionNo})` : '—') },
            { header: 'Duration', cell: (c) => (c.totalDurationMin ? `${c.totalDurationMin} min` : '—') },
            { header: 'State', cell: (c) => <StateBadge value={c.state} /> },
            { header: 'Published', cell: (c) => fmtDate(c.publishedAt) },
          ]}
        />
        <Pager page={page} size={PAGE_SIZE} total={courses.data.total} onPage={setPage} />
      </Panel>
      </Tab>

      {selectedDetail && (
      <Tab id="editor" label={`${t('Soạn khóa', 'Course studio')} · ${selectedDetail.title}`}>
        <Panel
          title={`Course Studio: #${selectedDetail.id} · ${selectedDetail.title}`}
          description={`State: ${selectedDetail.state} · Type: ${selectedDetail.courseType} · Recipe: ${selectedDetail.recipeCode ?? 'None'}`}
        >
          <div className="mb-4 flex flex-wrap gap-2 border-b pb-4">
            {selectedDetail.state === 'DRAFT' && (
              <>
                <Button
                  size="sm"
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(
                      () => brewforgeApi.courses.submit(selectedDetail.id),
                      'Course submitted for manager approval.',
                      () => { courses.reload(); void loadDetail(selectedDetail.id) },
                    )
                  }
                >
                  Submit for Approval
                </Button>
                <Button
                  size="sm"
                  variant="accent"
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(
                      () => brewforgeApi.courses.aiPopulate(selectedDetail.id),
                      'Draft modules, practical checklist and quiz generated. Review before submitting.',
                      () => { courses.reload(); void loadDetail(selectedDetail.id) },
                    )
                  }
                >
                  Generate draft content
                </Button>
              </>
            )}
            <Button
              size="sm"
              variant="outline"
              disabled={action.busy}
              onClick={() =>
                void action.run(
                  () => brewforgeApi.courses.rebuild(selectedDetail.id),
                  'Course rebuilt from recipe version.',
                  () => { courses.reload(); void loadDetail(selectedDetail.id) },
                )
              }
            >
              Rebuild Modules
            </Button>
            {selectedDetail.state === 'PUBLISHED' && (
              <Button
                size="sm"
                variant="outline"
                disabled={action.busy}
                onClick={() =>
                  void action.run(
                    () => brewforgeApi.courses.archive(selectedDetail.id),
                    'Course archived.',
                    () => { courses.reload(); void loadDetail(selectedDetail.id) },
                  )
                }
              >
                Archive Course
              </Button>
            )}
          </div>

          <h3 className="mb-2 text-sm font-semibold">7 Modules Breakdown</h3>
          <div className="mb-4 grid gap-2 md:grid-cols-7">
            {selectedDetail.modules.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`rounded border p-2 text-left text-xs transition-colors ${activeModuleId === m.id ? 'border-primary bg-primary/10 font-bold' : 'hover:bg-muted'
                  }`}
                onClick={() => {
                  setActiveModuleId(m.id)
                  setModuleDuration(String(m.durationMinutes ?? 30))
                }}
              >
                <div className="flex items-center justify-between">
                  <span>{m.moduleOrder}. {m.moduleType}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>{m.source}</span>
                  <StateBadge value={m.state} />
                </div>
                <div className="mt-1 text-[10px]">{m.durationMinutes ?? 0}m · {m.lessons.length} lessons</div>
              </button>
            ))}
          </div>

          {activeModule && (
            <div className="rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div>
                  <span className="font-semibold text-sm">
                    Module {activeModule.moduleOrder}: {activeModule.moduleType} ({activeModule.source})
                  </span>
                  <span className="ml-2"><StateBadge value={activeModule.state} /></span>
                </div>
                <div className="flex items-center gap-2">
                  <Field label="Duration (min)">
                    <TextInput
                      type="number"
                      className="w-20"
                      value={moduleDuration}
                      onChange={(e) => setModuleDuration(e.target.value)}
                    />
                  </Field>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.busy || activeModule.source === 'GENERATED'}
                    onClick={() =>
                      void action.run(
                        () => brewforgeApi.courses.updateModule(activeModule.id, Number(moduleDuration)),
                        'Duration updated.',
                        () => void loadDetail(selectedDetail.id),
                      )
                    }
                  >
                    Save Duration
                  </Button>
                  {activeModule.source === 'GENERATED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.busy}
                      onClick={() =>
                        void action.run(
                          () => brewforgeApi.courses.regenerateModule(activeModule.id),
                          'Module regenerated from recipe.',
                          () => void loadDetail(selectedDetail.id),
                        )
                      }
                    >
                      Regenerate
                    </Button>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <h4 className="text-xs font-semibold uppercase text-muted-foreground">Lessons in this Module</h4>
                <div className="mt-2 space-y-2">
                  {activeModule.lessons.map((lesson) => (
                    <div key={lesson.id} className="rounded border bg-card p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          {lesson.lessonOrder}. {lesson.title} {lesson.generated && <span className="text-xs text-muted-foreground">(Generated)</span>}
                        </span>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingLessonId(lesson.id)
                              setLessonTitle(lesson.title)
                              setLessonContent(lesson.content ?? '')
                              setLessonMedia(lesson.mediaUrl ?? '')
                            }}
                          >
                            Edit
                          </Button>
                          {!lesson.generated && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void action.run(
                                  () => brewforgeApi.courses.deleteLesson(lesson.id),
                                  'Lesson deleted.',
                                  () => void loadDetail(selectedDetail.id),
                                )
                              }
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                      {lesson.content ? (
                        <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{lesson.content}</p>
                      ) : (
                        !lesson.reference && <p className="mt-1 text-xs text-muted-foreground">No content</p>
                      )}
                      <LessonReferenceView moduleType={activeModule.moduleType} reference={lesson.reference} />
                      {lesson.mediaUrl && <p className="mt-1 text-xs text-blue-600 underline">{lesson.mediaUrl}</p>}
                      <LessonMediaGallery media={lesson.media} compact />
                      <LessonMediaManager lessonId={lesson.id} media={lesson.media} onChange={() => void loadDetail(selectedDetail.id)} />
                    </div>
                  ))}
                  {activeModule.lessons.length === 0 && (
                    <p className="text-xs text-muted-foreground">No lessons added yet.</p>
                  )}
                </div>

                <InlineOrDrawer drawer={editingLessonId !== null} title="Sửa bài học" onClose={() => { setEditingLessonId(null); setLessonTitle(''); setLessonContent(''); setLessonMedia('') }}>
                <div className="mt-4 rounded border bg-muted/40 p-3">
                  <h5 className="mb-2 text-xs font-semibold">{editingLessonId ? 'Edit Lesson' : 'Add New Lesson to Module'}</h5>
                  <div className="grid gap-2 md:grid-cols-2">
                    <Field label="Title">
                      <TextInput value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} />
                    </Field>
                    <Field label="Media URL (optional)">
                      <TextInput value={lessonMedia} onChange={(e) => setLessonMedia(e.target.value)} />
                    </Field>
                    <Field label="Content" className="md:col-span-2">
                      <TextArea value={lessonContent} onChange={(e) => setLessonContent(e.target.value)} />
                    </Field>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      disabled={action.busy || !lessonTitle.trim()}
                      onClick={() => {
                        const payload = { title: lessonTitle, content: lessonContent, mediaUrl: lessonMedia || null }
                        if (editingLessonId) {
                          void action.run(
                            () => brewforgeApi.courses.updateLesson(editingLessonId, payload),
                            'Lesson updated.',
                            () => {
                              setEditingLessonId(null)
                              setLessonTitle('')
                              setLessonContent('')
                              setLessonMedia('')
                              void loadDetail(selectedDetail.id)
                            },
                          )
                        } else {
                          void action.run(
                            () => brewforgeApi.courses.addLesson(activeModule.id, payload),
                            'Lesson added.',
                            () => {
                              setLessonTitle('')
                              setLessonContent('')
                              setLessonMedia('')
                              void loadDetail(selectedDetail.id)
                            },
                          )
                        }
                      }}
                    >
                      {editingLessonId ? 'Save Lesson' : 'Add Lesson'}
                    </Button>
                    {editingLessonId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingLessonId(null)
                          setLessonTitle('')
                          setLessonContent('')
                          setLessonMedia('')
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
                </InlineOrDrawer>
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border p-4">
              <h3 className="mb-2 text-sm font-semibold">Quiz Settings & Questions</h3>
              <div className="mb-3 flex items-end gap-2">
                <Field label="Quiz Title">
                  <TextInput value={quizTitle} onChange={(e) => setQuizTitle(e.target.value)} />
                </Field>
                <Field label="Pass Score (%)">
                  <TextInput
                    type="number"
                    className="w-20"
                    value={quizPassScore}
                    onChange={(e) => setQuizPassScore(e.target.value)}
                  />
                </Field>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void action.run(
                      () =>
                        brewforgeApi.courses.updateQuiz(selectedDetail.id, {
                          title: quizTitle,
                          passScore: Number(quizPassScore),
                        }),
                      'Quiz settings updated.',
                      () => void loadDetail(selectedDetail.id),
                    )
                  }
                >
                  Save Quiz
                </Button>
              </div>

              <div className="space-y-2">
                <QuizQuestionList
                  courseId={selectedDetail.id}
                  questionCount={selectedDetail.quiz.questionCount}
                  onReload={() => void loadDetail(selectedDetail.id)}
                />
              </div>

              <div className="mt-4 rounded border bg-muted/30 p-3">
                <h5 className="mb-2 text-xs font-semibold">Add Question</h5>
                <Field label="Target Module">
                  <Select
                    value={activeModuleId ?? selectedDetail.modules[0]?.id ?? ''}
                    onChange={(e) => setActiveModuleId(Number(e.target.value))}
                  >
                    {selectedDetail.modules.map((m) => (
                      <option key={m.id} value={m.id}>{m.moduleOrder}. {m.moduleType}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Question Text" className="mt-2">
                  <TextInput value={questionText} onChange={(e) => setQuestionText(e.target.value)} />
                </Field>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Field label="Option A"><TextInput value={optA} onChange={(e) => setOptA(e.target.value)} /></Field>
                  <Field label="Option B"><TextInput value={optB} onChange={(e) => setOptB(e.target.value)} /></Field>
                  <Field label="Option C"><TextInput value={optC} onChange={(e) => setOptC(e.target.value)} /></Field>
                  <Field label="Option D"><TextInput value={optD} onChange={(e) => setOptD(e.target.value)} /></Field>
                </div>
                <Field label="Correct Option" className="mt-2">
                  <Select value={correctOption} onChange={(e) => setCorrectOption(e.target.value)}>
                    <option value="A">Option A</option>
                    <option value="B">Option B</option>
                    <option value="C">Option C</option>
                    <option value="D">Option D</option>
                  </Select>
                </Field>
                <Button
                  size="sm"
                  className="mt-3"
                  disabled={action.busy || !questionText.trim() || !optA.trim() || !optB.trim()}
                  onClick={() =>
                    void action.run(
                      () =>
                        brewforgeApi.courses.addQuestion(selectedDetail.id, {
                          courseModuleId: activeModuleId ?? selectedDetail.modules[0].id,
                          questionText,
                          options: [
                            { key: 'A', text: optA },
                            { key: 'B', text: optB },
                            ...(optC.trim() ? [{ key: 'C', text: optC }] : []),
                            ...(optD.trim() ? [{ key: 'D', text: optD }] : []),
                          ],
                          correctOption,
                        }),
                      'Question added.',
                      () => {
                        setQuestionText('')
                        setOptA('')
                        setOptB('')
                        setOptC('')
                        setOptD('')
                        void loadDetail(selectedDetail.id)
                      },
                    )
                  }
                >
                  Add Question to Course Quiz
                </Button>
              </div>
            </div>

            <div className="rounded-lg border p-4">
              <h3 className="mb-2 text-sm font-semibold">Practical Assessment Checklist</h3>
              <p className="mb-3 text-xs text-muted-foreground">
                Select recipe steps that must be evaluated during practical examination.
              </p>
              <div className="max-h-80 space-y-2 overflow-y-auto rounded border p-2">
                {selectedDetail.practicalChecklist.map((item) => (
                  <label key={item.lessonId} className="flex items-start gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={item.recipeStepId ? selectedSteps.includes(item.recipeStepId) : true}
                      onChange={(e) => {
                        if (!item.recipeStepId) return
                        const stepId = item.recipeStepId
                        setSelectedSteps((prev) =>
                          e.target.checked ? [...prev, stepId] : prev.filter((id) => id !== stepId),
                        )
                      }}
                    />
                    <div>
                      <span className="font-medium">Step {item.stepOrder}: {item.actionText}</span>
                      {item.techniqueGate && (
                        <span className="ml-2 rounded bg-amber-100 px-1 text-[10px] text-amber-800">
                          {item.techniqueGate}
                        </span>
                      )}
                    </div>
                  </label>
                ))}
              </div>
              <Button
                size="sm"
                className="mt-3"
                disabled={action.busy}
                onClick={() =>
                  void action.run(
                    () => brewforgeApi.courses.setPracticalChecklist(selectedDetail.id, selectedSteps),
                    'Checklist saved.',
                    () => void loadDetail(selectedDetail.id),
                  )
                }
              >
                Save Practical Checklist
              </Button>
            </div>
          </div>

          <CourseEssayAuthoringSection
            course={selectedDetail}
            activeModuleId={activeModuleId}
            onLessonCreated={() => void loadDetail(selectedDetail.id)}
          />
        </Panel>
      </Tab>
      )}
      <Tab id="excel-import" label="Import Excel (.xlsx)">
        <CourseExcelImportPanel
          selectedCourse={selectedDetail}
          recipes={recipes.data}
          onImported={() => {
            courses.reload()
            if (selectedDetail) void loadDetail(selectedDetail.id)
          }}
        />
      </Tab>
      </PageTabs>
    </>
  )
}

function CourseEssayAuthoringSection({
  course,
  activeModuleId,
  onLessonCreated,
}: {
  course: CourseDetailDto
  activeModuleId: number | null
  onLessonCreated: () => void
}) {
  const action = useAction()
  const detectedTrack = classifyCourseTrack(course.title, course.recipeCode, course.courseType)
  const trackInfo = TRACK_DEFINITIONS[detectedTrack]
  const [essayPrompts, setEssayPrompts] = useState<EssayPromptItem[]>(() =>
    getEssayPromptsForCourse(course.id, course.title, course.recipeCode, course.courseType),
  )

  const [essayTitle, setEssayTitle] = useState('')
  const [essayModuleType, setEssayModuleType] = useState('TECHNIQUE')
  const [essayPromptText, setEssayPromptText] = useState('')
  const [essayModelAnswer, setEssayModelAnswer] = useState('')
  const [essayKeywordsRaw, setEssayKeywordsRaw] = useState(
    '50-60:Nhiệt độ sục chuẩn 50-60°C\n5-7:Kỹ thuật sục 5-7 vòng\n1.4:Áp suất vòi hơi >= 1.4 bar\ntare:Bấm Tare cân điện tử 0.0g',
  )
  const [alsoSaveAsLesson, setAlsoSaveAsLesson] = useState(true)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  useEffect(() => {
    setEssayPrompts(getEssayPromptsForCourse(course.id, course.title, course.recipeCode, course.courseType))
  }, [course.id, course.title, course.recipeCode, course.courseType])

  const handleLoadTemplate = () => {
    const sample = BUILTIN_ESSAY_PROMPTS.find((p) => p.trackKey === detectedTrack) ?? BUILTIN_ESSAY_PROMPTS[0]
    setEssayTitle(`[Tự luận Thực hành] ${sample.title} (${course.recipeCode ?? course.courseType})`)
    setEssayModuleType(sample.moduleType)
    setEssayPromptText(sample.scenarioPrompt)
    setEssayModelAnswer(sample.modelAnswer)
    setEssayKeywordsRaw(sample.rubricKeywords.map((k) => `${k.keyword}:${k.label}`).join('\n'))
  }

  const handleCreateEssay = () => {
    const parsedRubric = essayKeywordsRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, i) => {
        const idx = line.indexOf(':')
        const kw = idx > 0 ? line.slice(0, idx).trim() : line
        const lbl = idx > 0 ? line.slice(idx + 1).trim() : `Tiêu chí SOP: ${line}`
        return {
          keyword: kw,
          label: lbl,
          weight: 16,
          category: (i % 2 === 0 ? 'KNOWLEDGE' : 'OPTIMIZATION') as 'KNOWLEDGE' | 'OPTIMIZATION',
        }
      })

    const newItem: EssayPromptItem = {
      id: `ESSAY-CUSTOM-${Date.now()}`,
      courseId: course.id,
      trackKey: detectedTrack,
      moduleType: essayModuleType,
      title: essayTitle.trim(),
      scenarioPrompt: essayPromptText.trim(),
      modelAnswer: essayModelAnswer.trim(),
      rubricKeywords:
        parsedRubric.length > 0
          ? parsedRubric
          : [{ keyword: 'sop', label: 'Tuân thủ định lượng & thao tác SOP', weight: 20, category: 'KNOWLEDGE' }],
      authorName: 'Trainer Studio',
      createdAt: new Date().toISOString(),
    }

    saveCustomEssayPrompt(newItem)
    setEssayPrompts(getEssayPromptsForCourse(course.id, course.title, course.recipeCode, course.courseType))

    const targetModule =
      course.modules.find((m) => m.moduleType === essayModuleType) ??
      course.modules.find((m) => m.id === activeModuleId) ??
      course.modules[0]

    if (alsoSaveAsLesson && targetModule) {
      const formattedLessonBody = [
        `[BÀI TẬP TỰ LUẬN & XỬ LÝ TÌNH HUỐNG QUẦY BAR]`,
        `Chuyên đề: ${trackInfo.shortLabel}`,
        ``,
        `1. CÂU HỎI TÌNH HUỐNG (SCENARIO PROMPT):`,
        newItem.scenarioPrompt,
        ``,
        `2. TIÊU CHÍ CHẤM ĐIỂM TỐI ƯU & HIỂU BIẾT (RUBRIC):`,
        ...newItem.rubricKeywords.map((r, idx) => `  • Tiêu chí ${idx + 1}: ${r.label} (Từ khóa: "${r.keyword}")`),
        ``,
        `3. ĐÁP ÁN MẪU CHUẨN SOP (MODEL ANSWER):`,
        newItem.modelAnswer,
      ].join('\n')

      void action.run(
        () =>
          brewforgeApi.courses.addLesson(targetModule.id, {
            title: `[Tự luận & Tình huống] ${newItem.title}`,
            content: formattedLessonBody,
            mediaUrl: null,
          }),
        'Đã lưu đề bài tự luận & đồng bộ vào bài học của học viên!',
        () => {
          setEssayTitle('')
          setEssayPromptText('')
          setEssayModelAnswer('')
          onLessonCreated()
        },
      )
    } else {
      setSavedNotice('Đã lưu đề bài tự luận vào kho luyện tập của học viên!')
      setEssayTitle('')
      setEssayPromptText('')
      setEssayModelAnswer('')
    }
  }

  return (
    <div className="mt-6 rounded-xl border border-brand/30 bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <span className="inline-block rounded-full bg-brand/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-brand">
            CHUYÊN ĐỀ: {trackInfo.shortLabel} ({trackInfo.code})
          </span>
          <h3 className="mt-1.5 text-base font-bold">
            Soạn Bài Tập Tự Luận &amp; Tình Huống Thực Hành (Essay &amp; Barista Scenario Studio)
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Thiết kế đề bài tự luận, câu hỏi xử lý tình huống quầy bar, đáp án mẫu SOP và bộ từ khóa chấm điểm tự động (Rubric) để học viên luyện tập.
          </p>
        </div>
        <Button size="sm" variant="outline" type="button" onClick={handleLoadTemplate}>
          Nạp mẫu Tự luận chuẩn theo Khóa ({trackInfo.code})
        </Button>
      </div>

      <ErrorBox error={action.error} />
      <SuccessBox message={action.message ?? savedNotice} />

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-brand">
            1. Soạn Đề Tự Luận / Tình Huống Mới
          </h4>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Tiêu đề bài tự luận" className="sm:col-span-2">
              <TextInput
                value={essayTitle}
                onChange={(e) => setEssayTitle(e.target.value)}
                placeholder="VD: Xử lý lỗi tách lớp & quy tắc 0% đường Ô Long Sữa..."
              />
            </Field>
            <Field label="Gắn vào Học phần (Module)">
              <Select value={essayModuleType} onChange={(e) => setEssayModuleType(e.target.value)}>
                <option value="TECHNIQUE">5. TECHNIQUE (Kỹ thuật)</option>
                <option value="SOP">4. SOP (Quy trình chuẩn)</option>
                <option value="COMMON_MISTAKES">6. COMMON_MISTAKES (Lỗi thường gặp)</option>
                <option value="EXCEPTION_HANDLING">7. EXCEPTION_HANDLING (Xử lý sự cố)</option>
                <option value="INGREDIENTS">2. INGREDIENTS (Nguyên liệu & HSD)</option>
                <option value="EQUIPMENT">3. EQUIPMENT (Vận hành thiết bị)</option>
              </Select>
            </Field>
          </div>

          <Field label="Đề bài tình huống thực tế (Scenario Prompt cho học viên phân tích)">
            <TextArea
              rows={3}
              value={essayPromptText}
              onChange={(e) => setEssayPromptText(e.target.value)}
              placeholder="Mô tả tình huống khách order tại quầy, sự cố thiết bị hoặc lỗi cảm quan để học viên trình bày quy trình xử lý..."
            />
          </Field>

          <Field label="Đáp án mẫu chuẩn SOP (Model Answer)">
            <TextArea
              rows={4}
              value={essayModelAnswer}
              onChange={(e) => setEssayModelAnswer(e.target.value)}
              placeholder="Trình bày đầy đủ các bước định lượng (gram/ml), nhiệt độ (°C), thời gian (giây) và cách xử lý tối ưu..."
            />
          </Field>

          <Field label="Tiêu chí & Từ khóa chấm điểm Rubric (Mỗi dòng: từ_khóa:Mô tả tiêu chí đạt)">
            <TextArea
              rows={4}
              value={essayKeywordsRaw}
              onChange={(e) => setEssayKeywordsRaw(e.target.value)}
              placeholder="50-60:Nhiệt độ sục chuẩn 50-60°C&#10;25g:Giữ nguyên 25g sữa đặc cho mức 0% đường"
            />
          </Field>

          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={alsoSaveAsLesson}
              onChange={(e) => setAlsoSaveAsLesson(e.target.checked)}
            />
            Đồng thời xuất bản thành Bài học Tình huống (Lesson) trong Học phần để lưu vĩnh viễn trên Server
          </label>

          <Button
            size="sm"
            disabled={action.busy || !essayTitle.trim() || !essayPromptText.trim() || !essayModelAnswer.trim()}
            onClick={handleCreateEssay}
          >
            Lưu Đề Tự Luận &amp; Phát Hành Cho Học Viên
          </Button>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            2. Danh sách Bài tập Tự luận đang áp dụng cho khóa này ({essayPrompts.length} đề)
          </h4>
          <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
            {essayPrompts.map((ep) => {
              const isCustom = ep.id.startsWith('ESSAY-CUSTOM-')
              return (
                <div key={ep.id} className="rounded-lg border bg-background/60 p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-brand/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand">
                        {ep.moduleType} · {TRACK_DEFINITIONS[ep.trackKey].code}
                      </span>
                      <h5 className="mt-1 font-bold text-sm text-foreground">{ep.title}</h5>
                    </div>
                    {isCustom && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          deleteCustomEssayPrompt(ep.id)
                          setEssayPrompts(
                            getEssayPromptsForCourse(course.id, course.title, course.recipeCode, course.courseType),
                          )
                        }}
                      >
                        Xóa
                      </Button>
                    )}
                  </div>
                  <p className="mt-2 text-muted-foreground leading-relaxed">
                    <strong className="text-foreground">Đề bài:</strong> {ep.scenarioPrompt}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ep.rubricKeywords.map((rk, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-0.5 text-[11px] font-medium"
                      >
                        <CheckCircle2 className="size-3 shrink-0 text-[var(--mint)]" />
                        <span>{rk.label}</span>
                      </span>
                    ))}
                  </div>
                  <details className="mt-2.5 rounded border border-dashed border-border p-2">
                    <summary className="cursor-pointer font-semibold text-brand">
                      Xem đáp án mẫu chuẩn SOP
                    </summary>
                    <p className="mt-1.5 whitespace-pre-wrap text-muted-foreground leading-relaxed">
                      {ep.modelAnswer}
                    </p>
                  </details>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function QuizQuestionList({
  courseId,
  questionCount,
  onReload,
}: {
  courseId: number
  questionCount: number
  onReload: () => void
}) {
  const loader = useCallback(() => brewforgeApi.courses.listQuestions(courseId), [courseId])
  const questions = useAsyncLoad(loader, [] as QuizQuestionDto[])
  const reload = questions.reload
  const action = useAction()

  useEffect(() => {
    reload()
  }, [questionCount, reload])

  return (
    <div className="space-y-2">
      <Loading show={questions.loading} />
      {questions.data.map((q) => (
        <div key={q.id} className="rounded border bg-card p-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold">{q.questionText}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void action.run(
                  () => brewforgeApi.courses.deleteQuestion(q.id),
                  'Question removed.',
                  () => { questions.reload(); onReload() },
                )
              }
            >
              Delete
            </Button>
          </div>
          <div className="mt-1 flex flex-wrap gap-2 text-muted-foreground">
            {q.options.map((opt) => (
              <span key={opt.key} className={opt.key === q.correctOption ? 'font-bold text-green-700 mr-2' : 'mr-2'}>
                [{opt.key}] {opt.text}
              </span>
            ))}
          </div>
        </div>
      ))}
      {questions.data.length === 0 && !questions.loading && (
        <p className="text-xs text-muted-foreground">No questions in quiz yet.</p>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ Question Bank

const QUESTION_TYPES: QuestionType[] = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE']

export function QuestionBankPage() {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [qType, setQType] = useState('')
  const loader = useCallback(
    () => brewforgeApi.questionBank.list({ page, size: PAGE_SIZE, q: q || undefined, questionType: qType || undefined }),
    [page, q, qType],
  )
  const questions = useAsyncLoad(loader, { items: [] as QuestionBankDto[], page: 1, size: PAGE_SIZE, total: 0 })
  const action = useAction()

  const [formText, setFormText] = useState('')
  const [formType, setFormType] = useState<QuestionType>('SINGLE_CHOICE')
  const [optA, setOptA] = useState('')
  const [optB, setOptB] = useState('')
  const [optC, setOptC] = useState('')
  const [optD, setOptD] = useState('')
  const [correct, setCorrect] = useState('A')

  // Copy to course modal/input
  const [targetCourseId, setTargetCourseId] = useState('')

  const handleCreate = () => {
    let opts: QuizOption[] = []
    let correctOpts: string[] = []

    if (formType === 'TRUE_FALSE') {
      opts = [{ key: 'TRUE', text: 'True' }, { key: 'FALSE', text: 'False' }]
      correctOpts = [correct === 'FALSE' ? 'FALSE' : 'TRUE']
    } else {
      opts = [
        { key: 'A', text: optA },
        { key: 'B', text: optB },
        ...(optC ? [{ key: 'C', text: optC }] : []),
        ...(optD ? [{ key: 'D', text: optD }] : []),
      ]
      correctOpts = [correct]
    }

    void action.run(
      () =>
        brewforgeApi.questionBank.create({
          questionText: formText,
          questionType: formType,
          options: opts,
          correctOptions: correctOpts,
        }),
      'Question added to Question Bank.',
      () => {
        setFormText('')
        setOptA('')
        setOptB('')
        setOptC('')
        setOptD('')
        questions.reload()
      },
    )
  }

  return (
    <>
      <PageHeader title="Question Bank" description="Central repository of quiz questions across recipes and topics." />
      <ErrorBox error={action.error ?? questions.error} />
      <SuccessBox message={action.message} />


      <PageTabs actions={<>
      <CreateDrawer label="Create Bank Question">
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Question Type">
            <Select value={formType} onChange={(e) => setFormType(e.target.value as QuestionType)}>
              {QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Question Text" className="md:col-span-2">
            <TextInput value={formText} onChange={(e) => setFormText(e.target.value)} />
          </Field>
        </div>

        {formType !== 'TRUE_FALSE' ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Field label="Option A"><TextInput value={optA} onChange={(e) => setOptA(e.target.value)} /></Field>
            <Field label="Option B"><TextInput value={optB} onChange={(e) => setOptB(e.target.value)} /></Field>
            <Field label="Option C"><TextInput value={optC} onChange={(e) => setOptC(e.target.value)} /></Field>
            <Field label="Option D"><TextInput value={optD} onChange={(e) => setOptD(e.target.value)} /></Field>
            <Field label="Correct Option" className="col-span-2">
              <Select value={correct} onChange={(e) => setCorrect(e.target.value)}>
                <option value="A">Option A</option>
                <option value="B">Option B</option>
                <option value="C">Option C</option>
                <option value="D">Option D</option>
              </Select>
            </Field>
          </div>
        ) : (
          <Field label="Correct Answer" className="mt-3">
            <Select value={correct} onChange={(e) => setCorrect(e.target.value)}>
              <option value="TRUE">True</option>
              <option value="FALSE">False</option>
            </Select>
          </Field>
        )}

        <Button size="sm" className="mt-3" disabled={action.busy || !formText.trim()} onClick={handleCreate}>
          Save to Question Bank
        </Button>
      </CreateDrawer>
      </>}>
      <Tab id="questions" label="Repository Questions">
      <Panel title="Repository Questions">
        <Toolbar>
          <Field label="Search">
            <TextInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          </Field>
          <Field label="Type">
            <Select value={qType} onChange={(e) => { setQType(e.target.value); setPage(1) }}>
              <option value="">All</option>
              {QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Add to Course ID">
            <TextInput className="w-24" value={targetCourseId} onChange={(e) => setTargetCourseId(e.target.value)} placeholder="e.g. 1" />
          </Field>
        </Toolbar>
        <Loading show={questions.loading} />
        <DataTable
          rows={questions.data.items}
          rowKey={(q) => q.id}
          columns={[
            { header: 'ID', cell: (q) => q.id },
            { header: 'Type', cell: (q) => q.questionType },
            { header: 'Question', cell: (q) => q.questionText },
            {
              header: 'Options',
              cell: (q) => (
                <div className="text-xs">
                  {q.options.map((o) => (
                    <span key={o.key} className={q.correctOptions.includes(o.key) ? 'font-bold text-green-700 mr-2' : 'mr-2'}>
                      [{o.key}] {o.text}
                    </span>
                  ))}
                </div>
              ),
            },
            {
              header: 'Actions',
              cell: (q) => (
                <div className="flex gap-1">
                  {targetCourseId && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void action.run(
                          () => brewforgeApi.questionBank.addToCourse(q.id, Number(targetCourseId)),
                          `Added to course #${targetCourseId}.`,
                        )
                      }
                    >
                      + Course
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void action.run(
                        () => brewforgeApi.questionBank.remove(q.id),
                        'Question deleted.',
                        questions.reload,
                      )
                    }
                  >
                    Delete
                  </Button>
                </div>
              ),
            },
          ]}
        />
        <Pager page={page} size={PAGE_SIZE} total={questions.data.total} onPage={setPage} />
      </Panel>
      </Tab>
      </PageTabs>

      <QuestionBankEssaySection />
    </>
  )
}

function QuestionBankEssaySection() {
  const [prompts, setPrompts] = useState<EssayPromptItem[]>(() => [
    ...loadCustomEssayPrompts(),
    ...BUILTIN_ESSAY_PROMPTS,
  ])
  const [trackKey, setTrackKey] = useState<TrackKey>('TEA_MASTERY')
  const [moduleType, setModuleType] = useState('TECHNIQUE')
  const [title, setTitle] = useState('')
  const [scenarioPrompt, setScenarioPrompt] = useState('')
  const [modelAnswer, setModelAnswer] = useState('')
  const [keywordsRaw, setKeywordsRaw] = useState(
    '50-60:Nhiệt độ sục chuẩn 50-60°C\n5-7:Kỹ thuật sục 5-7 vòng\n25g:Giữ nguyên 25g sữa đặc cho mức 0% đường',
  )
  const [msg, setMsg] = useState<string | null>(null)

  const refresh = () => {
    setPrompts([...loadCustomEssayPrompts(), ...BUILTIN_ESSAY_PROMPTS])
  }

  const handleSave = () => {
    const rubricKeywords = keywordsRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, i) => {
        const idx = line.indexOf(':')
        const kw = idx > 0 ? line.slice(0, idx).trim() : line
        const lbl = idx > 0 ? line.slice(idx + 1).trim() : `Tiêu chí: ${line}`
        return {
          keyword: kw,
          label: lbl,
          weight: 18,
          category: (i % 2 === 0 ? 'KNOWLEDGE' : 'OPTIMIZATION') as 'KNOWLEDGE' | 'OPTIMIZATION',
        }
      })

    saveCustomEssayPrompt({
      id: `ESSAY-CUSTOM-${Date.now()}`,
      trackKey,
      moduleType,
      title: title.trim(),
      scenarioPrompt: scenarioPrompt.trim(),
      modelAnswer: modelAnswer.trim(),
      rubricKeywords,
      authorName: 'Question Bank Author',
      createdAt: new Date().toISOString(),
    })
    setTitle('')
    setScenarioPrompt('')
    setModelAnswer('')
    setMsg('Đã thêm câu hỏi Tự luận & Rubric vào Ngân hàng Đề!')
    refresh()
  }

  return (
    <Panel
      title="Ngân Hàng Đề Tự Luận & Tình Huống Thực Hành (Essay & Case-Study Bank)"
      description="Kho câu hỏi tự luận mở kèm đáp án mẫu và tiêu chí chấm điểm tự động theo từng Khóa chuyên đề (Khóa Trà, Khóa Coffee, Khóa Matcha/Đá xay, Kỹ năng Thiết bị & Sơ chế)."
    >
      <SuccessBox message={msg} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-brand">
            Soạn Câu Hỏi Tự Luận Mới Vào Ngân Hàng Đề
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Khóa Chuyên Đề (Certification Track)">
              <Select value={trackKey} onChange={(e) => setTrackKey(e.target.value as TrackKey)}>
                {TRACK_LIST.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.shortLabel} ({t.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Học phần (Module)">
              <Select value={moduleType} onChange={(e) => setModuleType(e.target.value)}>
                <option value="TECHNIQUE">TECHNIQUE (Kỹ thuật)</option>
                <option value="SOP">SOP (Quy trình chuẩn)</option>
                <option value="COMMON_MISTAKES">COMMON_MISTAKES (Lỗi thường gặp)</option>
                <option value="EXCEPTION_HANDLING">EXCEPTION_HANDLING (Xử lý sự cố)</option>
              </Select>
            </Field>
          </div>
          <Field label="Tiêu đề câu hỏi tự luận">
            <TextInput
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Phân tích lỗi chiết xuất Espresso chảy nhanh & hiệu chỉnh cỡ xay..."
            />
          </Field>
          <Field label="Nội dung đề bài / Tình huống thực tế">
            <TextArea
              rows={3}
              value={scenarioPrompt}
              onChange={(e) => setScenarioPrompt(e.target.value)}
              placeholder="Nhập tình huống thực tế yêu cầu học viên giải thích thông số và cách xử lý..."
            />
          </Field>
          <Field label="Đáp án mẫu chuẩn SOP">
            <TextArea
              rows={3}
              value={modelAnswer}
              onChange={(e) => setModelAnswer(e.target.value)}
              placeholder="Nhập đáp án chuẩn..."
            />
          </Field>
          <Field label="Bộ từ khóa chấm điểm Rubric (từ_khóa:Mô tả tiêu chí)">
            <TextArea
              rows={3}
              value={keywordsRaw}
              onChange={(e) => setKeywordsRaw(e.target.value)}
            />
          </Field>
          <Button
            size="sm"
            disabled={!title.trim() || !scenarioPrompt.trim() || !modelAnswer.trim()}
            onClick={handleSave}
          >
            Lưu Câu Hỏi Tự Luận Vào Ngân Hàng Đề
          </Button>
        </div>

        <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
          {prompts.map((p) => {
            const tr = TRACK_DEFINITIONS[p.trackKey]
            const isCustom = p.id.startsWith('ESSAY-CUSTOM-')
            return (
              <div key={p.id} className="rounded-lg border bg-card p-3.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-brand/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand">
                      {tr.shortLabel} · {p.moduleType}
                    </span>
                    <h5 className="mt-1 text-sm font-bold">{p.title}</h5>
                  </div>
                  {isCustom && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        deleteCustomEssayPrompt(p.id)
                        refresh()
                      }}
                    >
                      Xóa
                    </Button>
                  )}
                </div>
                <p className="mt-1.5 text-muted-foreground">{p.scenarioPrompt}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.rubricKeywords.map((k, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px]">
                      <CheckCircle2 className="size-3 shrink-0 text-[var(--mint)]" />
                      <span>{k.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Panel>
  )
}

