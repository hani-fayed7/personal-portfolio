import { BrandIcon, MailIcon } from "@/components/icons/Icons";

type Props = { email: string; linkedinUrl: string; githubUrl: string; className?: string; linkClassName?: string };

/** Email, LinkedIn and GitHub, each with its icon and its name as visible text. */
export function ProfileLinks({ email, linkedinUrl, githubUrl, className, linkClassName = "" }: Props) {
  const link = `inline-flex min-h-11 items-center gap-2.5 underline-offset-4 hover:text-accent hover:underline ${linkClassName}`;
  return (
    <ul className={className}>
      <li>
        <a href={`mailto:${email}`} className={link}>
          <MailIcon />
          {email}
        </a>
      </li>
      <li>
        <a href={linkedinUrl} className={link}>
          <BrandIcon name="LinkedIn" />
          LinkedIn
        </a>
      </li>
      <li>
        <a href={githubUrl} className={link}>
          <BrandIcon name="GitHub" />
          GitHub
        </a>
      </li>
    </ul>
  );
}
