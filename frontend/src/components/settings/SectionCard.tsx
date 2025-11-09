import React from 'react'

type SectionCardProps = {
  title: string
  description?: string
  children: React.ReactNode
  footer?: React.ReactNode
}

export const SectionCard: React.FC<SectionCardProps> = ({ title, description, children, footer }) => {
  return (
    <section className="rounded-lg border border-nordic bg-white dark:bg-gray-900 p-4">
      <div className="mb-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {description ? <p className="text-xs opacity-70 mt-1">{description}</p> : null}
      </div>
      <div className="space-y-3">
        {children}
      </div>
      {footer ? <div className="mt-4 flex items-center justify-end gap-2">{footer}</div> : null}
    </section>
  )
}