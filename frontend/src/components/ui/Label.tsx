import * as React from 'react'
import { twMerge } from 'tailwind-merge'

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(({ className, ...props }, ref) => {
  return (
    <label
      ref={ref}
      className={twMerge('text-sm font-medium text-richblack dark:text-cloud', className)}
      {...props}
    />
  )
})
Label.displayName = 'Label'
