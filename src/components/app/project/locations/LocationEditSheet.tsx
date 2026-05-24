"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";

import { ProjectDateField } from "@/components/app/project/forms/ProjectDateField";
import { ProjectEntityModal } from "@/components/app/project/forms/ProjectEntityModal";
import {
  PROJECT_CURRENCY_CODES,
  ProjectFormSectionTitle,
  ProjectTextArea,
  ProjectTextField,
  type ProjectCurrencyCode,
} from "@/components/app/project/forms/project-form-fields";
import { ProjectPopoverSelect } from "@/components/app/project/forms/ProjectPopoverSelect";
import { LocationScoutStatusPicker } from "@/components/app/project/locations/LocationScoutStatusPicker";
import type { LoroLocation, ScoutStatus } from "@/lib/laper-loro";

export type LocationSheetMode = "create" | "edit";

export type LocationFormValues = {
  name: string;
  address: string;
  description: string;
  scoutStatus: ScoutStatus;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  rentalFeePerDay: string;
  deposit: string;
  currency: string;
  availabilityStart: string;
  availabilityEnd: string;
  preferredHours: string;
  notes: string;
};

export type LocationSceneUsage = {
  isUsed: boolean;
  sceneCount: number;
  sceneNames: string[];
};

type LocationEditLabels = {
  title: string;
  description: string;
  close: string;
  save: string;
  create: string;
  delete: string;
  name: string;
  namePlaceholder: string;
  address: string;
  addressPlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  contactName: string;
  contactNamePlaceholder: string;
  contactPhone: string;
  contactPhonePlaceholder: string;
  contactEmail: string;
  rentalFeePerDay: string;
  deposit: string;
  currency: string;
  availabilityStart: string;
  availabilityEnd: string;
  preferredHours: string;
  preferredHoursPlaceholder: string;
  notesPlaceholder: string;
  datePlaceholder: string;
  dateToday: string;
  dateClear: string;
  sections: {
    scouting: string;
    contact: string;
    cost: string;
    availability: string;
    notes: string;
  };
  scoutStatus: Record<ScoutStatus, string>;
  nameRequired: string;
  cannotDelete: string;
  cannotDeleteMessage: string;
  gotIt: string;
  deleteTitle: string;
  deleteMessage: string;
};

type LocationEditSheetProps = {
  mode: LocationSheetMode;
  location?: LoroLocation;
  sceneUsage?: LocationSceneUsage;
  locale?: string;
  labels: LocationEditLabels;
  onClose: () => void;
  onSave: (values: LocationFormValues) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
};

function toFormValues(location?: LoroLocation): LocationFormValues {
  return {
    name: location?.name ?? "",
    address: location?.address ?? "",
    description: location?.description ?? "",
    scoutStatus: location?.scoutStatus ?? "pending",
    contactName: location?.contactName ?? "",
    contactPhone: location?.contactPhone ?? "",
    contactEmail: location?.contactEmail ?? "",
    rentalFeePerDay:
      location?.rentalFeePerDay != null ? String(location.rentalFeePerDay) : "",
    deposit: location?.deposit != null ? String(location.deposit) : "",
    currency: location?.currency ?? "USD",
    availabilityStart: location?.availabilityStart ?? "",
    availabilityEnd: location?.availabilityEnd ?? "",
    preferredHours: location?.preferredHours ?? "",
    notes: location?.notes ?? "",
  };
}

function formatSceneList(names: string[], max = 5) {
  if (names.length <= max) return names.join("、");
  return `${names.slice(0, max).join("、")}...`;
}

export function LocationEditSheet({
  mode,
  location,
  sceneUsage,
  locale = "en",
  labels,
  onClose,
  onSave,
  onDelete,
}: LocationEditSheetProps) {
  const [form, setForm] = useState(() => toFormValues(location));
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canSave = form.name.trim().length > 0;
  const usage = sceneUsage ?? { isUsed: false, sceneCount: 0, sceneNames: [] };

  const currencyValue = useMemo(() => {
    const code = form.currency.trim().toUpperCase();
    return PROJECT_CURRENCY_CODES.includes(code as ProjectCurrencyCode)
      ? (code as ProjectCurrencyCode)
      : "USD";
  }, [form.currency]);

  const patch = <K extends keyof LocationFormValues>(
    key: K,
    value: LocationFormValues[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key === "name" && nameError) setNameError(null);
  };

  const handleSave = async () => {
    if (!canSave) {
      setNameError(labels.nameRequired);
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        address: form.address.trim(),
        description: form.description.trim(),
        contactName: form.contactName.trim(),
        contactPhone: form.contactPhone.trim(),
        contactEmail: form.contactEmail.trim(),
        currency: currencyValue,
        availabilityStart: form.availabilityStart.trim(),
        availabilityEnd: form.availabilityEnd.trim(),
        preferredHours: form.preferredHours.trim(),
        notes: form.notes.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    if (usage.isUsed) {
      window.alert(
        `${labels.cannotDelete}\n\n${labels.cannotDeleteMessage
          .replace("{{count}}", String(usage.sceneCount))
          .replace("{{scenes}}", formatSceneList(usage.sceneNames))}`,
      );
      return;
    }
    const name = location?.name?.trim() || labels.name;
    if (
      !window.confirm(
        labels.deleteMessage.replace("{{name}}", name),
      )
    ) {
      return;
    }
    await onDelete();
    onClose();
  };

  return (
    <ProjectEntityModal
      title={labels.title}
      description={labels.description}
      closeLabel={labels.close}
      onClose={onClose}
      footer={
        <LocationEditFooter
          mode={mode}
          canSave={canSave}
          saving={saving}
          labels={labels}
          onDelete={mode === "edit" && onDelete ? handleDelete : undefined}
          onSave={() => void handleSave()}
        />
      }
    >
      <div className="flex flex-col gap-4">
        <ProjectTextField
          label={labels.name}
          value={form.name}
          placeholder={labels.namePlaceholder}
          error={nameError}
          onChange={(event) => patch("name", event.target.value)}
        />

        <ProjectTextField
          label={labels.address}
          value={form.address}
          placeholder={labels.addressPlaceholder}
          onChange={(event) => patch("address", event.target.value)}
        />

        <ProjectTextArea
          label={labels.descriptionLabel}
          value={form.description}
          placeholder={labels.descriptionPlaceholder}
          rows={4}
          onChange={(event) => patch("description", event.target.value)}
        />

        <ProjectFormSectionTitle>{labels.sections.scouting}</ProjectFormSectionTitle>
        <LocationScoutStatusPicker
          value={form.scoutStatus}
          onChange={(value) => patch("scoutStatus", value)}
          labels={labels.scoutStatus}
        />

        <ProjectFormSectionTitle>{labels.sections.contact}</ProjectFormSectionTitle>
        <ProjectTextField
          label={labels.contactName}
          value={form.contactName}
          placeholder={labels.contactNamePlaceholder}
          onChange={(event) => patch("contactName", event.target.value)}
        />
        <ContactGrid
          phoneLabel={labels.contactPhone}
          phoneValue={form.contactPhone}
          phonePlaceholder={labels.contactPhonePlaceholder}
          emailLabel={labels.contactEmail}
          emailValue={form.contactEmail}
          onPhoneChange={(value) => patch("contactPhone", value)}
          onEmailChange={(value) => patch("contactEmail", value)}
        />

        <ProjectFormSectionTitle>{labels.sections.cost}</ProjectFormSectionTitle>
        <div className="grid grid-cols-[1fr_1fr_100px] gap-3">
          <ProjectTextField
            label={labels.rentalFeePerDay}
            type="number"
            min="0"
            step="any"
            value={form.rentalFeePerDay}
            placeholder="0"
            onChange={(event) => patch("rentalFeePerDay", event.target.value)}
          />
          <ProjectTextField
            label={labels.deposit}
            type="number"
            min="0"
            step="any"
            value={form.deposit}
            placeholder="0"
            onChange={(event) => patch("deposit", event.target.value)}
          />
          <ProjectPopoverSelect
            label={labels.currency}
            value={currencyValue}
            options={PROJECT_CURRENCY_CODES}
            onChange={(value) => patch("currency", value)}
          />
        </div>

        <ProjectFormSectionTitle>{labels.sections.availability}</ProjectFormSectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <ProjectDateField
            label={labels.availabilityStart}
            value={form.availabilityStart}
            placeholder={labels.datePlaceholder}
            todayLabel={labels.dateToday}
            clearLabel={labels.dateClear}
            locale={locale}
            onChange={(value) => patch("availabilityStart", value)}
          />
          <ProjectDateField
            label={labels.availabilityEnd}
            value={form.availabilityEnd}
            placeholder={labels.datePlaceholder}
            todayLabel={labels.dateToday}
            clearLabel={labels.dateClear}
            locale={locale}
            onChange={(value) => patch("availabilityEnd", value)}
          />
        </div>
        <ProjectTextField
          label={labels.preferredHours}
          value={form.preferredHours}
          placeholder={labels.preferredHoursPlaceholder}
          onChange={(event) => patch("preferredHours", event.target.value)}
        />

        <ProjectFormSectionTitle>{labels.sections.notes}</ProjectFormSectionTitle>
        <ProjectTextArea
          label={labels.sections.notes}
          value={form.notes}
          placeholder={labels.notesPlaceholder}
          rows={5}
          onChange={(event) => patch("notes", event.target.value)}
        />
      </div>
    </ProjectEntityModal>
  );
}

function ContactGrid({
  phoneLabel,
  phoneValue,
  phonePlaceholder,
  emailLabel,
  emailValue,
  onPhoneChange,
  onEmailChange,
}: {
  phoneLabel: string;
  phoneValue: string;
  phonePlaceholder: string;
  emailLabel: string;
  emailValue: string;
  onPhoneChange: (value: string) => void;
  onEmailChange: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <ProjectTextField
        label={phoneLabel}
        type="tel"
        value={phoneValue}
        placeholder={phonePlaceholder}
        onChange={(event) => onPhoneChange(event.target.value)}
      />
      <ProjectTextField
        label={emailLabel}
        type="email"
        value={emailValue}
        onChange={(event) => onEmailChange(event.target.value)}
      />
    </div>
  );
}

function LocationEditFooter({
  mode,
  canSave,
  saving,
  labels,
  onDelete,
  onSave,
}: {
  mode: LocationSheetMode;
  canSave: boolean;
  saving: boolean;
  labels: LocationEditLabels;
  onDelete?: () => void | Promise<void>;
  onSave: () => void;
}) {
  return (
    <div className="flex w-full items-center gap-3">
      {mode === "edit" && onDelete ? (
        <button
          type="button"
          onClick={() => void onDelete()}
          className="inline-flex h-9 items-center gap-2 rounded-xl px-3 text-sm font-medium text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="h-4 w-4" />
          {labels.delete}
        </button>
      ) : null}
      <div className="ml-auto">
        <button
          type="button"
          disabled={!canSave || saving}
          onClick={onSave}
          className="inline-flex h-9 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {mode === "create" ? labels.create : labels.save}
        </button>
      </div>
    </div>
  );
}
