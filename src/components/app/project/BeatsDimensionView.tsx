"use client";

import { useCallback, useMemo, useState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { Crosshair, LayoutGrid, List, Plus } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";

import { BeatBoardCanvas } from "@/components/app/project/beats/BeatBoardCanvas";
import { BeatEditorListView } from "@/components/app/project/beats/BeatEditorListView";
import {
  BeatFormModal,
  type BeatFormDraft,
} from "@/components/app/project/beats/BeatFormModal";
import { StoryOutlineView } from "@/components/app/project/beats/StoryOutlineView";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import { defaultBeatColorHex } from "@/lib/beat-color-options";
import {
  replanBeatOrderTiming,
  replanBeatTiming,
  swapBeatOrderIds,
  timingForNewBeat,
} from "@/lib/beat-timing";
import type { LoroBeat } from "@/lib/laper-loro";

type BeatsViewMode = "arrangement" | "cards" | "outline";
type BeatModalState =
  | { mode: "create"; draft: BeatFormDraft }
  | { mode: "edit"; beatId: string }
  | null;

function BeatsViewModeTabs({
  value,
  onChange,
  labels,
}: {
  value: BeatsViewMode;
  onChange: (value: BeatsViewMode) => void;
  labels: { arrangement: string; cards: string; outline: string; aria: string };
}) {
  const options = [
    { value: "arrangement" as const, label: labels.arrangement, icon: Crosshair },
    { value: "cards" as const, label: labels.cards, icon: LayoutGrid },
    { value: "outline" as const, label: labels.outline, icon: List },
  ];

  return (
    <div
      className="inline-flex h-8 items-center rounded-lg border border-[#dfe6e2] bg-[#f3f6f4] p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      role="tablist"
      aria-label={labels.aria}
    >
      {options.map((option) => {
        const Icon = option.icon;
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={[
              "inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium transition-colors",
              selected
                ? "bg-white text-[#111817] shadow-[0_1px_3px_rgba(15,23,42,0.12)]"
                : "text-[#89928e] hover:text-[#39433f]",
            ].join(" ")}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function replaceBeatInUrl(
  pathname: string,
  searchParams: URLSearchParams,
  beatId: string,
) {
  const next = new URLSearchParams(searchParams.toString());
  next.set("beat", beatId);
  window.history.replaceState(null, "", `${pathname}?${next.toString()}`);
}

function clearBeatFromUrl(pathname: string, searchParams: URLSearchParams) {
  const next = new URLSearchParams(searchParams.toString());
  next.delete("beat");
  const qs = next.toString();
  window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
}

function createBeatDraft(beats: LoroBeat[]): BeatFormDraft {
  return {
    name: "",
    description: "",
    color: defaultBeatColorHex(beats.length),
  };
}

/** Beats dimension — production timeline board + modal create/edit flow. */
export function BeatsDimensionView() {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const b = p.beats.board;
  const beatLabels = p.beats;
  const { projectDoc, episodeId, persist, docRevision } = useProjectScript();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();

  const [viewMode, setViewMode] = useState<BeatsViewMode>("arrangement");
  const [beatModal, setBeatModal] = useState<BeatModalState>(null);

  const beats = useMemo((): LoroBeat[] => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listBeats(episodeId);
  }, [projectDoc, episodeId, docRevision]);

  const storyOutline = useMemo(() => {
    void docRevision;
    if (!projectDoc) return "";
    return projectDoc.getStoryOutline(episodeId);
  }, [projectDoc, episodeId, docRevision]);

  const outlineTitle = useMemo(() => {
    if (!projectDoc) return "";
    const cover = projectDoc.getCoverMeta();
    const episode = projectDoc
      .listEpisodes()
      .find((entry) => entry.id === episodeId);
    return (
      cover.projectTitle?.trim() ||
      episode?.title?.trim() ||
      beatLabels.unnamed
    );
  }, [projectDoc, episodeId, beatLabels.unnamed, docRevision]);

  const outlineDate = useMemo(() => {
    if (!projectDoc) return "";
    return projectDoc.getCoverMeta().coverDate ?? "";
  }, [projectDoc, docRevision]);

  const selectedBeatId = hydrated
    ? (searchParams.get("beat") ?? beats[0]?.id ?? null)
    : (beats[0]?.id ?? null);

  const selectBeat = useCallback(
    (beatId: string) => {
      replaceBeatInUrl(pathname, searchParams, beatId);
    },
    [pathname, searchParams],
  );

  const editingBeat =
    beatModal?.mode === "edit"
      ? (beats.find((beat) => beat.id === beatModal.beatId) ?? null)
      : null;
  const editingIndex = editingBeat
    ? beats.findIndex((beat) => beat.id === editingBeat.id)
    : -1;

  const openCreateModal = () => {
    setBeatModal({ mode: "create", draft: createBeatDraft(beats) });
  };

  const openEditModal = (beatId: string) => {
    setBeatModal({ mode: "edit", beatId });
  };

  const closeModal = () => {
    setBeatModal(null);
  };

  const confirmCreateBeat = async (draft: BeatFormDraft) => {
    if (!projectDoc) return;
    const { startTime, endTime } = timingForNewBeat(beats);
    const beat = projectDoc.addBeat(episodeId, {
      name: draft.name.trim() || beatLabels.unnamed,
      description: draft.description.trim() || undefined,
      startTime,
      endTime,
      color: draft.color,
    });
    await persist();
    selectBeat(beat.id);
    closeModal();
  };

  const saveExistingBeat = async (draft: BeatFormDraft) => {
    if (!projectDoc || !editingBeat) return;
    projectDoc.upsertBeat(episodeId, {
      ...editingBeat,
      name: draft.name.trim() || beatLabels.unnamed,
      description: draft.description.trim() || undefined,
      color: draft.color,
    });
    await persist();
    closeModal();
  };

  const deleteBeat = async () => {
    if (!projectDoc || !editingBeat) return;
    projectDoc.deleteBeat(episodeId, editingBeat.id);
    await persist();
    closeModal();
    const remaining = projectDoc.listBeats(episodeId);
    const next = remaining[0] ?? null;
    if (next) {
      selectBeat(next.id);
    } else {
      clearBeatFromUrl(pathname, searchParams);
    }
  };

  const tidyBeats = async () => {
    if (!projectDoc || beats.length === 0) return;
    const maxEnd = Math.max(...beats.map((beat) => beat.endTime ?? 0), 20);
    const replanned = replanBeatTiming(beats, maxEnd, "proportional");
    for (const beat of replanned) {
      projectDoc.upsertBeat(episodeId, beat);
    }
    await persist();
  };

  const applyBeatOrder = async (orderedIds: string[]) => {
    if (!projectDoc) return;
    const maxEnd = Math.max(...beats.map((beat) => beat.endTime ?? 0), 20);
    const replanned = replanBeatOrderTiming(beats, orderedIds, maxEnd);
    projectDoc.setBeatsOrder(episodeId, orderedIds);
    for (const beat of replanned) {
      projectDoc.upsertBeat(episodeId, beat);
    }
    await persist();
  };

  const swapBeatWithNext = async (beatId: string) => {
    const ids = beats.map((beat) => beat.id);
    const swapped = swapBeatOrderIds(ids, beatId);
    if (swapped.join("|") === ids.join("|")) return;
    await applyBeatOrder(swapped);
  };

  const reorderBeats = async (orderedIds: string[]) => {
    await applyBeatOrder(orderedIds);
  };

  const resizeBeats = async (updated: LoroBeat[]) => {
    if (!projectDoc) return;
    for (const beat of updated) {
      projectDoc.upsertBeat(episodeId, beat);
    }
    await persist();
  };

  const updateBeatInline = async (
    beatId: string,
    patch: Pick<LoroBeat, "name" | "description">,
  ) => {
    if (!projectDoc) return;
    const beat = beats.find((item) => item.id === beatId);
    if (!beat) return;
    projectDoc.upsertBeat(episodeId, {
      ...beat,
      name: patch.name.trim() || beatLabels.unnamed,
      description: patch.description?.trim() || undefined,
    });
    await persist();
  };

  const saveStoryOutline = async (text: string) => {
    if (!projectDoc) return;
    if (projectDoc.getStoryOutline(episodeId) === text) return;
    projectDoc.setStoryOutline(episodeId, text);
    await persist();
  };

  const modalLabels = {
    close: b.close,
    newTitle: b.newBeatTitle,
    newSubtitle: b.newBeatSubtitle,
    editTitle: b.editBeatTitle,
    editSubtitle: b.editBeatSubtitle,
    basicInfo: b.basicInfo,
    basicInfoHint: b.basicInfoHint,
    beatName: beatLabels.name,
    nameHint: b.nameHint,
    color: b.color,
    colorHint: b.colorHint,
    description: beatLabels.description,
    descriptionPlaceholder: b.descriptionPlaceholder,
    namePlaceholder: b.namePlaceholder,
    confirmAdd: beatLabels.add,
    save: b.save,
    delete: beatLabels.delete,
  };

  const modalInitial: BeatFormDraft | null =
    beatModal?.mode === "create"
      ? beatModal.draft
      : editingBeat
        ? {
            name: editingBeat.name ?? "",
            description: editingBeat.description ?? "",
            color:
              editingBeat.color?.trim() ||
              defaultBeatColorHex(Math.max(editingIndex, 0)),
          }
        : null;

  if (!projectDoc) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        {dict.app.list.loading}
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="relative flex h-12 shrink-0 items-center border-b border-[#e1e7e4] px-5">
        <h3 className="m-0 inline-flex items-center gap-2 text-[13px] font-normal leading-none text-[#111817]">
          {b.title}
          <span className="inline-flex h-6 min-w-5 items-center justify-center rounded bg-[#f4f6f5] px-1.5 text-[13px] tabular-nums text-[#171a19]">
            {beats.length}
          </span>
        </h3>
        <div className="absolute left-1/2 -translate-x-1/2">
          <BeatsViewModeTabs
            value={viewMode}
            onChange={setViewMode}
            labels={{
              arrangement: b.viewArrangement,
              cards: b.viewCards,
              outline: b.viewOutline,
              aria: b.viewModeLabel,
            }}
          />
        </div>
        <div className="ml-auto flex items-center gap-2">
          {viewMode === "arrangement" ? (
            <button
              type="button"
              onClick={() => void tidyBeats()}
              disabled={beats.length === 0}
              className="inline-flex h-7 items-center gap-1.5 overflow-hidden rounded-full border border-[#e4e8e6] bg-[#fcfdfc] px-3.5 text-[12px] font-medium text-[#171a19] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#f6f8f7] disabled:opacity-50"
            >
              <Crosshair className="h-3.5 w-3.5" strokeWidth={2} />
              {b.tidy}
            </button>
          ) : (
            <span className="h-7 w-[72px]" aria-hidden />
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-7 items-center gap-1.5 overflow-hidden rounded-full border border-[#1d503c]/30 bg-[#1d503c]/90 px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-[#184331]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            {beatLabels.add}
          </button>
        </div>
      </div>

      {viewMode === "outline" ? (
        <StoryOutlineView
          title={outlineTitle}
          dateLabel={outlineDate}
          value={storyOutline}
          placeholder={b.storyOutlinePlaceholder}
          onChange={(text) => void saveStoryOutline(text)}
        />
      ) : viewMode === "cards" ? (
        <BeatEditorListView
          beats={beats}
          selectedBeatId={selectedBeatId}
          labels={{
            editorTitle: b.editorTitle,
            namePlaceholder: b.editorNamePlaceholder,
            descriptionPlaceholder: b.editorDescriptionPlaceholder,
          }}
          dateLabel={outlineDate}
          onSelectBeat={selectBeat}
          onUpdateBeat={updateBeatInline}
        />
      ) : beats.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <p className="text-sm text-[#6b7370]">{beatLabels.empty}</p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#1d503c]/30 bg-[#1d503c]/90 px-4 text-[13px] font-medium text-white hover:bg-[#184331]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            {beatLabels.add}
          </button>
        </div>
      ) : (
        <BeatBoardCanvas
          beats={beats}
          selectedBeatId={selectedBeatId}
          editLabel={b.editBeat}
          onSelectBeat={selectBeat}
          onEditBeat={openEditModal}
          onSwapWithNext={swapBeatWithNext}
          onReorderBeats={reorderBeats}
          onResizeBeats={resizeBeats}
        />
      )}

      {beatModal && modalInitial ? (
        <BeatFormModal
          mode={beatModal.mode}
          initial={modalInitial}
          labels={modalLabels}
          onClose={closeModal}
          onConfirm={
            beatModal.mode === "create" ? confirmCreateBeat : saveExistingBeat
          }
          onDelete={beatModal.mode === "edit" ? deleteBeat : undefined}
        />
      ) : null}
    </div>
  );
}
