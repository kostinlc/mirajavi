import * as React from 'react'
import { twMerge } from 'tailwind-merge'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={twMerge(
        'flex h-10 w-full rounded-md border border-richblack/30 bg-cloud px-3 py-2 text-sm placeholder:text-richblack/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-columbia disabled:cursor-not-allowed disabled:opacity-50 dark:bg-richblack dark:border-columbia/40 dark:text-cloud',
        className
      )}
      {...props}
    />
  )
})
Input.displayName = 'Input'
