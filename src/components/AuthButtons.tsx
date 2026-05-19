"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

/** Marketing header: production laper.ai/zh always shows 登录 (not 打开应用). */
export function AuthButtons() {
  const { dict, locale } = useDictionary();
  const router = useRouter();

  return (
    <Button
      variant="prismatic"
      size="small"
      onClick={() => router.push(localePath(locale, "login"))}
    >
      {dict.nav.login}
    </Button>
  );
}
