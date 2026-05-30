"use client";

import { useMemo, useState } from "react";
import { LayoutGrid, Network, Plus, Users } from "lucide-react";

import { CharacterCard } from "@/components/app/project/characters/CharacterCard";
import { CharacterCastingTable } from "@/components/app/project/characters/CharacterCastingTable";
import {
  CharacterEditSheet,
  type CharacterFormValues,
} from "@/components/app/project/characters/CharacterEditSheet";
import { CharacterNetworkView } from "@/components/app/project/characters/CharacterNetworkView";
import { ProjectAnimatedSegmentedControl } from "@/components/app/project/ProjectAnimatedSegmentedControl";
import { DotGridWorkspace } from "@/components/ui/DotGridWorkspace";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  formatCharacterCountMessage,
  formatCharacterMessage,
  pickNextCharacterColor,
} from "@/lib/character-entity";
import { computeCharacterAppearances } from "@/lib/character-stats";
import {
  generateCharacterPortrait,
  isLaperApiEnabled,
} from "@/lib/laper-api";
import type { LoroCharacter } from "@/lib/laper-loro";
import { bindLaperApiSession } from "@/lib/projects";

type CharacterViewMode = "canvas" | "network" | "casting";

/** Production characters dimension — overview cards, relationships grid, casting table. */
export function CharactersDimensionView() {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const labels = p.characters;
  const board = labels.board;
  const { projectDoc, projectId, episodeId, persist, docRevision } = useProjectScript();
  const [viewMode, setViewMode] = useState<CharacterViewMode>("canvas");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [generatingIds, setGeneratingIds] = useState<Set<string>>(
    () => new Set(),
  );

  const characters = useMemo((): LoroCharacter[] => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listCharacters();
  }, [projectDoc, docRevision]);

  const relations = useMemo(() => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listCharacterRelations();
  }, [projectDoc, docRevision]);

  const appearances = useMemo(() => {
    void docRevision;
    if (!projectDoc) return {};
    return computeCharacterAppearances(
      projectDoc.getPlateRoot(episodeId),
      characters,
    );
  }, [projectDoc, episodeId, docRevision, characters]);

  const selected =
    characters.find((item) => item.id === selectedId) ?? characters[0] ?? null;
  const editing =
    characters.find((item) => item.id === editingId) ?? null;

  const viewItems = useMemo(
    () =>
      [
        { value: "canvas" as const, label: board.viewOverview, icon: LayoutGrid },
        {
          value: "network" as const,
          label: board.viewRelationships,
          icon: Network,
        },
        { value: "casting" as const, label: board.viewCasting, icon: Users },
      ] as const,
    [board.viewCasting, board.viewOverview, board.viewRelationships],
  );

  const cardLabels = useMemo(
    () => ({
      unnamed: labels.unnamed,
      portrait: board.portrait,
      incomplete: board.incomplete,
      bioPending: board.bioPending,
      gender: board.gender,
      ageYears: board.ageYears,
      scenes: board.scenes,
      lines: board.lines,
      generate: board.generate,
      edit: board.edit,
    }),
    [board, labels.unnamed],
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
    gender: board.genderLabel,
    genderOptions: board.gender,
    age: board.age,
    agePlaceholder: board.agePlaceholder,
    occupation: board.occupation,
    occupationPlaceholder: board.occupationPlaceholder,
    bio: labels.description,
    bioPlaceholder: board.bioPlaceholder,
    imageNote: board.imageNote,
    imageNoteHint: board.imageNoteHint,
    imageNotePlaceholder: board.imageNotePlaceholder,
    save: board.save,
    delete: labels.delete,
    nameRequired: board.nameRequired,
    duplicateNameMessage: board.duplicateNameMessage,
  };

  const createCharacter = async (values: CharacterFormValues) => {
    const character = doc.addCharacter({
      name: values.name,
      gender: values.gender === "unset" ? undefined : values.gender,
      age: values.age || undefined,
      occupation: values.occupation || undefined,
      bio: values.bio || undefined,
      color: values.color,
      imageNote: values.imageNote || undefined,
    });
    setSelectedId(character.id);
    setCreating(false);
    await persist();
  };

  const saveCharacter = async (id: string, values: CharacterFormValues) => {
    const character = characters.find((item) => item.id === id);
    if (!character) return;
    doc.upsertCharacter({
      ...character,
      name: values.name,
      gender: values.gender === "unset" ? undefined : values.gender,
      age: values.age || undefined,
      occupation: values.occupation || undefined,
      bio: values.bio || undefined,
      color: values.color,
      imageNote: values.imageNote || undefined,
    });
    await persist();
  };

  const removeCharacter = async (id: string) => {
    const character = characters.find((item) => item.id === id);
    if (!character) return;
    const dialogueCount = appearances[id]?.dialogueCount ?? 0;
    const message =
      dialogueCount > 0
        ? formatCharacterCountMessage(board.deleteMessageWithDialogues, {
            name: character.name || labels.unnamed,
            count: dialogueCount,
          })
        : formatCharacterMessage(board.deleteMessage, character.name || labels.unnamed);
    if (!window.confirm(message)) return;
    doc.deleteCharacter(id);
    if (selectedId === id) setSelectedId(null);
    if (editingId === id) setEditingId(null);
    await persist();
  };

  const generatePortrait = async (character: LoroCharacter) => {
    if (generatingIds.has(character.id)) return;
    if (!isLaperApiEnabled()) {
      window.alert(board.portraitApiRequired);
      return;
    }
    setGeneratingIds((prev) => new Set(prev).add(character.id));
    try {
      await bindLaperApiSession();
      const cover = doc.getCoverMeta();
      const result = await generateCharacterPortrait({
        project_id: projectId,
        character_id: character.id,
        payload: {
          projectTitle: cover.projectTitle,
          name: character.name,
          gender: character.gender,
          age: character.age,
          occupation: character.occupation,
          bio: character.bio,
          imageNote: character.imageNote,
        },
      });
      doc.upsertCharacter({
        ...character,
        avatar: result.result_url,
      });
      await persist();
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : "角色形象生成失败",
      );
    } finally {
      setGeneratingIds((prev) => {
        const next = new Set(prev);
        next.delete(character.id);
        return next;
      });
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <ProjectPanelToolbar
        title={
          <TitleWithCount
            title={p.dimensions.characters}
            count={characters.length}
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
            {board.newCharacter}
          </button>
        }
      />

      <DotGridWorkspace>
        {characters.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            {labels.empty}
          </div>
        ) : viewMode === "casting" ? (
          <CharacterCastingTable
            characters={characters}
            appearances={appearances}
            selectedId={selected?.id ?? null}
            columns={board.castingColumns}
            labels={{
              unnamed: labels.unnamed,
              gender: board.gender,
              sceneUnit: board.sceneUnit,
              lineUnit: board.lineUnit,
            }}
            onSelect={setSelectedId}
            onEdit={setEditingId}
          />
        ) : viewMode === "network" ? (
          <CharacterNetworkView
            characters={characters}
            relations={relations}
            appearances={appearances}
            selectedId={selected?.id ?? null}
            labels={{
              unnamed: labels.unnamed,
              gender: board.gender,
              ageYears: board.ageYears,
              scenes: board.scenes,
              lines: board.lines,
              networkLabel: board.networkLabel,
              relationsCount: board.relationsCount,
            }}
            onSelect={setSelectedId}
            onEdit={setEditingId}
          />
        ) : (
          <div className="h-full overflow-auto p-6">
            <div className="flex flex-wrap justify-center gap-5">
              {characters.map((character) => (
                <CharacterCard
                  key={character.id}
                  character={character}
                  selected={selected?.id === character.id}
                  appearance={appearances[character.id]}
                  labels={cardLabels}
                  onSelect={() => setSelectedId(character.id)}
                  onEdit={() => setEditingId(character.id)}
                  onGenerate={() => void generatePortrait(character)}
                  generating={generatingIds.has(character.id)}
                />
              ))}
            </div>
          </div>
        )}
      </DotGridWorkspace>

      {creating ? (
        <CharacterEditSheet
          key="__create__"
          mode="create"
          character={{
            name: "",
            color: pickNextCharacterColor(characters),
          }}
          existingCharacters={characters}
          labels={{
            ...sheetLabels,
            title: board.titleCreate,
            description: board.descCreate,
          }}
          onClose={() => setCreating(false)}
          onSave={async (values) => {
            await createCharacter(values);
          }}
        />
      ) : null}

      {editing ? (
        <CharacterEditSheet
          key={editing.id}
          mode="edit"
          character={editing}
          existingCharacters={characters}
          labels={{
            ...sheetLabels,
            title: board.titleEdit,
            description: board.descEdit,
          }}
          onClose={() => setEditingId(null)}
          onSave={async (values) => {
            await saveCharacter(editing.id, values);
            setEditingId(null);
          }}
          onDelete={async () => {
            await removeCharacter(editing.id);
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
