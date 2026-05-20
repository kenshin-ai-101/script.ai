import { Suspense } from "react";
import { ProjectListView } from "@/components/app/ProjectListView";

export default function RecentsPage() {
  return (
    <Suspense fallback={null}>
      <ProjectListView mode="recents" />
    </Suspense>
  );
}
