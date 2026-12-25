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
      <div className="site-page site-contact">
        <div>
          <h1>Contact</h1>
          <p className="site-lead">Send me a message here, or email me directly.</p>
          <ProfileLinks
            email={email}
            linkedinUrl={site?.linkedinUrl ?? "https://www.linkedin.com/in/hani-fayed/"}
            githubUrl={site?.githubUrl ?? "https://github.com/hani-fayed7"}
            className="mt-6 space-y-1"
          />
        </div>
        <div className="relative">
          <ContactForm action={sendContactMessage} email={email} />
        </div>
      </div>
    </PageWipe>
  );
}
