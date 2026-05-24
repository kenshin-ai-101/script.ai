"use client";

import { useCallback, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { LayoutGrid, Link2, List, Plus } from "lucide-react";

import { LocationBoardCanvas } from "@/components/app/project/locations/LocationBoardCanvas";
import {
  LocationEditSheet,
  type LocationFormValues,
} from "@/components/app/project/locations/LocationEditSheet";
import {
  LocationGroupEditSheet,
  type LocationGroupFormValues,
} from "@/components/app/project/locations/LocationGroupEditSheet";
import { LocationNetworkView } from "@/components/app/project/locations/LocationNetworkView";
import { LocationTableView } from "@/components/app/project/locations/LocationTableView";
import { ProjectAnimatedSegmentedControl } from "@/components/app/project/ProjectAnimatedSegmentedControl";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useLocationScoutingGen } from "@/hooks/use-location-scouting-gen";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  countScenesForLocation,
  formatLocationMessage,
} from "@/lib/location-entity";
import type { LoroLocation, ScoutStatus } from "@/lib/laper-loro";

type LocationViewMode = "canvas" | "network" | "table";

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
  const params = useParams();
  const projectId = String(params.id ?? "");
  const locale = String(params.locale ?? "en");
  const { dict } = useDictionary();
  const p = dict.app.project;
  const labels = p.locations;
  const board = labels.board;
  const { projectDoc, episodeId, persist, docRevision } = useProjectScript();
  const [viewMode, setViewMode] = useState<LocationViewMode>("canvas");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const locations = useMemo((): LoroLocation[] => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listLocations();
  }, [projectDoc, docRevision]);

  const locationGroups = useMemo(() => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listLocationGroups();
  }, [projectDoc, docRevision]);

  const scenes = useMemo(() => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listScenes(episodeId);
  }, [projectDoc, episodeId, docRevision]);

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
  const editingGroup =
    locationGroups.find((item) => item.id === editingGroupId) ?? null;

  const onScoutingComplete = useCallback(
    async (locationId: string, imageUrl: string) => {
      if (!projectDoc) return;
      const location = projectDoc
        .listLocations()
        .find((item) => item.id === locationId);
      if (!location) return;
      projectDoc.upsertLocation({
        ...location,
        scoutingImage: imageUrl,
        scoutStatus: "scouted",
      });
      await persist();
    },
    [persist, projectDoc],
  );

  const { generate: generateScouting, isGenerating } = useLocationScoutingGen({
    projectId,
    onComplete: onScoutingComplete,
  });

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
      create: board.create,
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
      contactPhonePlaceholder: board.contactPhonePlaceholder,
      contactEmail: board.contactEmail,
      rentalFeePerDay: board.rentalFeePerDay,
      deposit: board.deposit,
      currency: board.currency,
      availabilityStart: board.availabilityStart,
      availabilityEnd: board.availabilityEnd,
      preferredHours: board.preferredHours,
      preferredHoursPlaceholder: board.preferredHoursPlaceholder,
      notesPlaceholder: board.notesPlaceholder,
      datePlaceholder: board.datePlaceholder,
      dateToday: board.dateToday,
      dateClear: board.dateClear,
      sections: board.sections,
      scoutStatus: board.scoutStatus,
      nameRequired: board.nameRequired,
      cannotDelete: board.cannotDelete,
      cannotDeleteMessage: board.cannotDeleteMessage,
      gotIt: board.gotIt,
      deleteTitle: board.deleteTitle,
      deleteMessage: board.deleteMessage,
    }),
    [board, labels.delete, labels.description, labels.name],
  );

  const editingSceneUsage = useMemo(() => {
    if (!editing) {
      return { isUsed: false, sceneCount: 0, sceneNames: [] };
    }
    const linked = scenes.filter((scene) => scene.locationId === editing.id);
    return {
      isUsed: linked.length > 0,
      sceneCount: linked.length,
      sceneNames: linked.map(
        (scene) => scene.name?.trim() || labels.unnamed,
      ),
    };
  }, [editing, labels.unnamed, scenes]);

  const groupSheetLabels = useMemo(
    () => ({
      title: board.group.titleEdit,
      description: board.group.descEdit,
      close: board.close,
      save: board.save,
      create: board.create,
      delete: board.group.delete,
      name: board.group.name,
      namePlaceholder: board.group.namePlaceholder,
      descriptionLabel: board.group.descriptionLabel,
      descriptionPlaceholder: board.group.descriptionPlaceholder,
      color: board.group.color,
      nameRequired: board.group.nameRequired,
    }),
    [board],
  );

  const ungroupedCount = useMemo(
    () => locations.filter((location) => !location.groupId).length,
    [locations],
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
    doc.deleteLocation(id);
    if (selectedId === id) setSelectedId(null);
    if (editingId === id) setEditingId(null);
    await persist();
  };

  const addGroup = async () => {
    const group = doc.addLocationGroup();
    await persist();
    setSelectedGroupId(group.id);
    setEditingGroupId(group.id);
    setViewMode("network");
  };

  const saveGroup = async (id: string, values: LocationGroupFormValues) => {
    const group = locationGroups.find((item) => item.id === id);
    if (!group) return;
    doc.upsertLocationGroup({
      ...group,
      name: values.name,
      description: values.description || undefined,
      color: values.color,
    });
    await persist();
  };

  const removeGroup = async (id: string) => {
    const group = locationGroups.find((item) => item.id === id);
    if (
      group &&
      !window.confirm(
        formatLocationMessage(
          board.group.deleteMessage,
          group.name || board.groupUntitled,
        ),
      )
    ) {
      return;
    }
    doc.deleteLocationGroup(id);
    if (selectedGroupId === id) setSelectedGroupId(null);
    if (editingGroupId === id) setEditingGroupId(null);
    await persist();
  };

  const moveLocation = async (id: string, x: number, y: number) => {
    const location = locations.find((item) => item.id === id);
    if (!location) return;
    doc.upsertLocation({ ...location, x, y });
    await persist();
  };

  const moveGroup = async (id: string, x: number, y: number) => {
    const group = locationGroups.find((item) => item.id === id);
    if (!group) return;
    doc.upsertLocationGroup({ ...group, x, y });
    await persist();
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

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {locations.length === 0 ? (
          <EmptyState label={labels.empty} />
        ) : viewMode === "canvas" ? (
          <LocationBoardCanvas
            projectId={projectId}
            locations={locations}
            locationGroups={locationGroups}
            selectedLocationId={selected?.id ?? null}
            selectedGroupId={selectedGroupId}
            sceneCounts={sceneCounts}
            labels={{
              unnamedLocation: labels.unnamed,
              unnamedGroup: board.groupUntitled,
              emptyDescription: board.emptyDescription,
              scoutingAddInfo: board.scouting.addInfoToReveal,
              scoutingGenerating: board.scouting.generating,
              generate: board.generate,
              edit: board.edit,
              sceneUnit: board.sceneUnit,
              characterUnit: board.characterUnit,
              groupMemberUnit: board.groupMemberUnit,
            }}
            isGenerating={isGenerating}
            onSelectLocation={setSelectedId}
            onEditLocation={setEditingId}
            onGenerateLocation={(location) => void generateScouting(location)}
            onSelectGroup={setSelectedGroupId}
            onEditGroup={setEditingGroupId}
            onMoveLocation={moveLocation}
            onMoveGroup={moveGroup}
          />
        ) : viewMode === "network" ? (
          <LocationNetworkView
            locations={locations}
            locationGroups={locationGroups}
            selectedLocationId={selected?.id ?? null}
            selectedGroupId={selectedGroupId}
            unnamedLocationLabel={labels.unnamed}
            unnamedGroupLabel={board.groupUntitled}
            ungroupedLabel={board.ungroupedLabel.replace(
              "{{count}}",
              String(ungroupedCount),
            )}
            onSelectLocation={setSelectedId}
            onSelectGroup={(groupId) => {
              setSelectedGroupId(groupId);
              setEditingGroupId(groupId);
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
          locale={locale}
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
          locale={locale}
          sceneUsage={editingSceneUsage}
          labels={{
            ...sheetLabels,
            title: board.titleEdit,
            description: board.descEdit,
          }}
          onClose={() => setEditingId(null)}
          onSave={async (values) => {
            await saveLocation(editing.id, values);
          }}
          onDelete={async () => {
            await removeLocation(editing.id);
          }}
        />
      ) : null}

      {editingGroup ? (
        <LocationGroupEditSheet
          key={editingGroup.id}
          mode="edit"
          group={editingGroup}
          labels={groupSheetLabels}
          onClose={() => setEditingGroupId(null)}
          onSave={async (values) => {
            await saveGroup(editingGroup.id, values);
          }}
          onDelete={async () => {
            await removeGroup(editingGroup.id);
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
