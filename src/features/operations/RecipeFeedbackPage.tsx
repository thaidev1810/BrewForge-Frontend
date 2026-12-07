import { useCallback, useState } from 'react'
import { useAppSelector } from '@/app/hooks'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { DataTable, ErrorBox, Field, Loading, Select, StateBadge, SuccessBox, TextArea, TextInput, fmtDate, useAction } from '@/components/common/Kit'
import { useAsyncLoad } from '@/hooks/useAsyncLoad'
import { useLang } from '@/i18n/LanguageContext'
import { brewforgeApi } from '@/services/brewforgeApi'

export function RecipeFeedbackPage() {
  const { t } = useLang()
  const role = useAppSelector((s) => s.auth.user?.role)
  const canSubmit = role === 'TRAINEE' || role === 'TRAINER' || role === 'BRANCH_MANAGER'
  const canReview = role === 'RD_SPECIALIST' || role === 'RD_MANAGER'

  const [stateFilter, setStateFilter] = useState('')
  const listLoader = useCallback(
    () => brewforgeApi.feedback.list({ page: 1, size: 50, state: stateFilter || undefined }),
    [stateFilter],
  )
  const feedback = useAsyncLoad(listLoader, { items: [] as any[], page: 1, size: 50, total: 0 })

  const choicesLoader = useCallback(
    async () => (canSubmit ? await brewforgeApi.feedback.choices() : []),
    [canSubmit],
  )
  const choices = useAsyncLoad<any[]>(choicesLoader, [])
  const action = useAction()

  const [form, setForm] = useState({
    recipeId: '',
    source: 'STAFF' as 'STAFF' | 'CUSTOMER',
    category: 'TASTE',
    rating: '5',
    content: '',
  })
  const [reviewNote, setReviewNote] = useState('')

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Phản hồi công thức từ quầy bar & khách hàng', 'Recipe Feedback (Counter & Customer)')}
        description={t(
          'Thu thập góp ý trực tiếp từ Barista đã có chứng chỉ và phản hồi khách hàng tại chi nhánh để R&D cải tiến phiên bản SOP.',
          'Collect operational remarks from certified staff and customer ratings at branches so R&D can refine SOP versions.',
        )}
      />

      <ErrorBox error={feedback.error ?? choices.error ?? action.error} />
      <SuccessBox message={action.message} />

      {canSubmit && (
        <Panel title={t('Gửi phản hồi công thức mới', 'Submit Recipe Feedback')}>
          <div className="grid gap-3 md:grid-cols-4">
            <Field label={t('Món đồ uống', 'Drink')}>
              <Select value={form.recipeId} onChange={(e) => setForm({ ...form, recipeId: e.target.value })}>
                <option value="">—</option>
                {choices.data.map((c: any) => (
                  <option key={c.recipeId} value={c.recipeId}>
                    {c.recipeCode} · {c.recipeName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('Nguồn phản hồi', 'Source')}>
              <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as 'STAFF' | 'CUSTOMER' })}>
                <option value="STAFF">STAFF ({t('Nhân viên quầy', 'Barista / Staff')})</option>
                <option value="CUSTOMER">CUSTOMER ({t('Khách hàng', 'Customer')})</option>
              </Select>
            </Field>
            <Field label={t('Phân loại', 'Category')}>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="TASTE">TASTE</option>
                <option value="EXECUTION">EXECUTION</option>
                <option value="EQUIPMENT">EQUIPMENT</option>
                <option value="INGREDIENT">INGREDIENT</option>
                <option value="OTHER">OTHER</option>
              </Select>
            </Field>
            {form.source === 'CUSTOMER' && (
              <Field label={t('Đánh giá (1-5 sao)', 'Rating (1-5)')}>
                <Select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
                  <option value="5">5 ★</option>
                  <option value="4">4 ★</option>
                  <option value="3">3 ★</option>
                  <option value="2">2 ★</option>
                  <option value="1">1 ★</option>
                </Select>
              </Field>
            )}
          </div>
          <Field label={t('Nội dung góp ý', 'Feedback Content')} className="mt-3">
            <TextArea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder={t('Ví dụ: Lượng đường ở mức 70% hơi ngọt khi pha đá xay…', 'e.g. Sweetness at 70% tastes slightly strong when blended…')}
            />
          </Field>
          <Button
            size="sm"
            className="mt-3"
            disabled={action.busy || !form.recipeId || !form.content.trim()}
            onClick={() =>
              void action.run(
                () =>
                  brewforgeApi.feedback.submit(Number(form.recipeId), {
                    source: form.source,
                    category: form.category,
                    content: form.content.trim(),
                    rating: form.source === 'CUSTOMER' ? Number(form.rating) : null,
                  }),
                t('Đã gửi phản hồi công thức cho bộ phận R&D.', 'Recipe feedback submitted to R&D.'),
                () => { setForm({ ...form, content: '' }); feedback.reload() },
              )
            }
          >
            {t('Gửi phản hồi', 'Submit Feedback')}
          </Button>
        </Panel>
      )}

      <Panel
        title={t(`Danh sách phản hồi (${feedback.data.total})`, `Feedback Queue (${feedback.data.total})`)}
        action={
          <Select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
            <option value="">{t('Tất cả trạng thái', 'All states')}</option>
            <option value="OPEN">OPEN</option>
            <option value="ACCEPTED">ACCEPTED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="ADDRESSED">ADDRESSED</option>
          </Select>
        }
      >
        {canReview && (
          <div className="mb-3 max-w-md">
            <Field label={t('Ghi chú phản hồi R&D (dùng khi Accept / Reject)', 'R&D Review Note (used on Accept / Reject)')}>
              <TextInput value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} placeholder={t('Ghi nhận để cập nhật phiên bản v2…', 'Noted for next SOP revision…')} />
            </Field>
          </div>
        )}
        <Loading show={feedback.loading} />
        <DataTable
          rows={feedback.data.items}
          rowKey={(f: any) => f.id}
          empty={t('Chưa có phản hồi nào.', 'No feedback records yet.')}
          columns={[
            { header: t('Món', 'Drink'), cell: (f: any) => `${f.recipeCode ?? ''} ${f.recipeName ?? `#${f.recipeId}`}` },
            { header: t('Nguồn', 'Source'), cell: (f: any) => `${f.source}${f.rating ? ` (${f.rating}★)` : ''}` },
            { header: t('Loại', 'Category'), cell: (f: any) => f.category },
            { header: t('Nội dung', 'Content'), cell: (f: any) => <span className="text-xs">{f.content}</span> },
            { header: t('Trạng thái', 'State'), cell: (f: any) => <StateBadge value={f.state} /> },
            { header: t('Ngày gửi', 'Submitted'), cell: (f: any) => fmtDate(f.submittedAt) },
            ...(canReview
              ? [
                  {
                    header: t('Duyệt R&D', 'R&D Action'),
                    cell: (f: any) =>
                      f.state === 'OPEN' ? (
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            disabled={action.busy}
                            onClick={() =>
                              void action.run(
                                () => brewforgeApi.feedback.accept(f.id, reviewNote || 'Accepted by R&D'),
                                t('Đã tiếp nhận phản hồi.', 'Feedback accepted.'),
                                () => feedback.reload(),
                              )
                            }
                          >
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={action.busy}
                            onClick={() =>
                              void action.run(
                                () => brewforgeApi.feedback.reject(f.id, reviewNote || 'Not applicable to current SOP'),
                                t('Đã từ chối phản hồi.', 'Feedback rejected.'),
                                () => feedback.reload(),
                              )
                            }
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">{f.reviewNote ?? '—'}</span>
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
