import { Main } from "@/components/site/Main";
import { NotFound } from "@/components/site/NotFound";
import { SiteFooter } from "@/components/site/SiteFooter";

export default function SiteNotFound() {
  return (
    <>
      <Main>
        <NotFound />
      </Main>
      <SiteFooter />
    </>
  );
}
