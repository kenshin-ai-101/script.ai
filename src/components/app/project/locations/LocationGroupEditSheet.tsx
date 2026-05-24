"use client";

import { useMemo, useState } from "react";

import { HoneycombColorPicker } from "@/components/app/project/characters/HoneycombColorPicker";
import { ProjectEntityModal } from "@/components/app/project/forms/ProjectEntityModal";
import {
  ProjectTextArea,
  ProjectTextField,
} from "@/components/app/project/forms/project-form-fields";
import type { LoroLocationGroup } from "@/lib/laper-loro";

export type LocationGroupFormValues = {
  name: string;
  description: string;
  color: string;
};

type LocationGroupEditLabels = {
  title: string;
  description: string;
  close: string;
  save: string;
  create: string;
  delete: string;
  name: string;
  namePlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  color: string;
  nameRequired: string;
};

type LocationGroupEditSheetProps = {
  mode: "create" | "edit";
  group?: LoroLocationGroup;
  labels: LocationGroupEditLabels;
  onClose: () => void;
  onSave: (values: LocationGroupFormValues) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
};

const DEFAULT_GROUP_COLOR = "#7E1E3C";

function toFormValues(group?: LoroLocationGroup): LocationGroupFormValues {
  return {
    name: group?.name ?? "",
    description: group?.description ?? "",
    color: group?.color?.trim() || DEFAULT_GROUP_COLOR,
  };
}

export function LocationGroupEditSheet({
  mode,
  group,
  labels,
  onClose,
  onSave,
  onDelete,
}: LocationGroupEditSheetProps) {
  const [values, setValues] = useState(() => toFormValues(group));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = useMemo(() => values.name.trim().length > 0, [values.name]);

  const handleSave = async () => {
    if (!canSave) {
      setError(labels.nameRequired);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: values.name.trim(),
        description: values.description.trim(),
        color: values.color,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProjectEntityModal
      title={labels.title}
      description={labels.description}
      closeLabel={labels.close}
      onClose={onClose}
      footer={
        <GroupFooter
          mode={mode}
          canSave={canSave}
          saving={saving}
          labels={labels}
          onDelete={mode === "edit" ? onDelete : undefined}
          onSave={() => void handleSave()}
        />
      }
    >
      <div className="flex flex-col gap-6">
        <ProjectTextField
          label={labels.name}
          value={values.name}
          placeholder={labels.namePlaceholder}
          error={error}
          onChange={(event) =>
            setValues((current) => ({ ...current, name: event.target.value }))
          }
        />

        <div>
          <span className="mb-2 block text-sm font-medium text-muted-foreground">
            {labels.color}
          </span>
          <HoneycombColorPicker
            value={values.color}
            onChange={(color) =>
              setValues((current) => ({ ...current, color }))
            }
          />
        </div>

        <ProjectTextArea
          label={labels.descriptionLabel}
          value={values.description}
          placeholder={labels.descriptionPlaceholder}
          rows={8}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
        />
      </div>
    </ProjectEntityModal>
  );
}

function GroupFooter({
  mode,
  canSave,
  saving,
  labels,
  onDelete,
  onSave,
}: {
  mode: "create" | "edit";
  canSave: boolean;
  saving: boolean;
  labels: LocationGroupEditLabels;
  onDelete?: () => void | Promise<void>;
  onSave: () => void;
}) {
  return (
    <div className="flex w-full items-center gap-3">
      {mode === "edit" && onDelete ? (
        <button
          type="button"
          onClick={() => void onDelete()}
          className="text-sm font-medium text-destructive hover:underline"
        >
          {labels.delete}
        </button>
      ) : null}
      <button
        type="button"
        disabled={!canSave || saving}
        onClick={onSave}
        className="ml-auto inline-flex h-9 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {mode === "create" ? labels.create : labels.save}
      </button>
    </div>
  );
}