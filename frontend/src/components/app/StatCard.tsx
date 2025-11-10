import React from 'react'

type StatCardProps = {
  title: string
  color?:
    | 'yellow'
    | 'pink'
    | 'green'
    | 'blue'
    | 'columbia'
    | 'richblack'
    | 'paleviolet'
    | 'magicmint'
    | 'maxgreenyellow'
    | 'portlandorange'
  children?: React.ReactNode
  action?: React.ReactNode
}

const colorMap: Record<NonNullable<StatCardProps['color']>, string> = {
  // Legacy aliases
  yellow:
    'bg-maxgreenyellow/50 border-maxgreenyellow text-richblack dark:text-cloud',
  pink:
    'bg-paleviolet/40 border-paleviolet text-richblack dark:text-cloud',
  green:
    'bg-magicmint/50 border-magicmint text-richblack dark:text-cloud',
  blue:
    'bg-columbia/60 border-columbia text-richblack dark:text-cloud',
  // New palette
  columbia:
    'bg-columbia/60 border-columbia text-richblack dark:text-cloud',
  richblack:
    'bg-richblack border-richblack text-cloud',
  paleviolet:
    'bg-paleviolet/40 border-paleviolet text-richblack dark:text-cloud',
  magicmint:
    'bg-magicmint/50 border-magicmint text-richblack dark:text-cloud',
  maxgreenyellow:
    'bg-maxgreenyellow/50 border-maxgreenyellow text-richblack dark:text-cloud',
  portlandorange:
    'bg-portlandorange/40 border-portlandorange text-richblack dark:text-cloud',
}

export const StatCard: React.FC<StatCardProps> = ({ title, color = 'blue', children, action }) => {
  return (
    <div
      className={`rounded-xl border p-3 shadow-sm ${colorMap[color]} min-h-[110px] flex flex-col`}
      aria-label={title}
    >
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-xs font-semibold">{title}</h3>
        {action ? <div>{action}</div> : null}
      </div>
      <div className="flex-1 text-xs opacity-90">{children}</div>
    </div>
  )
}