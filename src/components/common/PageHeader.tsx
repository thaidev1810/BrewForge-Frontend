import type { ReactNode } from 'react'
export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-6">
      <div className="min-w-0 max-w-3xl">
        <h1 className="display-serif text-[clamp(26px,2.7vw,34px)] font-semibold leading-[1.15] text-foreground text-balance">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-muted-foreground text-pretty">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}
