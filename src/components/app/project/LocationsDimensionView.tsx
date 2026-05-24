"use client";

import { useMemo, useState, type ReactNode } from "react";
import { LayoutGrid, Link2, List, Plus } from "lucide-react";

import { LocationCard } from "@/components/app/project/locations/LocationCard";
import {
  LocationEditSheet,
  type LocationFormValues,
} from "@/components/app/project/locations/LocationEditSheet";
import { LocationNetworkView } from "@/components/app/project/locations/LocationNetworkView";
import { LocationTableView } from "@/components/app/project/locations/LocationTableView";
import { ProjectAnimatedSegmentedControl } from "@/components/app/project/ProjectAnimatedSegmentedControl";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  countScenesForLocation,
  formatLocationMessage,
} from "@/lib/location-entity";
import type { LoroLocation, ScoutStatus } from "@/lib/laper-loro";

type LocationViewMode = "canvas" | "network" | "table";

const dotGridClass =
  "bg-[#f7f8f7] [background-image:radial-gradient(circle,rgba(126,151,140,0.22)_1px,transparent_1px)] [background-size:16px_16px]";

function parseOptionalNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function formToLocationPatch(values: LocationFormValues) {
  return {
    name: values.name,
    address: values.address || undefined,
    description: values.description || undefined,
    scoutStatus: values.scoutStatus,
    contactName: values.contactName || undefined,
    contactPhone: values.contactPhone || undefined,
    contactEmail: values.contactEmail || undefined,
    rentalFeePerDay: parseOptionalNumber(values.rentalFeePerDay),
    deposit: parseOptionalNumber(values.deposit),
    currency: values.currency || undefined,
    availabilityStart: values.availabilityStart || undefined,
    availabilityEnd: values.availabilityEnd || undefined,
    preferredHours: values.preferredHours || undefined,
    notes: values.notes || undefined,
  };
}

/** Production locations dimension — overview cards, relationships, scout sheet. */
export function LocationsDimensionView() {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const labels = p.locations;
  const board = labels.board;
  const { projectDoc, episodeId, persist } = useProjectScript();
  const [viewMode, setViewMode] = useState<LocationViewMode>("canvas");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const locations = useMemo((): LoroLocation[] => {
    if (!projectDoc) return [];
    return projectDoc.listLocations();
  }, [projectDoc]);

  const locationGroups = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listLocationGroups();
  }, [projectDoc]);

  const scenes = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listScenes(episodeId);
  }, [projectDoc, episodeId]);

  const sceneCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const location of locations) {
      counts[location.id] = countScenesForLocation(scenes, location.id);
    }
    return counts;
  }, [locations, scenes]);

  const selected =
    locations.find((item) => item.id === selectedId) ?? locations[0] ?? null;
  const editing =
    locations.find((item) => item.id === editingId) ?? null;

  const viewItems = useMemo(
    () =>
      [
        { value: "canvas" as const, label: board.viewOverview, icon: LayoutGrid },
        { value: "network" as const, label: board.viewNetwork, icon: Link2 },
        { value: "table" as const, label: board.viewTable, icon: List },
      ] as const,
    [board.viewNetwork, board.viewOverview, board.viewTable],
  );

  const scoutStatusLabels = useMemo(
    () =>
      ({
        pending: board.scoutStatus.pending,
        scouted: board.scoutStatus.scouted,
        approved: board.scoutStatus.approved,
        rejected: board.scoutStatus.rejected,
      }) satisfies Record<ScoutStatus, string>,
    [board.scoutStatus],
  );

  const sheetLabels = useMemo(
    () => ({
      close: board.close,
      save: board.save,
      delete: labels.delete,
      name: labels.name,
      namePlaceholder: board.namePlaceholder,
      address: board.address,
      addressPlaceholder: board.addressPlaceholder,
      descriptionLabel: labels.description,
      descriptionPlaceholder: board.descriptionPlaceholder,
      contactName: board.contactName,
      contactNamePlaceholder: board.contactNamePlaceholder,
      contactPhone: board.contactPhone,
      contactEmail: board.contactEmail,
      rentalFeePerDay: board.rentalFeePerDay,
      deposit: board.deposit,
      currency: board.currency,
      availabilityStart: board.availabilityStart,
      availabilityEnd: board.availabilityEnd,
      preferredHours: board.preferredHours,
      preferredHoursPlaceholder: board.preferredHoursPlaceholder,
      notesPlaceholder: board.notesPlaceholder,
      sections: board.sections,
      scoutStatus: board.scoutStatus,
      nameRequired: board.nameRequired,
    }),
    [board, labels.delete, labels.description, labels.name],
  );

  if (!projectDoc) {
    return <LoadingState label={dict.app.list.loading} />;
  }

  const doc = projectDoc;

  const createLocation = async (values: LocationFormValues) => {
    const location = doc.addLocation(formToLocationPatch(values));
    setSelectedId(location.id);
    setCreating(false);
    await persist();
  };

  const saveLocation = async (id: string, values: LocationFormValues) => {
    const location = locations.find((item) => item.id === id);
    if (!location) return;
    doc.upsertLocation({ ...location, ...formToLocationPatch(values) });
    await persist();
  };

  const removeLocation = async (id: string) => {
    const location = locations.find((item) => item.id === id);
    if (
      location &&
      !window.confirm(
        formatLocationMessage(board.deleteMessage, location.name || labels.unnamed),
      )
    ) {
      return;
    }
    doc.deleteLocation(id);
    if (selectedId === id) setSelectedId(null);
    if (editingId === id) setEditingId(null);
    await persist();
  };

  const addGroup = async () => {
    const group = doc.addLocationGroup();
    await persist();
    setViewMode("network");
    void group;
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <ProjectPanelToolbar
        title={
          <TitleWithCount title={p.dimensions.locations} count={locations.length} />
        }
        center={
          <ProjectAnimatedSegmentedControl
            items={[...viewItems]}
            value={viewMode}
            onChange={setViewMode}
          />
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void addGroup()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-muted"
            >
              <Plus className="h-3.5 w-3.5" />
              {board.addGroup}
            </button>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" />
              {board.newLocation}
            </button>
          </>
        }
      />

      <div className={`relative min-h-0 flex-1 overflow-hidden ${dotGridClass}`}>
        {locations.length === 0 ? (
          <EmptyState label={labels.empty} />
        ) : viewMode === "canvas" ? (
          <CanvasView>
            <CanvasGrid>
              {locations.map((location) => (
                <LocationCard
                  key={location.id}
                  location={location}
                  selected={selected?.id === location.id}
                  sceneCount={sceneCounts[location.id] ?? 0}
                  unnamedLabel={labels.unnamed}
                  emptyDescriptionLabel={board.emptyDescription}
                  scoutingAddInfoLabel={board.scouting.addInfoToReveal}
                  scoutingGeneratingLabel={board.scouting.generating}
                  generateLabel={board.generate}
                  editLabel={board.edit}
                  sceneUnitLabel={board.sceneUnit}
                  characterUnitLabel={board.characterUnit}
                  onSelect={() => setSelectedId(location.id)}
                  onEdit={() => setEditingId(location.id)}
                />
              ))}
            </CanvasGrid>
          </CanvasView>
        ) : viewMode === "network" ? (
          <LocationNetworkView
            locations={locations}
            locationGroups={locationGroups}
            selectedId={selected?.id ?? null}
            unnamedLocationLabel={labels.unnamed}
            unnamedGroupLabel={board.groupUntitled}
            onSelectLocation={setSelectedId}
            onSelectGroup={() => {
              /* group edit sheet — follow-up */
            }}
          />
        ) : (
          <LocationTableView
            locations={locations}
            selectedId={selected?.id ?? null}
            sceneCounts={sceneCounts}
            columns={{
              name: board.table.name,
              scoutStatus: board.table.scoutStatus,
              address: board.table.address,
              contactName: board.table.contactName,
              rentalFee: board.table.rentalFee,
              availability: board.table.availability,
              sceneCount: board.table.sceneCount,
              sceneUnit: board.table.sceneUnit,
            }}
            scoutStatusLabels={scoutStatusLabels}
            unnamedLabel={labels.unnamed}
            onSelect={setSelectedId}
            onEdit={setEditingId}
          />
        )}
      </div>

      {creating ? (
        <LocationEditSheet
          key="__create__"
          mode="create"
          labels={{
            ...sheetLabels,
            title: board.titleCreate,
            description: board.descCreate,
          }}
          onClose={() => setCreating(false)}
          onSave={createLocation}
        />
      ) : null}

      {editing ? (
        <LocationEditSheet
          key={editing.id}
          mode="edit"
          location={editing}
          labels={{
            ...sheetLabels,
            title: board.titleEdit,
            description: board.descEdit,
          }}
          onClose={() => setEditingId(null)}
          onSave={async (values) => {
            await saveLocation(editing.id, values);
            setEditingId(null);
          }}
          onDelete={async () => {
            await removeLocation(editing.id);
            setEditingId(null);
          }}
        />
      ) : null}
    </div>
  );
}

function TitleWithCount({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-center gap-2">
      <h3 className="m-0 text-base font-normal leading-none text-foreground">
        {title}
      </h3>
      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
        {count}
      </span>
    </div>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
      {label}
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      {label}
    </div>
  );
}

function CanvasView({ children }: { children: ReactNode }) {
  return <div className="h-full overflow-auto p-6">{children}</div>;
}

function CanvasGrid({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-center gap-5">{children}</div>
  );
}
