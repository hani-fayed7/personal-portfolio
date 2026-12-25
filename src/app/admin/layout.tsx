import { MagnifierLoader } from "@/components/site/MagnifierLoader";

// The dashboard and its sign-in pages share the site's magnifier pointer.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <MagnifierLoader />
    </>
  );
}
