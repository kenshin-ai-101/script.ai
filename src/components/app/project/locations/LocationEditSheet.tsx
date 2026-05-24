"use client";

import { useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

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

type LocationEditLabels = {
  title: string;
  description: string;
  close: string;
  save: string;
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
  contactEmail: string;
  rentalFeePerDay: string;
  deposit: string;
  currency: string;
  availabilityStart: string;
  availabilityEnd: string;
  preferredHours: string;
  preferredHoursPlaceholder: string;
  notesPlaceholder: string;
  sections: {
    scouting: string;
    contact: string;
    cost: string;
    availability: string;
    notes: string;
  };
  scoutStatus: Record<ScoutStatus, string>;
  nameRequired: string;
};

type LocationEditSheetProps = {
  mode: LocationSheetMode;
  location?: LoroLocation;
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

export function LocationEditSheet({
  mode,
  location,
  labels,
  onClose,
  onSave,
  onDelete,
}: LocationEditSheetProps) {
  const [form, setForm] = useState(() => toFormValues(location));
  const [nameError, setNameError] = useState<string | null>(null);

  const scoutStatuses = useMemo(
    () =>
      (["pending", "scouted", "approved", "rejected"] as const).map(
        (status) => ({
          value: status,
          label: labels.scoutStatus[status],
        }),
      ),
    [labels.scoutStatus],
  );

  const patch = <K extends keyof LocationFormValues>(
    key: K,
    value: LocationFormValues[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key === "name" && nameError) setNameError(null);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setNameError(labels.nameRequired);
      return;
    }
    await onSave({
      ...form,
      name: form.name.trim(),
      address: form.address.trim(),
      description: form.description.trim(),
      contactName: form.contactName.trim(),
      contactPhone: form.contactPhone.trim(),
      contactEmail: form.contactEmail.trim(),
      currency: form.currency.trim(),
      availabilityStart: form.availabilityStart.trim(),
      availabilityEnd: form.availabilityEnd.trim(),
      preferredHours: form.preferredHours.trim(),
      notes: form.notes.trim(),
    });
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <LocationSheetBody
      mode={mode}
      labels={labels}
      form={form}
      nameError={nameError}
      scoutStatuses={scoutStatuses}
      onClose={onClose}
      onDelete={onDelete}
      onSave={() => void handleSave()}
      onPatch={patch}
    />,
    document.body,
  );
}

function LocationSheetBody({
  mode,
  labels,
  form,
  nameError,
  scoutStatuses,
  onClose,
  onDelete,
  onSave,
  onPatch,
}: {
  mode: LocationSheetMode;
  labels: LocationEditLabels;
  form: LocationFormValues;
  nameError: string | null;
  scoutStatuses: { value: ScoutStatus; label: string }[];
  onClose: () => void;
  onDelete?: () => void | Promise<void>;
  onSave: () => void;
  onPatch: <K extends keyof LocationFormValues>(
    key: K,
    value: LocationFormValues[K],
  ) => void;
}) {
  return (
    <div className="fixed inset-0 z-[120] flex items-stretch justify-end bg-black/20 backdrop-blur-[1px]">
      <button
        type="button"
        className="min-w-0 flex-1"
        aria-label={labels.close}
        onClick={onClose}
      />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[#e1e7e4] bg-[#fcfdfc] shadow-2xl">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[#e1e7e4] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#89928e]">
              {labels.description}
            </p>
            <h2 className="mt-1 truncate text-lg font-medium text-[#111817]">
              {labels.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#39433f] hover:bg-[#f4f6f5]"
            aria-label={labels.close}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <Field
            label={labels.name}
            error={nameError}
            input={
              <input
                className={[
                  "rounded-lg border bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40",
                  nameError ? "border-destructive" : "border-[#e4e8e6]",
                ].join(" ")}
                value={form.name}
                placeholder={labels.namePlaceholder}
                onChange={(event) => onPatch("name", event.target.value)}
              />
            }
          />

          <Field
            label={labels.address}
            input={
              <input
                className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.address}
                placeholder={labels.addressPlaceholder}
                onChange={(event) => onPatch("address", event.target.value)}
              />
            }
          />

          <Field
            label={labels.descriptionLabel}
            input={
              <textarea
                className="min-h-[100px] rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.description}
                placeholder={labels.descriptionPlaceholder}
                onChange={(event) => onPatch("description", event.target.value)}
              />
            }
          />

          <SectionTitle>{labels.sections.scouting}</SectionTitle>
          <Field
            label={labels.sections.scouting}
            input={
              <select
                className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.scoutStatus}
                onChange={(event) =>
                  onPatch("scoutStatus", event.target.value as ScoutStatus)
                }
              >
                {scoutStatuses.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            }
          />

          <SectionTitle>{labels.sections.contact}</SectionTitle>
          <Field
            label={labels.contactName}
            input={
              <input
                className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.contactName}
                placeholder={labels.contactNamePlaceholder}
                onChange={(event) => onPatch("contactName", event.target.value)}
              />
            }
          />
          <Field
            label={labels.contactPhone}
            input={
              <input
                className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.contactPhone}
                onChange={(event) => onPatch("contactPhone", event.target.value)}
              />
            }
          />
          <Field
            label={labels.contactEmail}
            input={
              <input
                className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.contactEmail}
                onChange={(event) => onPatch("contactEmail", event.target.value)}
              />
            }
          />

          <SectionTitle>{labels.sections.cost}</SectionTitle>
          <div className="mb-4 grid grid-cols-2 gap-3">
            <Field
              label={labels.rentalFeePerDay}
              input={
                <input
                  type="number"
                  className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                  value={form.rentalFeePerDay}
                  onChange={(event) =>
                    onPatch("rentalFeePerDay", event.target.value)
                  }
                />
              }
            />
            <Field
              label={labels.deposit}
              input={
                <input
                  type="number"
                  className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                  value={form.deposit}
                  onChange={(event) => onPatch("deposit", event.target.value)}
                />
              }
            />
          </div>
          <Field
            label={labels.currency}
            input={
              <input
                className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.currency}
                onChange={(event) => onPatch("currency", event.target.value)}
              />
            }
          />

          <SectionTitle>{labels.sections.availability}</SectionTitle>
          <div className="mb-4 grid grid-cols-2 gap-3">
            <Field
              label={labels.availabilityStart}
              input={
                <input
                  type="date"
                  className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                  value={form.availabilityStart}
                  onChange={(event) =>
                    onPatch("availabilityStart", event.target.value)
                  }
                />
              }
            />
            <Field
              label={labels.availabilityEnd}
              input={
                <input
                  type="date"
                  className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                  value={form.availabilityEnd}
                  onChange={(event) =>
                    onPatch("availabilityEnd", event.target.value)
                  }
                />
              }
            />
          </div>
          <Field
            label={labels.preferredHours}
            input={
              <input
                className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.preferredHours}
                placeholder={labels.preferredHoursPlaceholder}
                onChange={(event) => onPatch("preferredHours", event.target.value)}
              />
            }
          />

          <SectionTitle>{labels.sections.notes}</SectionTitle>
          <Field
            label={labels.sections.notes}
            input={
              <textarea
                className="min-h-[88px] rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                value={form.notes}
                placeholder={labels.notesPlaceholder}
                onChange={(event) => onPatch("notes", event.target.value)}
              />
            }
          />
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[#e1e7e4] px-5 py-4">
          {mode === "edit" && onDelete ? (
            <button
              type="button"
              onClick={() => void onDelete()}
              className="text-sm text-destructive hover:underline"
            >
              {labels.delete}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onSave}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {labels.save}
          </button>
        </footer>
      </aside>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 mt-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#89928e]">
      {children}
    </p>
  );
}

function Field({
  label,
  input,
  error,
}: {
  label: string;
  input: ReactNode;
  error?: string | null;
}) {
  return (
    <label className="mb-4 flex flex-col gap-1.5 text-sm">
      <span className="text-[#6b7370]">{label}</span>
      {input}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </label>
  );
}
