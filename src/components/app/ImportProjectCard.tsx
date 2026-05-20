"use client";

import { useDictionary } from "@/i18n/dictionary-context";
import { DashedScriptCard } from "@/components/app/ScriptCardFrame";

type ImportProjectCardProps = {
  onClick: () => void;
};

export function ImportProjectCard({ onClick }: ImportProjectCardProps) {
  const { dict } = useDictionary();

  return (
    <DashedScriptCard onClick={onClick}>
      <div className="relative z-10 space-y-2 text-center">
        <div className="text-2xl font-light text-chart-4">+</div>
        <h3 className="text-sm font-medium text-foreground">
          {dict.app.list.importCardTitle}
        </h3>
        <p className="text-xs text-muted-foreground">
          {dict.app.list.importCardSubtitle}
        </p>
      </div>
    </DashedScriptCard>
  );
}
