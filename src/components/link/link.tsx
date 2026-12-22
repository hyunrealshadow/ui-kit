import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/*
 * Text that goes somewhere, in the link colour (--link), which is apart from
 * the brand so links stand out in a neutral theme too.
 *   standalone: on its own, as in a table cell, a detail field or a chip. The
 *     colour marks it; the underline waits for hover, as a column of
 *     underlines is noisy.
 *   inline: within a sentence, where colour alone would not set it apart for
 *     everyone: underlined at rest too.
 * Focus lays a tint behind the text rather than a ring, as a link button does.
 */
const linkVariants = cva(
  "rounded-sm text-link outline-hidden focus-visible:bg-secondary",
  {
    variants: {
      variant: {
        standalone:
          "underline-offset-4 hover:underline focus-visible:underline",
        inline: "link-underline focus-visible:decoration-current",
      },
    },
    defaultVariants: {
      variant: "standalone",
    },
  }
)

type LinkProps = useRender.ComponentProps<"a"> &
  VariantProps<typeof linkVariants>

/** `render` takes a router's link: `<Link render={<RouterLink to="/" />}>`. */
function Link({
  className,
  variant = "standalone",
  render,
  ...props
}: LinkProps) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      { className: cn(linkVariants({ variant }), className) },
      props
    ),
    render,
    state: {
      slot: "link",
      variant,
    },
  })
}

export { Link, linkVariants }
export type { LinkProps }
