"use client";

import { Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { useConfirm } from "@/components/ui-providers";
import { useKeptForm } from "@/components/use-kept-form";
import { addMember, inviteMember, removeMember, transferOwnership, updateOrganization } from "@/lib/actions/organization";

type Member = { id: string; name: string; email: string };

function Problem({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <Alert variant="destructive">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );
}

export function OrganizationNameForm({ name }: { name: string }) {
  const { state, pending, form } = useKeptForm(updateOrganization, { onSuccess: toast });
  return (
    <form {...form} className="settings-line">
      <Label className="field">
        <span>Workspace name</span>
        <Input name="name" defaultValue={name} required minLength={2} maxLength={100} />
      </Label>
      <Button variant="outline" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
      <Problem error={state.error} />
    </form>
  );
}

function InviteMemberForm({ onDone }: { onDone: () => void }) {
  const { state, pending, form } = useKeptForm(inviteMember, {
    onSuccess: message => { toast(message); onDone(); },
  });
  return (
    <form {...form} className="form">
      <h3>Send an invitation</h3>
      <Label className="field">
        <span>Invite by email</span>
        <Input name="email" type="email" required maxLength={254} />
      </Label>
      <Label className="field">
        <span>Role</span>
        <NativeSelect aria-label="Role" name="role" defaultValue="MEMBER">
          <NativeSelectOption value="MEMBER">Member</NativeSelectOption>
          <NativeSelectOption value="VIEWER">Viewer</NativeSelectOption>
          <NativeSelectOption value="ADMIN">Admin</NativeSelectOption>
        </NativeSelect>
        <small>Viewers can read and export only.</small>
      </Label>
      <Problem error={state.error} />
      <Button disabled={pending}>{pending ? "Sending…" : "Send invitation"}</Button>
    </form>
  );
}

function AddMemberForm({ onDone }: { onDone: () => void }) {
  const { state, pending, form } = useKeptForm(addMember, {
    onSuccess: message => { toast(message); onDone(); },
  });
  return (
    <form {...form} className="form">
      <h3>Already has a d3CRM account?</h3>
      <p className="note">Add them straight away, without an invitation. Their email must be verified.</p>
      <Label className="field">
        <span>Existing user email</span>
        <Input name="email" type="email" placeholder="teammate@company.com" required />
      </Label>
      <Label className="field">
        <span>Role</span>
        <NativeSelect aria-label="Role" name="role" defaultValue="VIEWER">
          <NativeSelectOption value="VIEWER">Viewer</NativeSelectOption>
          <NativeSelectOption value="MEMBER">Member</NativeSelectOption>
          <NativeSelectOption value="ADMIN">Admin</NativeSelectOption>
        </NativeSelect>
      </Label>
      <Problem error={state.error} />
      <Button variant="outline" disabled={pending}>{pending ? "Adding…" : "Add team member"}</Button>
    </form>
  );
}

export function AddPersonSheet() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost">
          <Plus size={15} aria-hidden="true" />
          Add person
        </Button>
      </SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>Add a person</SheetTitle>
        </SheetHeader>
        <div className="sheet-body add-person">
          <InviteMemberForm onDone={() => setOpen(false)} />
          <AddMemberForm onDone={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Adding somebody who is already a member changes their role, so this is the same action. */
function RoleForm({ email, role, onDone }: { email: string; role: string; onDone: () => void }) {
  const { state, pending, form } = useKeptForm(addMember, {
    onSuccess: message => { toast(message); onDone(); },
  });
  return (
    <form {...form} className="form">
      <input type="hidden" name="email" value={email} />
      <Label className="field">
        <span>Role</span>
        <NativeSelect aria-label="Role" name="role" defaultValue={role}>
          <NativeSelectOption value="VIEWER">Viewer</NativeSelectOption>
          <NativeSelectOption value="MEMBER">Member</NativeSelectOption>
          <NativeSelectOption value="ADMIN">Admin</NativeSelectOption>
        </NativeSelect>
        <small>Viewers can read and export only. Enquiries assigned to a new viewer become unassigned.</small>
      </Label>
      <Problem error={state.error} />
      <Button disabled={pending}>{pending ? "Saving…" : "Save role"}</Button>
    </form>
  );
}

export function ChangeRoleSheet({ name, email, role }: { name: string; email: string; role: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" aria-label={`Change role for ${name}`}>Change role</Button>
      </SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>{name}</SheetTitle>
        </SheetHeader>
        <div className="sheet-body">
          <p className="note">{email}</p>
          <RoleForm email={email} role={role} onDone={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** With nobody else in the team there is nothing to show, but a last answer is still announced. */
export function RemoveMemberForm({ members }: { members: Member[] }) {
  const confirm = useConfirm();
  const { state, pending, send, form } = useKeptForm(removeMember, { onSuccess: toast });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const member = members.find(item => item.id === data.get("memberId"));
    const confirmed = await confirm({
      text: `Remove ${member?.name ?? "this member"}? They lose access to this workspace, and enquiries assigned to them become unassigned.`,
      yes: "Remove member",
      danger: true,
    });
    if (confirmed) send(data);
  }

  if (!members.length) return null;
  return (
    <form {...form} onSubmit={submit} className="settings-line access-form">
      <Label className="field">
        <span>Remove access</span>
        {/* The key returns the choice to "Choose a member" when the team changes. */}
        <NativeSelect key={members.map(member => member.id).join()} aria-label="Remove access" name="memberId" required defaultValue="">
          <NativeSelectOption value="" disabled>Choose a member</NativeSelectOption>
          {members.map(member => <NativeSelectOption key={member.id} value={member.id}>{member.name}</NativeSelectOption>)}
        </NativeSelect>
      </Label>
      <Button variant="destructive" disabled={pending}>{pending ? "Removing…" : "Remove member"}</Button>
      <Problem error={state.error} />
    </form>
  );
}

export function TransferOwnershipForm({ members }: { members: Member[] }) {
  const confirm = useConfirm();
  const { state, pending, send, form } = useKeptForm(transferOwnership, { onSuccess: toast });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const member = members.find(item => item.id === data.get("memberId"));
    const confirmed = await confirm({
      text: `Transfer workspace ownership? ${member?.name ?? "The selected member"} becomes owner and you become an admin.`,
      yes: "Transfer ownership",
      danger: true,
    });
    if (confirmed) send(data);
  }

  if (!members.length) return null;
  return (
    <form {...form} onSubmit={submit} className="settings-line access-form">
      <Label className="field">
        <span>Transfer ownership to</span>
        <NativeSelect key={members.map(member => member.id).join()} aria-label="Transfer ownership to" aria-describedby="transfer-help" name="memberId" required defaultValue="">
          <NativeSelectOption value="" disabled>Choose a member</NativeSelectOption>
          {members.map(member => <NativeSelectOption key={member.id} value={member.id}>{member.name} ({member.email})</NativeSelectOption>)}
        </NativeSelect>
      </Label>
      <Button variant="outline" disabled={pending}>{pending ? "Transferring…" : "Transfer ownership"}</Button>
      <small id="transfer-help">The selected member becomes owner. You become an admin.</small>
      <Problem error={state.error} />
    </form>
  );
}
