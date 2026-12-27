"use client";

import * as React from "react";
import { Toggle as TogglePrimitive } from "radix-ui";

function Toggle(props: React.ComponentProps<typeof TogglePrimitive.Root>) {
  return <TogglePrimitive.Root data-slot="toggle" {...props} />;
}

export { Toggle };
