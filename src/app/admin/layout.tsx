import { PageBugHuntLoader } from "@/components/site/PageBugHuntLoader";

// The dashboard and its sign-in pages share the site's magnifier cursor, without the bugs.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <PageBugHuntLoader bugs={false} />
    </>
  );
}
