import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Award, BookOpenCheck, CheckCircle2, Download, Eye, Gauge, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StateBadge, fmtDate } from '@/components/common/Kit'
import { computeCertificateMastery, type CertificateMasteryMeta } from '@/features/trainee/trainingTracks'
import type { CertificateDto } from '@/types/backend'

interface CertificateBadgeCardProps {
  certificate: CertificateDto
  holderName: string
  holderRole?: string
  customMeta?: CertificateMasteryMeta
}

export async function downloadCertificatePng(
  certificate: CertificateDto,
  holderName: string,
  customMeta?: CertificateMasteryMeta,
) {
  const issuedDateStr = fmtDate(certificate.issuedAt)
  const meta = customMeta ?? computeCertificateMastery(certificate)
  const recipeLabel = certificate.recipeCode
    ? `SOP ${certificate.recipeCode} (v${certificate.versionNo ?? 1}) · ${meta.track.code}`
    : `${meta.track.code} · Core Standard Accreditation`

  const img = new Image()
  img.crossOrigin = 'anonymous'
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('Failed to load certificate template'))
    img.src = '/brewforge-certificate.jpg'
  })

  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth || 764
  canvas.height = img.naturalHeight || 1024
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

  const leftX = Math.round(canvas.width * 0.318)
  const maxTextWidth = Math.round(canvas.width * 0.61)

  // Track Header Badge
  ctx.fillStyle = meta.track.accentColor
  ctx.font = '800 12px "JetBrains Mono", monospace'
  ctx.fillText(
    `[${meta.track.code}] ${meta.track.badgeTitle} · ${meta.masteryTier}`,
    leftX,
    Math.round(canvas.height * 0.458),
    maxTextWidth,
  )

  ctx.fillStyle = '#8b5e3c'
  ctx.font = '600 12px "Be Vietnam Pro", sans-serif'
  ctx.fillText('CHỨNG NHẬN NĂNG LỰC & TAY NGHỀ / AWARDED TO', leftX, Math.round(canvas.height * 0.495))

  ctx.fillStyle = '#2d1a12'
  ctx.font = '800 28px "Be Vietnam Pro", sans-serif'
  ctx.fillText(holderName.toUpperCase(), leftX, Math.round(canvas.height * 0.542), maxTextWidth)

  ctx.fillStyle = '#7a4b2a'
  ctx.font = '600 11.5px "Be Vietnam Pro", sans-serif'
  ctx.fillText(
    `CHUYÊN NGÀNH: ${meta.track.shortLabel.toUpperCase()}`,
    leftX,
    Math.round(canvas.height * 0.592),
    maxTextWidth,
  )

  ctx.fillStyle = '#2d1a12'
  ctx.font = '700 18px "Be Vietnam Pro", sans-serif'
  const words = certificate.courseTitle.split(' ')
  let line = ''
  let y = Math.round(canvas.height * 0.625)
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxTextWidth && line) {
      ctx.fillText(line, leftX, y)
      line = word
      y += 24
    } else {
      line = test
    }
  }
  if (line) {
    ctx.fillText(line, leftX, y)
    y += 26
  }

  ctx.fillStyle = '#b85022'
  ctx.font = '700 12.5px "JetBrains Mono", monospace'
  ctx.fillText(`${recipeLabel} · [${certificate.status}]`, leftX, y + 2, maxTextWidth)

  // Mastery & Optimization Metrics Box
  const boxY = Math.min(y + 16, Math.round(canvas.height * 0.72))
  ctx.fillStyle = 'rgba(200, 75, 49, 0.08)'
  ctx.fillRect(leftX, boxY, maxTextWidth, 58)
  ctx.strokeStyle = 'rgba(139, 94, 60, 0.35)'
  ctx.lineWidth = 1
  ctx.strokeRect(leftX, boxY, maxTextWidth, 58)

  ctx.fillStyle = '#2d1a12'
  ctx.font = '700 12px "Be Vietnam Pro", sans-serif'
  ctx.fillText(
    `• Mức độ hiểu biết (Comprehension): ${meta.knowledgeScorePct}%   |   • Độ tối ưu SOP (Optimization): ${meta.optimizationScorePct}%`,
    leftX + 10,
    boxY + 22,
    maxTextWidth - 20,
  )
  ctx.fillStyle = '#6e472b'
  ctx.font = '600 11px "Be Vietnam Pro", sans-serif'
  ctx.fillText(
    `• Kỹ năng chuẩn: ${meta.verifiedSkills[0] ?? 'Định lượng chuẩn SOP & Kiểm soát HSD BR-11'}`,
    leftX + 10,
    boxY + 43,
    maxTextWidth - 20,
  )

  ctx.fillStyle = '#3b2316'
  ctx.font = 'italic 600 17px Georgia, serif'
  ctx.fillText('BrewForge Training & QA Council', leftX, Math.round(canvas.height * 0.858))

  ctx.fillStyle = '#6e5243'
  ctx.font = '600 11.5px "JetBrains Mono", monospace'
  ctx.fillText(`CERT #${certificate.id} · ISSUED: ${issuedDateStr}`, leftX, Math.round(canvas.height * 0.896))

  const link = document.createElement('a')
  link.download = `BrewForge-Certificate-${meta.track.code}-${certificate.id}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

export function CertificateSurface({
  certificate,
  holderName,
  holderRole,
  customMeta,
  large = false,
  onClick,
}: {
  certificate: CertificateDto
  holderName: string
  holderRole?: string
  customMeta?: CertificateMasteryMeta
  large?: boolean
  onClick?: () => void
}) {
  const issuedDateStr = fmtDate(certificate.issuedAt)
  const meta = customMeta ?? computeCertificateMastery(certificate)
  const recipeLabel = certificate.recipeCode
    ? `SOP ${certificate.recipeCode} · v${certificate.versionNo ?? 1}`
    : 'BrewForge Core Standard'

  return (
    <div
      onClick={onClick}
      className={`relative w-full overflow-hidden rounded-xl border border-[#d9c7b2] bg-[#fbf7f0] shadow-md select-none ${
        large ? 'max-w-[560px]' : 'cursor-pointer transition-transform hover:scale-[1.01]'
      }`}
      style={{ aspectRatio: '764 / 1024' }}
    >
      <img
        src="/brewforge-certificate.jpg"
        alt={`Certificate #${certificate.id} - ${certificate.courseTitle}`}
        className="h-full w-full object-cover"
      />

      <div className="absolute right-[4.5%] top-[3.5%] flex items-center gap-1.5">
        <span
          className="rounded-full px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider text-white shadow-xs"
          style={{ backgroundColor: meta.track.accentColor }}
        >
          {meta.masteryTier}
        </span>
        <StateBadge value={certificate.status} />
      </div>

      {/* Track pill + Recipient */}
      <div
        className="absolute left-[31.5%] right-[6.5%] flex flex-col justify-end"
        style={{ top: '42.5%', height: '13%' }}
      >
        <div className="mb-0.5 flex flex-wrap items-center gap-1">
          <span
            className={`rounded px-1.5 py-0.2 font-mono font-bold uppercase text-white ${
              large ? 'text-[10px]' : 'text-[7.5px]'
            }`}
            style={{ backgroundColor: meta.track.accentColor }}
          >
            {meta.track.shortLabel}
          </span>
          <span className={`font-mono uppercase tracking-wider text-[#8b5e3c] ${large ? 'text-[10px]' : 'text-[7.5px]'}`}>
            · {holderRole ?? 'BARISTA ACCREDITATION'}
          </span>
        </div>
        <p
          className={`truncate font-display font-black uppercase tracking-tight text-[#2d1a12] ${
            large ? 'text-2xl sm:text-[25px]' : 'text-sm sm:text-[15px]'
          }`}
          title={holderName}
        >
          {holderName}
        </p>
      </div>

      {/* Course & Mastery Metrics */}
      <div
        className="absolute left-[31.5%] right-[6.5%] flex flex-col justify-start"
        style={{ top: '57.2%', height: '23.5%' }}
      >
        <p className={`font-semibold uppercase tracking-wide text-[#7a4b2a] ${large ? 'text-[10.5px]' : 'text-[7.5px]'}`}>
          Chứng nhận hoàn thành khóa chuyên đề &amp; sát hạch tay nghề:
        </p>
        <h4
          className={`mt-0.5 line-clamp-2 font-bold leading-snug text-[#2d1a12] ${
            large ? 'text-[15px] sm:text-base' : 'text-[10.5px] sm:text-[11.5px]'
          }`}
          title={certificate.courseTitle}
        >
          {certificate.courseTitle}
        </h4>
        <p
          className={`mt-0.5 font-mono font-semibold text-[#c04d20] ${
            large ? 'text-[11px]' : 'text-[8.5px]'
          }`}
        >
          {recipeLabel} · {meta.track.badgeTitle}
        </p>

        {/* Mastery & Optimization Bars directly on the Certificate */}
        <div
          className={`mt-1.5 rounded-md border border-[#d6bfa7] bg-[#f5ece0]/95 ${
            large ? 'p-2' : 'px-1.5 py-1'
          }`}
        >
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <div className="flex items-center justify-between font-mono font-bold text-[#3b2316]">
                <span className={large ? 'text-[10px]' : 'text-[7.5px]'}>MỨC HIỂU BIẾT</span>
                <span className={`text-[#b84318] ${large ? 'text-[11px]' : 'text-[8px]'}`}>
                  {meta.knowledgeScorePct}%
                </span>
              </div>
              <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#dcc8b2]">
                <div
                  className="h-full rounded-full bg-[#c84b31]"
                  style={{ width: `${meta.knowledgeScorePct}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between font-mono font-bold text-[#3b2316]">
                <span className={large ? 'text-[10px]' : 'text-[7.5px]'}>ĐỘ TỐI ƯU SOP</span>
                <span className={`text-[#1f6e3c] ${large ? 'text-[11px]' : 'text-[8px]'}`}>
                  {meta.optimizationScorePct}%
                </span>
              </div>
              <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#dcc8b2]">
                <div
                  className="h-full rounded-full bg-[#2e6f40]"
                  style={{ width: `${meta.optimizationScorePct}%` }}
                />
              </div>
            </div>
          </div>
          {large && (
            <p className="mt-1 flex items-center gap-1 truncate font-sans text-[10px] font-medium text-[#5c3d28]">
              <CheckCircle2 className="size-3 shrink-0 text-[#2e6f40]" />
              <span className="truncate">Kỹ năng: {meta.verifiedSkills[0]}</span>
            </p>
          )}
        </div>
      </div>

      <div
        className="absolute left-[31.5%] right-[35%] flex flex-col justify-end"
        style={{ top: '79.2%', height: '7.5%' }}
      >
        <p className={`serif-i font-semibold text-[#3b2316] ${large ? 'text-sm sm:text-base' : 'text-[10px]'}`}>
          BrewForge QA &amp; Training Board
        </p>
      </div>
      <div
        className="absolute left-[31.5%] right-[34%]"
        style={{ top: '87.6%' }}
      >
        <p className={`font-mono font-semibold text-[#6e5243] ${large ? 'text-[11px]' : 'text-[8px]'}`}>
          CERT #{certificate.id} · {issuedDateStr}
        </p>
      </div>
    </div>
  )
}

export function CertificatePreviewModal({
  certificate,
  holderName,
  holderRole,
  customMeta,
  onClose,
}: {
  certificate: CertificateDto
  holderName: string
  holderRole?: string
  customMeta?: CertificateMasteryMeta
  onClose: () => void
}) {
  const [downloading, setDownloading] = useState(false)
  const meta = customMeta ?? computeCertificateMastery(certificate)

  const handleDownload = async () => {
    setDownloading(true)
    try {
      await downloadCertificatePng(certificate, holderName, meta)
    } finally {
      setDownloading(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[94vh] w-full max-w-[880px] flex-col overflow-y-auto rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-white"
                style={{ backgroundColor: meta.track.accentColor }}
              >
                {meta.track.shortLabel}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                #{certificate.id} · {meta.masteryTier}
              </span>
            </div>
            <h3 className="mt-1 truncate text-base font-bold">
              {certificate.courseTitle} — {holderName}
            </h3>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button size="sm" type="button" disabled={downloading} onClick={() => void handleDownload()}>
              <Download className="mr-1.5 size-3.5" /> {downloading ? 'Đang tải...' : 'Tải chứng chỉ PNG'}
            </Button>
            <Button size="sm" variant="ghost" type="button" onClick={onClose}>
              <X className="size-4" />
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-[1.15fr_1fr] items-start">
          <div className="flex justify-center">
            <CertificateSurface
              certificate={certificate}
              holderName={holderName}
              holderRole={holderRole}
              customMeta={meta}
              large
            />
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-background/60 p-4 text-xs">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-brand">
                HỒ SƠ NĂNG LỰC &amp; CHỈ SỐ TỐI ƯU HÓA
              </p>
              <h4 className="mt-1 text-sm font-bold text-foreground">{meta.track.title}</h4>
              <p className="mt-1 text-muted-foreground leading-relaxed">{meta.track.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-card p-3">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <BookOpenCheck className="size-3.5 text-brand" />
                  <span className="font-semibold">Mức độ hiểu biết</span>
                </div>
                <p className="mt-1 text-2xl font-black text-foreground tabular-nums">
                  {meta.knowledgeScorePct}%
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Lý thuyết công thức, tỷ lệ đường &amp; tiêu chuẩn cảm quan
                </p>
              </div>

              <div className="rounded-lg border border-border bg-card p-3">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Gauge className="size-3.5 text-[var(--mint)]" />
                  <span className="font-semibold">Độ tối ưu thao tác</span>
                </div>
                <p className="mt-1 text-2xl font-black text-[var(--mint)] tabular-nums">
                  {meta.optimizationScorePct}%
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Chuẩn định lượng cân Tare, tốc độ ra món &amp; chống hao hụt
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <Award className="size-4 text-brand" /> Hạng Chứng Chỉ: {meta.masteryLabelVi}
              </p>
              <p className="mt-2 font-semibold text-muted-foreground">
                Các Kỹ Năng Chuyên Môn Đã Xác Thực (Verified Barista Skills):
              </p>
              <ul className="mt-1.5 space-y-1.5">
                {meta.track.coreSkills.map((sk, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-foreground">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[var(--mint)]" />
                    <span>{sk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-dashed border-border p-2.5 font-mono text-[11px] text-muted-foreground">
              Mã chứng chỉ: CERT #{certificate.id} · Khóa: {meta.track.code} · Ngày cấp: {fmtDate(certificate.issuedAt)}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function CertificateBadgeCard({
  certificate,
  holderName,
  holderRole,
  customMeta,
}: CertificateBadgeCardProps) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const issuedDateStr = fmtDate(certificate.issuedAt)
  const meta = customMeta ?? computeCertificateMastery(certificate)

  const handleDownloadPng = async () => {
    setDownloading(true)
    try {
      await downloadCertificatePng(certificate, holderName, meta)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <div className="flex flex-col rounded-2xl border bg-card p-3.5 shadow-sm transition hover:border-brand/50 hover:shadow-md">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-white"
            style={{ backgroundColor: meta.track.accentColor }}
          >
            {meta.track.shortLabel}
          </span>
          <span className="font-mono text-[11px] font-semibold text-brand">{meta.masteryTier}</span>
        </div>

        <CertificateSurface
          certificate={certificate}
          holderName={holderName}
          holderRole={holderRole}
          customMeta={meta}
          onClick={() => setPreviewOpen(true)}
        />

        {/* Mastery & Optimization Summary Strip */}
        <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-border bg-background/50 p-2.5 text-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">Mức hiểu biết</span>
              <span className="font-mono font-bold text-foreground">{meta.knowledgeScorePct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-brand" style={{ width: `${meta.knowledgeScorePct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">Độ tối ưu SOP</span>
              <span className="font-mono font-bold text-[var(--mint)]">{meta.optimizationScorePct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-[var(--mint)]" style={{ width: `${meta.optimizationScorePct}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-2.5 space-y-1 text-[11.5px] text-muted-foreground">
          {meta.verifiedSkills.slice(0, 2).map((sk, i) => (
            <p key={i} className="flex items-center gap-1.5 truncate text-foreground/90">
              <CheckCircle2 className="size-3.5 shrink-0 text-[var(--mint)]" />
              <span className="truncate">{sk}</span>
            </p>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5 text-xs">
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground" title={certificate.courseTitle}>
              #{certificate.id} · {certificate.courseTitle}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {certificate.recipeCode ? `${certificate.recipeCode} (v${certificate.versionNo})` : meta.track.code} · Cấp {issuedDateStr}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button size="sm" variant="outline" type="button" onClick={() => setPreviewOpen(true)}>
              <Eye className="mr-1 size-3.5" /> Chi tiết
            </Button>
            <Button size="sm" type="button" disabled={downloading} onClick={() => void handleDownloadPng()}>
              <Download className="mr-1 size-3.5" /> {downloading ? '...' : 'Tải PNG'}
            </Button>
          </div>
        </div>
      </div>

      {previewOpen && (
        <CertificatePreviewModal
          certificate={certificate}
          holderName={holderName}
          holderRole={holderRole}
          customMeta={meta}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>
  )
}
