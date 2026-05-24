"use client";

import { useMemo, useState } from "react";
import { LayoutGrid, List, Plus } from "lucide-react";

import { PropCard } from "@/components/app/project/props/PropCard";
import {
  PropEditSheet,
  type PropFormValues,
} from "@/components/app/project/props/PropEditSheet";
import {
  formatPropMessage,
  pickNextPropColor,
} from "@/lib/prop-entity";
import { PropTableView } from "@/components/app/project/props/PropTableView";
import { ProjectAnimatedSegmentedControl } from "@/components/app/project/ProjectAnimatedSegmentedControl";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import type { LoroProp } from "@/lib/laper-loro";

type PropViewMode = "canvas" | "list";

const dotGridClass =
  "bg-[#f7f8f7] [background-image:radial-gradient(circle,rgba(126,151,140,0.22)_1px,transparent_1px)] [background-size:16px_16px]";

/** Production props dimension — overview cards + list table. */
export function PropsDimensionView() {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const labels = p.props;
  const board = labels.board;
  const { projectDoc, persist, docRevision } = useProjectScript();
  const [viewMode, setViewMode] = useState<PropViewMode>("canvas");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const props = useMemo((): LoroProp[] => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listProps();
  }, [projectDoc, docRevision]);

  const selected =
    props.find((item) => item.id === selectedId) ?? props[0] ?? null;
  const editing =
    props.find((item) => item.id === editingId) ?? null;

  const viewItems = useMemo(
    () =>
      [
        { value: "canvas" as const, label: board.viewOverview, icon: LayoutGrid },
        { value: "list" as const, label: board.viewList, icon: List },
      ] as const,
    [board.viewList, board.viewOverview],
  );

  if (!projectDoc) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        {dict.app.list.loading}
      </div>
    );
  }

  const doc = projectDoc;

  const sheetLabels = {
    close: board.close,
    name: labels.name,
    namePlaceholder: board.namePlaceholder,
    color: board.color,
    category: labels.category,
    categoryPlaceholder: board.categoryPlaceholder,
    descriptionLabel: labels.description,
    descriptionPlaceholder: board.descriptionPlaceholder,
    imageNote: board.imageNote,
    imageNoteHint: board.imageNoteHint,
    imageNotePlaceholder: board.imageNotePlaceholder,
    save: board.save,
    delete: labels.delete,
    nameRequired: board.nameRequired,
    duplicateNameMessage: board.duplicateNameMessage,
  };

  const createProp = async (values: PropFormValues) => {
    const prop = doc.addProp({
      name: values.name,
      category: values.category || undefined,
      description: values.description || undefined,
      color: values.color,
      imageNote: values.imageNote || undefined,
    });
    setSelectedId(prop.id);
    setCreating(false);
    await persist();
  };

  const saveProp = async (id: string, values: PropFormValues) => {
    const prop = props.find((item) => item.id === id);
    if (!prop) return;
    doc.upsertProp({
      ...prop,
      name: values.name,
      category: values.category || undefined,
      description: values.description || undefined,
      color: values.color,
      imageNote: values.imageNote || undefined,
    });
    await persist();
  };

  const removeProp = async (id: string) => {
    const prop = props.find((item) => item.id === id);
    if (
      prop &&
      !window.confirm(
        formatPropMessage(board.deleteMessage, prop.name || labels.unnamed),
      )
    ) {
      return;
    }
    doc.deleteProp(id);
    if (selectedId === id) setSelectedId(null);
    if (editingId === id) setEditingId(null);
    await persist();
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <ProjectPanelToolbar
        title={
          <TitleWithCount
            title={p.dimensions.props}
            count={props.length}
          />
        }
        center={
          <ProjectAnimatedSegmentedControl
            items={[...viewItems]}
            value={viewMode}
            onChange={setViewMode}
          />
        }
        actions={
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" />
            {board.newProp}
          </button>
        }
      />

      <div className={`relative min-h-0 flex-1 overflow-hidden ${dotGridClass}`}>
        {props.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            {labels.empty}
          </div>
        ) : viewMode === "canvas" ? (
          <div className="h-full overflow-auto p-6">
            <div className="flex flex-wrap justify-center gap-5">
              {props.map((prop) => (
                <PropCard
                  key={prop.id}
                  prop={prop}
                  selected={selected?.id === prop.id}
                  unnamedLabel={labels.unnamed}
                  categoryFallback={board.uncategorized}
                  generateLabel={board.generate}
                  editLabel={board.edit}
                  onSelect={() => setSelectedId(prop.id)}
                  onEdit={() => setEditingId(prop.id)}
                />
              ))}
            </div>
          </div>
        ) : (
          <PropTableView
            props={props}
            selectedId={selected?.id ?? null}
            columns={{
              name: labels.name,
              category: labels.category,
              description: labels.description,
            }}
            unnamedLabel={labels.unnamed}
            categoryFallback={board.uncategorized}
            onSelect={setSelectedId}
            onEdit={setEditingId}
          />
        )}
      </div>

      {creating ? (
        <PropEditSheet
          key="__create__"
          mode="create"
          prop={{
            id: "",
            name: "",
            color: pickNextPropColor(props),
          }}
          existingProps={props}
          labels={{
            ...sheetLabels,
            title: board.titleCreate,
            description: board.descCreate,
          }}
          onClose={() => setCreating(false)}
          onSave={async (values) => {
            await createProp(values);
          }}
        />
      ) : null}

      {editing ? (
        <PropEditSheet
          key={editing.id}
          mode="edit"
          prop={editing}
          existingProps={props}
          labels={{
            ...sheetLabels,
            title: board.titleEdit,
            description: board.descEdit,
          }}
          onClose={() => setEditingId(null)}
          onSave={async (values) => {
            await saveProp(editing.id, values);
            setEditingId(null);
          }}
          onDelete={async () => {
            await removeProp(editing.id);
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
