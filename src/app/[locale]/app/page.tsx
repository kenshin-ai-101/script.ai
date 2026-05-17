import { AppEditor } from "@/components/app/AppEditor";
import { isSupabaseConfigured } from "@/lib/env";

export default function AppPage() {
  return <AppEditor authOptional={!isSupabaseConfigured()} />;
}
