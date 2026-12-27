"use client";

import { useRef } from "react";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { switchOrganization } from "@/lib/actions/organization";

type WorkspaceSwitcherProps = { currentId: string; organizations: { id: string; name: string; role: string }[] };

export function WorkspaceSwitcher({ currentId, organizations }: WorkspaceSwitcherProps) {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form action={switchOrganization} ref={formRef} className="workspace-switcher">
      <NativeSelect key={currentId} aria-label="Current organization" name="organizationId" defaultValue={currentId} onChange={() => formRef.current?.requestSubmit()}>
        {organizations.map(organization => (
          <NativeSelectOption value={organization.id} key={organization.id}>
            {organization.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </form>
  );
}
