"use client";

import { ProjectSegmentedControl } from "@/components/app/project/ProjectSegmentedControl";
import { useDictionary } from "@/i18n/dictionary-context";
import type { ScriptFormat } from "@/lib/project-script-ui";

type ScriptFormatToggleProps = {
  value: ScriptFormat;
  onChange: (value: ScriptFormat) => void;
};

/** Production script format: Hollywood / Asian. */
export function ScriptFormatToggle({
  value,
  onChange,
}: ScriptFormatToggleProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;

  return (
    <ProjectSegmentedControl
      value={value}
      onChange={onChange}
      ariaLabel={p.scriptFormatLabel}
      options={[
        { value: "hollywood", label: p.scriptFormats.hollywood },
        { value: "asian", label: p.scriptFormats.asian },
      ]}
    />
  );
}
