"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { button } from "@/components/ui/styles";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className={button.secondary}
      onClick={async () => {
        await authClient.signOut();
        router.replace("/admin/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
