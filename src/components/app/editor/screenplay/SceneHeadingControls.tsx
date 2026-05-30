"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Editor, Element, Transforms } from "slate";
import { ReactEditor, useSlate } from "slate-react";

import { insertBlockAfter } from "@/components/app/editor/screenplay/block-utils";
import {
  DEFAULT_SCENE_LOCATION_NAME,
  DEFAULT_SCENE_LOCATION_TYPE,
  DEFAULT_SCENE_TIME_OF_DAY,
  formatSceneHeadingLine,
  SCENE_LOCATION_TYPE,
  SCENE_LOCATION_TYPE_OPTIONS,
  SCENE_TIME_OF_DAY,
  SCENE_TIME_OF_DAY_OPTIONS,
  type SceneHeadingSelectorStep,
  type SceneLocationType,
  type SceneTimeOfDay,
} from "@/components/app/editor/screenplay/scene-heading-constants";
import { ScreenplayChipSelect } from "@/components/app/editor/screenplay/ScreenplayChipSelect";
import { useScriptFormat } from "@/components/app/editor/screenplay/ScriptFormatContext";
import { useDictionary } from "@/i18n/dictionary-context";
import type { LoroLocation } from "@/lib/laper-loro";
import type { ScreenplayElement } from "@/types/slate-screenplay";

type SceneHeadingControlsProps = {
  element: ScreenplayElement;
  locations: LoroLocation[];
  onCreateLocation: (name: string) => LoroLocation | null;
};

function sceneHeadingIndex(editor: Editor, path: number[]) {
  let count = 0;
  for (let i = 0; i <= path[0] && i < editor.children.length; i++) {
    const node = editor.children[i];
    if (Element.isElement(node) && node.type === "scene_heading") count += 1;
  }
  return count || 1;
}

function locationNameById(
  locations: LoroLocation[],
  locationId?: string | null,
) {
  if (!locationId) return null;
  return locations.find((location) => location.id === locationId)?.name ?? null;
}

function nodeText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const record = node as { text?: unknown; children?: unknown };
  if (typeof record.text === "string") return record.text;
  if (Array.isArray(record.children)) return record.children.map(nodeText).join("");
  return "";
}

function normalizeParsedLocationType(value: string | null): SceneLocationType | null {
  const token = value?.trim().toUpperCase().replace(/\s/g, "");
  if (!token) return null;
  if (/^(EXT|外景|外\.?)(\/INT\.?|\/内景|\/内)?/.test(token)) {
    return token.includes("INT") || token.includes("内")
      ? SCENE_LOCATION_TYPE.EXT_INT
      : SCENE_LOCATION_TYPE.EXT;
  }
  if (/^(INT|内景|室内|内\.?)(\/EXT\.?|\/外景|\/外)?/.test(token)) {
    return token.includes("EXT") || token.includes("外")
      ? SCENE_LOCATION_TYPE.INT_EXT
      : SCENE_LOCATION_TYPE.INT;
  }
  return null;
}

function normalizeParsedTimeOfDay(value: string | null): SceneTimeOfDay | null {
  const token = value?.trim().toUpperCase();
  if (!token) return null;
  if (/^(夜|夜晚|NIGHT|NOCHE)$/.test(token)) return SCENE_TIME_OF_DAY.NIGHT;
  if (/^(午|正午|NOON)$/.test(token)) return SCENE_TIME_OF_DAY.NOON;
  if (/^(晨|黎明|DAWN|AMANECER)$/.test(token)) return SCENE_TIME_OF_DAY.DAWN;
  if (/^(暮|黄昏|DUSK|EVENING|ATARDECER)$/.test(token)) {
    return SCENE_TIME_OF_DAY.DUSK;
  }
  if (/^(连续|接续|CONTINUOUS|CONT\.)$/.test(token)) {
    return SCENE_TIME_OF_DAY.CONTINUOUS;
  }
  if (/^(稍后|LATER)$/.test(token)) return SCENE_TIME_OF_DAY.LATER;
  if (/^(片刻后|MOMENTS LATER|MOM\. LATER)$/.test(token)) {
    return SCENE_TIME_OF_DAY.MOMENTS_LATER;
  }
  if (/^(同时|SAME)$/.test(token)) return SCENE_TIME_OF_DAY.SAME;
  if (/^(日|白天|DAY|DIA|DÍA)$/.test(token)) return SCENE_TIME_OF_DAY.DAY;
  return null;
}

function parseExistingSceneHeading(heading: string): {
  locationType: SceneLocationType | null;
  locationName: string | null;
  timeOfDay: SceneTimeOfDay | null;
} {
  const raw = heading.trim();
  if (!raw) return { locationType: null, locationName: null, timeOfDay: null };

  const match = raw.match(
    /^(INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\/E|INT\.?|EXT\.?|内景|外景|室内|室外|内\s*\/\s*外|外\s*\/\s*内)\s+(.+?)(?:\s*[-–—]\s*([^\-–—]+))?$/iu,
  );
  if (!match) {
    return { locationType: null, locationName: raw, timeOfDay: null };
  }

  return {
    locationType: normalizeParsedLocationType(match[1] ?? null),
    locationName: (match[2] ?? "").trim() || null,
    timeOfDay: normalizeParsedTimeOfDay(match[3] ?? null),
  };
}

/** Production scene-heading chips with popover selectors (INT / location / time). */
export function SceneHeadingControls({
  element,
  locations,
  onCreateLocation,
}: SceneHeadingControlsProps) {
  const editor = useSlate();
  const scriptFormat = useScriptFormat();
  const isAsian = scriptFormat === "asian";
  const { dict } = useDictionary();
  const sh = dict.app.editor.sceneHeading;
  const locCopy = dict.app.editor.locationSelector;

  const [activeSelector, setActiveSelector] =
    useState<SceneHeadingSelectorStep | null>(null);
  const [locationQuery, setLocationQuery] = useState("");
  const [activeLocationIndex, setActiveLocationIndex] = useState(0);

  const locationTypeRef = useRef<HTMLButtonElement>(null);
  const locationRef = useRef<HTMLButtonElement>(null);
  const timeRef = useRef<HTMLButtonElement>(null);
  const locationPopoverRef = useRef<HTMLDivElement>(null);

  const path = useMemo(() => {
    try {
      return ReactEditor.findPath(editor, element);
    } catch {
      return null;
    }
  }, [editor, element]);

  const pathKeyStr = path ? path.join(",") : "";
  const sceneNumber = path ? sceneHeadingIndex(editor, path) : 1;

  const locationType = element.locationType ?? null;
  const locationId = element.locationId ?? null;
  const timeOfDay = element.timeOfDay ?? null;
  const parsedHeading = useMemo(
    () => parseExistingSceneHeading(nodeText(element)),
    [element],
  );
  const selectedLocationType =
    normalizeParsedLocationType(locationType) ?? parsedHeading.locationType;
  const selectedTimeOfDay =
    normalizeParsedTimeOfDay(timeOfDay) ?? parsedHeading.timeOfDay;
  const effectiveLocationType =
    selectedLocationType ?? DEFAULT_SCENE_LOCATION_TYPE;
  const effectiveTimeOfDay =
    selectedTimeOfDay ?? DEFAULT_SCENE_TIME_OF_DAY;
  const locationName =
    locationNameById(locations, locationId) ??
    parsedHeading.locationName;
  const locationOpen = activeSelector === "location";

  const locationTypeOptions = useMemo(
    () =>
      SCENE_LOCATION_TYPE_OPTIONS.map((value) => ({
        value,
        label: sh.locationTypeShort[value] ?? value,
        description: sh.locationType[value],
      })),
    [sh.locationType, sh.locationTypeShort],
  );

  const timeOptions = useMemo(
    () =>
      SCENE_TIME_OF_DAY_OPTIONS.map((value) => ({
        value,
        label: isAsian
          ? (sh.timeOfDayShort[value] ?? value)
          : (sh.timeOfDay[value] ?? value),
        description: isAsian ? sh.timeOfDay[value] : undefined,
      })),
    [isAsian, sh.timeOfDay, sh.timeOfDayShort],
  );

  const filteredLocations = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter((location) =>
      location.name.toLowerCase().includes(q),
    );
  }, [locationQuery, locations]);

  useEffect(() => {
    setActiveLocationIndex(0);
  }, [locationQuery, locationOpen]);

  const syncHeadingText = useCallback(
    (
      patch: Partial<{
        locationType: string | null;
        locationId: string | null;
        timeOfDay: string | null;
      }>,
    ) => {
      if (!path) return;
      const nextType =
        patch.locationType === undefined
          ? effectiveLocationType
          : patch.locationType;
      const nextLocationId =
        patch.locationId === undefined ? locationId : patch.locationId;
      const nextTime =
        patch.timeOfDay === undefined ? effectiveTimeOfDay : patch.timeOfDay;
      const nextLocationName =
        locationNameById(locations, nextLocationId) ??
        (!nextLocationId
          ? (parsedHeading.locationName ?? DEFAULT_SCENE_LOCATION_NAME)
          : null);
      const heading = formatSceneHeadingLine({
        locationType: nextType,
        locationName: nextLocationName,
        timeOfDay: nextTime,
      });

      Transforms.setNodes(
        editor,
        {
          ...(patch.locationType !== undefined
            ? { locationType: patch.locationType ?? undefined }
            : {}),
          ...(patch.locationId !== undefined
            ? { locationId: patch.locationId ?? undefined }
            : {}),
          ...(patch.timeOfDay !== undefined
            ? { timeOfDay: patch.timeOfDay ?? undefined }
            : {}),
          children: [{ text: heading }],
        },
        { at: path },
      );
    },
    [
      editor,
      effectiveLocationType,
      effectiveTimeOfDay,
      locationId,
      locations,
      parsedHeading.locationName,
      path,
    ],
  );

  const openSelector = useCallback((step: SceneHeadingSelectorStep) => {
    setActiveSelector(step);
    setLocationQuery("");
  }, []);

  const closeSelector = useCallback(() => {
    setActiveSelector(null);
    setLocationQuery("");
  }, []);

  const convertToAction = useCallback(() => {
    closeSelector();
    insertBlockAfter(editor, "action", { openSelector: false });
    ReactEditor.focus(editor);
  }, [closeSelector, editor]);

  const advanceSelector = useCallback(
    (current: SceneHeadingSelectorStep, shiftKey: boolean) => {
      if (isAsian) {
        if (shiftKey) {
          if (current === "locationType") openSelector("timeOfDay");
          else if (current === "timeOfDay") openSelector("location");
          else convertToAction();
          return;
        }
        if (current === "location") openSelector("timeOfDay");
        else if (current === "timeOfDay") openSelector("locationType");
        else convertToAction();
        return;
      }

      if (shiftKey) {
        if (current === "locationType") convertToAction();
        else if (current === "location") openSelector("locationType");
        else openSelector("location");
        return;
      }
      if (current === "locationType") openSelector("location");
      else if (current === "location") openSelector("timeOfDay");
      else convertToAction();
    },
    [convertToAction, isAsian, openSelector],
  );

  const applyLocationType = useCallback(
    (value: SceneLocationType) => {
      syncHeadingText({ locationType: value });
      if (isAsian) {
        closeSelector();
        convertToAction();
      } else {
        openSelector("location");
      }
    },
    [closeSelector, convertToAction, isAsian, openSelector, syncHeadingText],
  );

  const applyLocation = useCallback(
    (id: string) => {
      syncHeadingText({ locationId: id });
      openSelector("timeOfDay");
    },
    [openSelector, syncHeadingText],
  );

  const applyLocationByName = useCallback(
    (name: string, create: boolean) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const existing = locations.find(
        (location) => location.name.toLowerCase() === trimmed.toLowerCase(),
      );
      if (existing) {
        applyLocation(existing.id);
        return;
      }
      if (!create) return;
      const created = onCreateLocation(trimmed);
      if (created) applyLocation(created.id);
    },
    [applyLocation, locations, onCreateLocation],
  );

  const applyActiveLocation = useCallback(() => {
    const location = filteredLocations[activeLocationIndex];
    if (location) {
      applyLocation(location.id);
      return;
    }
    applyLocationByName(locationQuery, true);
  }, [
    activeLocationIndex,
    applyLocation,
    applyLocationByName,
    filteredLocations,
    locationQuery,
  ]);

  const applyTimeOfDay = useCallback(
    (value: SceneTimeOfDay) => {
      syncHeadingText({ timeOfDay: value });
      if (isAsian) openSelector("locationType");
      else convertToAction();
    },
    [convertToAction, isAsian, openSelector, syncHeadingText],
  );

  const onSceneHeadingEnter = useCallback(
    (event: React.KeyboardEvent) => {
      if (activeSelector !== null) return;
      event.preventDefault();
      event.stopPropagation();
      convertToAction();
    },
    [activeSelector, convertToAction],
  );

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ path?: string }>).detail;
      if (detail?.path !== pathKeyStr) return;
      openSelector(isAsian ? "location" : "locationType");
    };
    window.addEventListener("plate:scene_heading:open", onOpen);
    return () => window.removeEventListener("plate:scene_heading:open", onOpen);
  }, [isAsian, openSelector, pathKeyStr]);

  useEffect(() => {
    if (activeSelector !== "location") return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        !locationPopoverRef.current?.contains(event.target as Node) &&
        !locationRef.current?.contains(event.target as Node)
      ) {
        closeSelector();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [activeSelector, closeSelector]);

  useEffect(() => {
    if (activeSelector === "locationType") {
      locationTypeRef.current?.focus();
    } else if (activeSelector === "timeOfDay") {
      timeRef.current?.focus();
    }
  }, [activeSelector]);

  const locationChip = (
    <div className="relative inline-flex">
      <button
        ref={locationRef}
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => openSelector("location")}
        onKeyDown={(event) => {
          onSceneHeadingEnter(event);
          if (event.key === "Tab") {
            event.preventDefault();
            advanceSelector("location", event.shiftKey);
          }
        }}
        className={[
          locationName
            ? "inline rounded-xl pr-1 font-medium text-foreground transition-colors hover:bg-primary/5"
            : "inline min-w-[80px] rounded-xl bg-primary/5 pr-1 font-medium text-muted-foreground/50 transition-colors hover:bg-primary/10",
          isAsian ? "normal-case" : "uppercase",
        ].join(" ")}
      >
        {locationName ?? locCopy.placeholderName}
      </button>
      {locationOpen ? (
        <div
          ref={locationPopoverRef}
          onMouseDown={(event) => event.preventDefault()}
          className="absolute left-0 top-full z-50 mt-1 w-56 max-h-56 overflow-auto rounded-lg border border-border bg-popover p-1 shadow-md"
        >
          <input
            type="search"
            value={locationQuery}
            onChange={(event) => setLocationQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                closeSelector();
                locationRef.current?.focus();
                return;
              }
              if (event.key === "Tab") {
                event.preventDefault();
                advanceSelector("location", event.shiftKey);
                return;
              }
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActiveLocationIndex(
                  (index) => (index + 1) % Math.max(filteredLocations.length, 1),
                );
                return;
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveLocationIndex(
                  (index) =>
                    (index - 1 + Math.max(filteredLocations.length, 1)) %
                    Math.max(filteredLocations.length, 1),
                );
                return;
              }
              if (event.key === "Enter") {
                event.preventDefault();
                applyActiveLocation();
              }
            }}
            placeholder={locCopy.searchOrCreatePlaceholder}
            className="mb-1 w-full rounded-md border border-border bg-background px-2 py-1 text-xs outline-none"
            autoFocus
          />
          {filteredLocations.map((location, index) => (
            <button
              key={location.id}
              type="button"
              className={[
                "flex w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted",
                index === activeLocationIndex ? "bg-muted font-medium" : "",
              ].join(" ")}
              onMouseEnter={() => setActiveLocationIndex(index)}
              onMouseDown={(event) => {
                event.preventDefault();
                applyLocation(location.id);
              }}
            >
              {location.name}
            </button>
          ))}
          {locationQuery.trim() &&
          !filteredLocations.some(
            (location) =>
              location.name.toLowerCase() ===
              locationQuery.trim().toLowerCase(),
          ) ? (
            <button
              type="button"
              className="flex w-full rounded-md px-2 py-1.5 text-left text-sm text-primary hover:bg-muted"
              onMouseDown={(event) => {
                event.preventDefault();
                applyLocationByName(locationQuery, true);
              }}
            >
              {locCopy.createLabel.replace("{{name}}", locationQuery.trim())}
            </button>
          ) : null}
          {!filteredLocations.length && !locationQuery.trim() ? (
            <p className="px-2 py-1.5 text-xs text-muted-foreground">
              {locCopy.emptyHint}
            </p>
          ) : null}
          <p className="mt-1 border-t border-border/60 px-2 py-1.5 text-[10px] text-muted-foreground">
            Tab · {sh.selectorHints.location}
          </p>
        </div>
      ) : null}
    </div>
  );

  if (isAsian) {
    return (
      <div
        contentEditable={false}
        className="mb-1 flex flex-wrap items-center gap-1 font-bold"
        onKeyDown={onSceneHeadingEnter}
      >
        <span className="select-none">{sceneNumber}.</span>
        {locationChip}
        <ScreenplayChipSelect
          open={activeSelector === "timeOfDay"}
          onOpenChange={(open) =>
            open ? openSelector("timeOfDay") : closeSelector()
          }
          value={selectedTimeOfDay}
          placeholder={sh.dayNight}
          options={timeOptions}
          onSelect={applyTimeOfDay}
          onTab={(shiftKey) => advanceSelector("timeOfDay", shiftKey)}
          tabHintLabel={sh.selectorHints.timeOfDay}
          uppercase={false}
          buttonRef={timeRef}
          onKeyDown={onSceneHeadingEnter}
        />
        <span className="select-none text-muted-foreground">/</span>
        <ScreenplayChipSelect
          open={activeSelector === "locationType"}
          onOpenChange={(open) =>
            open ? openSelector("locationType") : closeSelector()
          }
          value={selectedLocationType}
          placeholder={sh.intExt}
          options={locationTypeOptions}
          onSelect={applyLocationType}
          onTab={(shiftKey) => advanceSelector("locationType", shiftKey)}
          tabHintLabel={sh.selectorHints.locationType}
          uppercase={false}
          buttonRef={locationTypeRef}
          onKeyDown={onSceneHeadingEnter}
        />
      </div>
    );
  }

  return (
    <div
      contentEditable={false}
      className="mb-1 flex flex-wrap items-center gap-1 uppercase"
      onKeyDown={onSceneHeadingEnter}
    >
      <ScreenplayChipSelect
        open={activeSelector === "locationType"}
        onOpenChange={(open) =>
          open ? openSelector("locationType") : closeSelector()
        }
        value={selectedLocationType}
        placeholder={DEFAULT_SCENE_LOCATION_TYPE}
        options={locationTypeOptions}
        onSelect={applyLocationType}
        onTab={(shiftKey) => advanceSelector("locationType", shiftKey)}
        tabHintLabel={sh.selectorHints.locationType}
        buttonRef={locationTypeRef}
        onKeyDown={onSceneHeadingEnter}
      />
      {locationChip}
      <span className="text-muted-foreground">-</span>
      <ScreenplayChipSelect
        open={activeSelector === "timeOfDay"}
        onOpenChange={(open) => (open ? openSelector("timeOfDay") : closeSelector())}
        value={selectedTimeOfDay}
        placeholder={DEFAULT_SCENE_TIME_OF_DAY}
        options={timeOptions}
        onSelect={applyTimeOfDay}
        onTab={(shiftKey) => advanceSelector("timeOfDay", shiftKey)}
        tabHintLabel={sh.selectorHints.timeOfDay}
        buttonRef={timeRef}
        onKeyDown={onSceneHeadingEnter}
      />
    </div>
  );
}
