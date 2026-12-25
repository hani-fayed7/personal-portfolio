import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { ProfileLinks } from "@/components/site/ProfileLinks";
import { getSite } from "@/content/public";
import { sendContactMessage } from "./actions";
import { PageWipe } from "@/components/site/PageWipe";

export const metadata: Metadata = {
  title: "Contact",
  description: "Send Hani Fayed a message about QA work, or email info@hanifayed.me.",
};

export default async function ContactPage() {
  const site = await getSite();
  const email = site?.email ?? "info@hanifayed.me";
  return (
    <PageWipe>
      <div className="mx-auto grid w-full max-w-6xl gap-14 px-5 py-16 md:grid-cols-12 md:px-10 md:py-24">
        <div className="md:col-span-5">
          <h1 className="text-5xl font-bold tracking-tight md:text-7xl">Contact</h1>
          <p className="mt-6 text-xl text-ink-2">Send me a message here, or email me directly.</p>
          <ProfileLinks
            email={email}
            linkedinUrl={site?.linkedinUrl ?? "https://www.linkedin.com/in/hani-fayed/"}
            githubUrl={site?.githubUrl ?? "https://github.com/hani-fayed7"}
            className="mt-8 space-y-1 text-lg"
          />
        </div>
        <div className="relative md:col-span-6 md:col-start-7">
          <ContactForm action={sendContactMessage} email={email} />
        </div>
      </div>
    </PageWipe>
  );
}
