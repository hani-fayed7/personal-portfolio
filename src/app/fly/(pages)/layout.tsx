import { Main } from "@/components/site/Main";
import { PageWipe } from "@/components/site/PageWipe";
import { SiteFooter } from "@/components/site/SiteFooter";

/**
 * Every page but the home page, whose last stop already has the footer's links.
 * The wipe here is for coming from the home page; between these pages, where this layout stays,
 * each page has its own.
 */
export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageWipe>
      <Main>{children}</Main>
      <SiteFooter />
    </PageWipe>
  );
}
