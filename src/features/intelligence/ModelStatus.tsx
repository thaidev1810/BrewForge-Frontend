import { Panel } from '@/components/common/Panel'
import { StatusBadge } from '@/components/common/StatusBadge'
import type { ForecastSourceDto, ModelServerMetricDto, ModelServerStatusDto } from '@/types/backend'

const numberVi = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })

const sourceBadge = {
  CONNECTED: { variant: 'success', label: 'Model đang chạy' },
  NO_ANSWER: { variant: 'warning', label: 'Model không phản hồi' },
  NOT_CONFIGURED: { variant: 'neutral', label: 'Chưa nối model' },
  NOT_ASKED: { variant: 'neutral', label: 'Chưa có gì để dự báo' },
} as const

const metricLabel: Record<ModelServerMetricDto['name'], string> = {
  demand: 'Model nhu cầu (số ly mỗi ngày)',
  spoilage: 'Model hao hụt (% giá vốn nguyên liệu)',
}

function Warning({ children }: { children: string }) {
  return (
    <p className="rounded-xl border border-[var(--butter)]/30 bg-[var(--butter)]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#f4e3b5]">
      {children}
    </p>
  )
}

function spoilageSource({ spoilagePairsPredicted: predicted, spoilagePairsAsked: asked }: ForecastSourceDto): string {
  if (predicted === 0) return 'Công thức dự phòng trong backend.'
  const share = `Model hao hụt dự báo ${numberVi.format(predicted)}/${numberVi.format(asked)} cặp món và chi nhánh.`
  return predicted < asked ? `${share} Phần còn lại dùng công thức dự phòng.` : share
}

function demandSource({ demandForecastFromModel, weekendDemandLiftPct }: ForecastSourceDto): string {
  if (!demandForecastFromModel || weekendDemandLiftPct == null) {
    return 'Quy tắc cố định (cuối tuần cao hơn ngày thường khoảng 23%, tăng nhẹ theo ngày) trên mức trung bình lịch sử.'
  }
  const lift = `${weekendDemandLiftPct >= 0 ? '+' : ''}${numberVi.format(weekendDemandLiftPct)}%`
  return `Model nhu cầu: cuối tuần ${lift} so với ngày thường. Mức nền là trung bình số ly trong lịch sử.`
}

/** Says which figures on the page the models produced, and which they did not. */
export function ForecastSourcePanel({ sources }: { sources: ForecastSourceDto }) {
  const badge = sourceBadge[sources.status]
  const rows = [
    { label: 'Tỷ lệ hao hụt', text: spoilageSource(sources) },
    { label: 'Sản lượng 30 ngày tới', text: demandSource(sources) },
    { label: 'Dòng tiền ròng', text: 'Phép tính: doanh thu trừ giá vốn, hao hụt, nhân công và chi phí cố định. Không dùng model.' },
    { label: 'Giá bán và giá vốn', text: 'Định mức công thức và bảng giá trong backend. Không dùng model.' },
  ]

  return (
    <Panel
      title="Nguồn số liệu"
      description={sources.modelVersion ? `Phiên bản model ${sources.modelVersion}` : undefined}
      action={<StatusBadge variant={badge.variant}>{badge.label}</StatusBadge>}
    >
      <div className="space-y-3">
        {sources.historyEstimated && (
          <Warning>
            Chưa có dữ liệu bán hàng trong khoảng này, nên sản lượng và doanh thu phần lịch sử là số ước tính, không phải số thật.
          </Warning>
        )}
        {sources.status === 'NO_ANSWER' && (
          <Warning>
            Máy chủ model chưa trả lời. Trang đang dùng ước tính dự phòng; bấm Làm mới dữ liệu sau khoảng 30 giây.
          </Warning>
        )}
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label}>
              <dt className="font-semibold">{row.label}</dt>
              <dd className="mt-0.5 leading-relaxed text-muted-foreground">{row.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  )
}

/** What the model server is running, as it reports it. */
export function ModelServerPanel({
  status,
  loading,
  error,
}: {
  status: ModelServerStatusDto | null
  loading: boolean
  error: string | null
}) {
  return (
    <Panel title="Model dự báo" description="Thông tin đọc trực tiếp từ máy chủ model.">
      {loading && <p role="status" className="text-sm text-muted-foreground">Đang hỏi máy chủ model…</p>}
      {!loading && error && <p role="alert" className="note note-error">{error}</p>}
      {!loading && !error && status && status.status !== 'CONNECTED' && (
        <Warning>
          {status.status === 'NOT_CONFIGURED'
            ? 'Backend chưa được cấu hình địa chỉ máy chủ model, nên mọi số dự báo là ước tính dự phòng.'
            : 'Máy chủ model chưa trả lời. Thử lại sau khoảng 30 giây.'}
        </Warning>
      )}
      {!loading && !error && status?.status === 'CONNECTED' && (
        <div className="space-y-3 text-xs">
          <p>
            <strong>Phiên bản:</strong> {status.modelVersion}
            {status.trainedAt && ` · huấn luyện ngày ${new Date(status.trainedAt).toLocaleDateString('vi-VN')}`}
          </p>
          {status.metrics.map((metric) => (
            <div key={metric.name} className="rounded-lg border p-3">
              <p className="font-semibold">{metricLabel[metric.name]}</p>
              <p className="mt-1 text-muted-foreground">
                R² kiểm tra {numberVi.format(metric.testR2)} (mức tối đa đạt được {numberVi.format(metric.ceilingR2)}) · sai số
                phần trăm trung bình {numberVi.format(metric.testMapePct)}%
              </p>
            </div>
          ))}
          {status.simulatedTrainingData && (
            <Warning>
              Model được huấn luyện và đo trên dữ liệu bán hàng mô phỏng. Các con số trên chưa cho biết độ chính xác ngoài thực tế.
            </Warning>
          )}
        </div>
      )}
    </Panel>
  )
}
