"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import { getProjectDimension, type ProjectDimensionId } from "@/lib/project-dimensions";

type DimensionEntityViewProps = {
  dimension: Exclude<
    ProjectDimensionId,
    "script" | "scenes" | "storyboard"
  >;
};

/** Main stage CRUD for beats / characters / locations / props (Loro-backed). */
export function DimensionEntityView({ dimension }: DimensionEntityViewProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const beatLabels = p.beats;
  const entityLabels =
    dimension === "beats"
      ? beatLabels
      : dimension === "characters"
        ? p.characters
        : dimension === "locations"
          ? p.locations
          : p.props;
  const config = getProjectDimension(dimension);
  const { projectDoc, episodeId, persist } = useProjectScript();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!projectDoc) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        {dict.app.list.loading}
      </div>
    );
  }

  type NamedEntity = { id: string; name: string; description?: string };

  const items: NamedEntity[] =
    dimension === "beats"
      ? projectDoc.listBeats(episodeId)
      : dimension === "characters"
        ? projectDoc.listCharacters()
        : dimension === "locations"
          ? projectDoc.listLocations()
          : projectDoc.listProps();

  const selected =
    items.find((item) => item.id === selectedId) ?? items[0] ?? null;

  const addItem = async () => {
    if (dimension === "beats") {
      const beat = projectDoc.addBeat(episodeId);
      setSelectedId(beat.id);
    } else if (dimension === "characters") {
      const character = projectDoc.addCharacter();
      setSelectedId(character.id);
    } else if (dimension === "locations") {
      const location = projectDoc.addLocation();
      setSelectedId(location.id);
    } else {
      const prop = projectDoc.addProp();
      setSelectedId(prop.id);
    }
    await persist();
  };

  const updateField = async (field: string, value: string) => {
    if (!selected) return;
    const patch = { ...selected, [field]: value };
    if (dimension === "beats") {
      projectDoc.upsertBeat(episodeId, patch as never);
    } else if (dimension === "characters") {
      projectDoc.upsertCharacter(patch as never);
    } else if (dimension === "locations") {
      projectDoc.upsertLocation(patch as never);
    } else {
      projectDoc.upsertProp(patch as never);
    }
    await persist();
  };

  const removeItem = async () => {
    if (!selected) return;
    if (dimension === "beats") projectDoc.deleteBeat(episodeId, selected.id);
    else if (dimension === "characters") projectDoc.deleteCharacter(selected.id);
    else if (dimension === "locations") projectDoc.deleteLocation(selected.id);
    else projectDoc.deleteProp(selected.id);
    setSelectedId(null);
    await persist();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ProjectPanelToolbar
        title={p.dimensions[dimension]}
        actions={
          <button
            type="button"
            onClick={() => void addItem()}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2 text-xs font-medium text-foreground hover:bg-muted"
          >
            <Plus className="h-3.5 w-3.5" />
            {entityLabels.add}
          </button>
        }
      />
      <div className="flex min-h-0 flex-1 gap-0">
        <div className="w-48 shrink-0 overflow-y-auto border-r border-border/50 p-2">
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={[
                    "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    selected?.id === item.id
                      ? "bg-sidebar-accent text-foreground"
                      : "text-muted-foreground hover:bg-muted",
                  ].join(" ")}
                >
                  {item.name || item.id}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {selected ? (
            <form
              className="mx-auto flex max-w-lg flex-col gap-4"
              onSubmit={(e) => e.preventDefault()}
            >
              <EntityField
                label={entityLabels.name}
                value={String((selected as { name?: string }).name ?? "")}
                onChange={(v) => void updateField("name", v)}
              />
              {"description" in selected ? (
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-muted-foreground">{entityLabels.description}</span>
                  <textarea
                    className="min-h-[100px] rounded-lg border border-border bg-background px-3 py-2"
                    value={String(selected.description ?? "")}
                    onChange={(e) =>
                      void updateField("description", e.target.value)
                    }
                  />
                </label>
              ) : null}
              {dimension === "beats" && selected ? (
                <div className="grid grid-cols-2 gap-3">
                  <EntityField
                    label={beatLabels.startTime}
                    value={String((selected as { startTime?: number }).startTime ?? 0)}
                    onChange={(v) =>
                      void updateField("startTime", String(Number(v) || 0))
                    }
                  />
                  <EntityField
                    label={beatLabels.endTime}
                    value={String((selected as { endTime?: number }).endTime ?? 0)}
                    onChange={(v) =>
                      void updateField("endTime", String(Number(v) || 0))
                    }
                  />
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => void removeItem()}
                className="self-start text-sm text-destructive hover:underline"
              >
                {entityLabels.delete}
              </button>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">{entityLabels.empty}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function EntityField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <input
        className="rounded-lg border border-border bg-background px-3 py-2 text-foreground"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
