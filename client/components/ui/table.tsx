"use client"

import * as React from "react"
import { ArrowRight } from "lucide-react"
import { cn } from "cn"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const [showScrollHint, setShowScrollHint] = React.useState(false)

  React.useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    const measure = () => {
      setShowScrollHint(container.scrollWidth - container.clientWidth > 2)
    }

    measure()
    container.addEventListener("scroll", measure, { passive: true })

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null
    observer?.observe(container)
    const table = container.querySelector("table")
    if (table) observer?.observe(table)

    return () => {
      container.removeEventListener("scroll", measure)
      observer?.disconnect()
    }
  }, [])

  return (
    <div className="w-full">
      <div
        ref={scrollRef}
        data-slot="table-container"
        tabIndex={showScrollHint ? 0 : undefined}
        role={showScrollHint ? "region" : undefined}
        aria-label={showScrollHint ? "Scrollable table" : undefined}
        className="relative w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--cpc-gold)]"
      >
        <table
          data-slot="table"
          className={cn("w-full caption-bottom text-sm", className)}
          {...props}
        />
      </div>
      {showScrollHint && (
        <p className="flex items-center justify-center gap-1.5 border-t border-[var(--border)] bg-[var(--cpc-parchment)] px-3 py-2 text-xs font-medium text-[var(--cpc-slate)]">
          Scroll for more columns
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--cpc-crimson)]" aria-hidden="true" />
        </p>
      )}
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
