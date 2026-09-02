import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"
import type React from "react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:border-[var(--focus-ring)] focus-visible:ring-3 focus-visible:ring-[var(--focus-ring)]/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-[var(--olho-clay-600)] aria-invalid:ring-3 aria-invalid:ring-[var(--olho-clay-600)]/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-[var(--olho-pine-700)] text-white shadow-[0_4px_10px_rgb(31_107_73_/_18%)] hover:bg-[var(--olho-pine-600)]",
        primary: "bg-[var(--olho-pine-700)] text-white shadow-[0_4px_10px_rgb(31_107_73_/_18%)] hover:bg-[var(--olho-pine-600)]",
        outline:
          "border-[var(--olho-line)] bg-[var(--surface-card)] hover:bg-[var(--olho-mist)] hover:text-[var(--olho-ink-900)] aria-expanded:bg-[var(--olho-mist)] aria-expanded:text-[var(--olho-ink-900)]",
        secondary:
          "bg-[var(--olho-sage-200)] text-[var(--olho-pine-900)] hover:bg-[color-mix(in_srgb,var(--olho-sage-200),var(--olho-pine-900)_5%)] aria-expanded:bg-[var(--olho-sage-200)] aria-expanded:text-[var(--olho-pine-900)]",
        ghost:
          "hover:bg-[var(--olho-mist)] hover:text-[var(--olho-ink-900)] aria-expanded:bg-[var(--olho-mist)] aria-expanded:text-[var(--olho-ink-900)]",
        destructive: "bg-[var(--olho-clay-600)] text-white hover:bg-[color-mix(in_srgb,var(--olho-clay-600)_88%,black)] focus-visible:border-[var(--olho-clay-600)]/40 focus-visible:ring-[var(--olho-clay-600)]/20",
        link: "text-[var(--olho-pine-700)] underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        md: "h-9 gap-1.5 px-3 text-sm",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  isLoading = false,
  children,
  disabled,
  leftIcon,
  rightIcon,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants> & { isLoading?: boolean; leftIcon?: React.ReactNode; rightIcon?: React.ReactNode }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      aria-busy={isLoading || undefined}
      disabled={disabled || isLoading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {isLoading ? <Loader2 className="animate-spin" aria-hidden="true" /> : leftIcon}
      {children}
      {!isLoading && rightIcon}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
