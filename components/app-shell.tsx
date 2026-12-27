import { AppNav } from "@/components/app-nav";
import { WorkspaceSearch } from "@/components/workspace-search";

type AppShellProps = {
  children: React.ReactNode;
  organizationId: string;
  organizations: { id: string; name: string; role: string }[];
  user: { name: string; email: string };
  canAdmin: boolean;
};

export function AppShell({ children, organizationId, organizations, user, canAdmin }: AppShellProps) {
  return (
    <div className="desk">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <AppNav user={user} organizationId={organizationId} organizations={organizations} canAdmin={canAdmin} />
      <main id="main-content">{children}</main>
      <WorkspaceSearch key={organizationId} canAdmin={canAdmin} />
    </div>
  );
}
