"use client";

import * as React from "react";
import { cn } from "cn";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";

/** Two or three ways to see the same thing. The chosen one looks pressed. */
function ToggleGroup({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Root> & { variant?: string; size?: string }) {
  const { variant: _variant, size: _size, ...rest } = props;
  return <ToggleGroupPrimitive.Root data-slot="toggle-group" className={cn("switch", className)} {...(rest as React.ComponentProps<typeof ToggleGroupPrimitive.Root>)} />;
}

function ToggleGroupItem(props: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return <ToggleGroupPrimitive.Item data-slot="toggle-group-item" {...props} />;
}

export { ToggleGroup, ToggleGroupItem };
