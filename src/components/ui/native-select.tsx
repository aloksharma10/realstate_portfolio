import * as React from "react"
import { cn } from "cn"
import { ChevronDown } from "lucide-react"

/**
 * A styled native <select>. Used in GET search/filter forms so they work before (and without)
 * JavaScript, and give phones their native picker. The admin forms use it too, for the same reasons.
 */
function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="native-select"
        className={cn(
          "h-11 w-full min-w-0 cursor-pointer appearance-none rounded-lg border border-input bg-background py-2 pr-9 pl-3 text-sm text-foreground transition-[color,box-shadow,border-color] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}

export { NativeSelect }
