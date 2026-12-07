import { useCallback, useState } from 'react'
import { useAppSelector } from '@/app/hooks'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { DataTable, ErrorBox, Field, Loading, StateBadge, SuccessBox, TextInput, fmtDate, useAction } from '@/components/common/Kit'
import { useAsyncLoad } from '@/hooks/useAsyncLoad'
import { useLang } from '@/i18n/LanguageContext'
import { brewforgeApi } from '@/services/brewforgeApi'

export function WorkshopsPage() {
  const { t } = useLang()
  const role = useAppSelector((s) => s.auth.user?.role)

  const listLoader = useCallback(() => brewforgeApi.workshops.list(), [])
  const workshops = useAsyncLoad<any[]>(listLoader, [])
  const coursesLoader = useCallback(
    async () => (role === 'TRAINEE' ? [] : await brewforgeApi.workshops.courses()),
    [role],
  )
  const courses = useAsyncLoad<any[]>(coursesLoader, [])
  const action = useAction()

  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [reqForm, setReqForm] = useState({
    name: '',
    skill: '',
    durationMinutes: '60',
    passCriteria: 'Pass all critical bar technique checks',
    criticalSkills: 'Temperature control, Extraction ratio',
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Lịch Workshop Thực Hành Quầy Bar', 'Barista Practical Workshops')}
        description={t(
          'Quản lý yêu cầu workshop theo khóa SOP, lịch tổ chức tại chi nhánh, phân công giảng viên và xác nhận thực hành.',
          'Manage SOP workshop requirements, branch scheduling, trainer assignment, and practical attendance.',
        )}
      />

      <ErrorBox error={workshops.error ?? action.error} />
      <SuccessBox message={action.message} />

      {role === 'TRAINER' && (
        <Panel title={t('Khai báo yêu cầu Workshop cho khóa học nháp', 'Add Workshop Requirement to Draft Course')}>
          <div className="grid gap-3 md:grid-cols-3">
            <Field label={t('ID Khóa học (PRODUCT · DRAFT)', 'Course ID (PRODUCT · DRAFT)')}>
              <TextInput value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} placeholder="e.g. 12" />
            </Field>
            <Field label={t('Tên Workshop', 'Workshop Name')}>
              <TextInput value={reqForm.name} onChange={(e) => setReqForm({ ...reqForm, name: e.target.value })} placeholder="Espresso & Milk Microfoam Lab" />
            </Field>
            <Field label={t('Thời lượng (phút)', 'Duration (min)')}>
              <TextInput type="number" value={reqForm.durationMinutes} onChange={(e) => setReqForm({ ...reqForm, durationMinutes: e.target.value })} />
            </Field>
            <Field label={t('Kỹ năng mục tiêu', 'Target Skill')}>
              <TextInput value={reqForm.skill} onChange={(e) => setReqForm({ ...reqForm, skill: e.target.value })} placeholder="Dial-in & Steaming" />
            </Field>
            <Field label={t('Kỹ năng trọng yếu (cách nhau dấu phẩy)', 'Critical Skills (comma-separated)')} className="md:col-span-2">
              <TextInput value={reqForm.criticalSkills} onChange={(e) => setReqForm({ ...reqForm, criticalSkills: e.target.value })} />
            </Field>
          </div>
          <Button
            size="sm"
            className="mt-3"
            disabled={action.busy || !selectedCourseId || !reqForm.name.trim() || !reqForm.skill.trim()}
            onClick={() =>
              void action.run(
                () =>
                  brewforgeApi.workshops.addRequirement(Number(selectedCourseId), {
                    name: reqForm.name,
                    skill: reqForm.skill,
                    durationMinutes: Number(reqForm.durationMinutes),
                    passCriteria: reqForm.passCriteria,
                    criticalSkills: reqForm.criticalSkills.split(',').map((s) => s.trim()).filter(Boolean),
                  }),
                t('Đã thêm yêu cầu Workshop.', 'Workshop requirement added.'),
                () => { courses.reload(); workshops.reload() },
              )
            }
          >
            {t('Thêm yêu cầu Workshop', 'Add Requirement')}
          </Button>
        </Panel>
      )}

      {role !== 'TRAINEE' && courses.data.length > 0 && (
        <Panel title={t(`Khóa học có yêu cầu Workshop (${courses.data.length})`, `Courses with Workshop Requirements (${courses.data.length})`)}>
          <DataTable
            rows={courses.data}
            rowKey={(c: any) => c.courseId}
            columns={[
              { header: 'ID', cell: (c: any) => `#${c.courseId}` },
              { header: t('Khóa học', 'Course'), cell: (c: any) => c.title },
              { header: t('Trạng thái', 'State'), cell: (c: any) => <StateBadge value={c.state} /> },
            ]}
          />
        </Panel>
      )}

      <Panel title={t(`Danh sách buổi Workshop (${workshops.data.length})`, `Scheduled Workshop Sessions (${workshops.data.length})`)}>
        <Loading show={workshops.loading} />
        <DataTable
          rows={workshops.data}
          rowKey={(w: any) => w.session.id}
          empty={t('Chưa có buổi workshop nào được lập lịch.', 'No workshop sessions scheduled yet.')}
          columns={[
            { header: 'ID', cell: (w: any) => `#${w.session.id}` },
            { header: t('Workshop', 'Workshop'), cell: (w: any) => w.requirement?.name ?? '—' },
            { header: t('Chi nhánh', 'Branch'), cell: (w: any) => w.branchName },
            { header: t('Giảng viên', 'Trainer'), cell: (w: any) => w.trainerName ?? '—' },
            { header: t('Thời gian', 'Schedule'), cell: (w: any) => (w.session.startsAt ? fmtDate(w.session.startsAt) : t('Chưa ấn định', 'Unscheduled')) },
            { header: t('Trạng thái', 'State'), cell: (w: any) => <StateBadge value={w.session.state} /> },
            { header: t('Học viên', 'Participants'), cell: (w: any) => w.participants?.length ?? 0 },
            ...(role === 'TRAINER'
              ? [
                  {
                    header: t('Phản hồi', 'Reply'),
                    cell: (w: any) =>
                      w.session.state === 'PENDING_TRAINER' ? (
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            disabled={action.busy}
                            onClick={() =>
                              void action.run(
                                () => brewforgeApi.workshops.reply(w.session.id, { accept: true, reason: 'Confirmed by trainer' }),
                                t('Đã nhận lịch Workshop.', 'Workshop accepted.'),
                                () => workshops.reload(),
                              )
                            }
                          >
                            {t('Nhận lịch', 'Accept')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={action.busy}
                            onClick={() =>
                              void action.run(
                                () => brewforgeApi.workshops.reply(w.session.id, { accept: false, reason: 'Schedule conflict' }),
                                t('Đã từ chối lịch Workshop.', 'Workshop declined.'),
                                () => workshops.reload(),
                              )
                            }
                          >
                            {t('Từ chối', 'Decline')}
                          </Button>
                        </div>
                      ) : (
                        '—'
                      ),
                  },
                ]
              : []),
          ]}
        />
      </Panel>
    </div>
  )
}
