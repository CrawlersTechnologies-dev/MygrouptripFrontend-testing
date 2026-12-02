"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { LoaderCircle } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "mgt-button inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border font-primary text-sm font-semibold leading-5 transition-colors motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "mgt-button-primary",
        primary: "mgt-button-primary",
        destructive: "mgt-button-destructive",
        outline: "mgt-button-outline",
        secondary: "mgt-button-secondary",
        soft: "mgt-button-soft",
        ghost: "mgt-button-ghost rounded-[10px]",
        link: "mgt-button-link rounded-lg",
      },
      size: {
        default: "h-[46px] px-5 py-3",
        md: "h-[46px] px-5 py-3",
        sm: "h-[38px] px-4 py-[9px] text-xs leading-4",
        lg: "h-12 px-[26px] py-3 text-base leading-6",
        icon: "h-12 w-12 shrink-0 p-0",
        "icon-sm": "h-[38px] w-[38px] shrink-0 p-0 [@media(pointer:coarse)]:w-11",
      },
    },
    compoundVariants: [
      { variant: "link", size: "default", className: "h-[38px] px-1 py-[9px]" },
      { variant: "ghost", size: "default", className: "h-11 px-3 py-3" },
      { variant: "outline", size: "default", className: "h-11 px-[17px] py-[11px]" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
  loadingText?: string
  fullWidth?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, loadingText,
    fullWidth = false, disabled, children, onClick, onKeyDown, tabIndex,
    "aria-disabled": ariaDisabled, "aria-busy": ariaBusy, ...props }, ref) => {
    const unavailable = !!disabled || loading || ariaDisabled === true || ariaDisabled === "true"
    const Comp = asChild ? Slot : "button"
    // Radix runs child handlers first; remove them and navigation while unavailable.
    const content = asChild && unavailable && React.isValidElement(children)
      ? React.cloneElement(children as React.ReactElement<React.HTMLProps<HTMLElement>>, {
          href: undefined, onClick: undefined, onKeyDown: undefined, tabIndex: -1,
        })
      : children
    return (
      <Comp
        {...props}
        ref={ref}
        data-mgt-button=""
        data-loading={loading || undefined}
        className={cn(buttonVariants({ variant, size }), fullWidth && "w-full", className)}
        disabled={asChild ? undefined : unavailable}
        aria-disabled={unavailable || undefined}
        aria-busy={loading || ariaBusy || undefined}
        tabIndex={asChild && unavailable ? -1 : tabIndex}
        onClick={event => {
          if (unavailable) { event.preventDefault(); event.stopPropagation(); return }
          onClick?.(event)
        }}
        onKeyDown={event => {
          if (unavailable && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault(); event.stopPropagation(); return
          }
          onKeyDown?.(event)
        }}
      >
        {asChild ? content : <>
          {loading && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
          {loading && loadingText ? loadingText : children}
        </>}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
