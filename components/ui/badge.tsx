import * as React from "react";
import { Slot } from "radix-ui";
import { cn } from "cn";

type Tone = "good" | "warn" | "danger" | "accent";

/** A small label. Colour only repeats what the words already say. */
function Badge({
  className,
  tone,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & { tone?: Tone; variant?: string; asChild?: boolean }) {
  const { variant, ...rest } = props;
  const Part = asChild ? Slot.Root : "span";
  return <Part data-slot="badge" className={cn("tag", variant === "destructive" ? "danger" : tone, className)} {...rest} />;
}

export { Badge };
