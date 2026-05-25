"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { CanvasPath } from "react-sketch-canvas";
import {
  ChevronLeft,
  ChevronRight,
  ListPlus,
  Pencil,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";

import { SHOT_ANGLE, SHOT_MOVEMENT, SHOT_SIZE } from "@laper/loro";
import type { LoroShot } from "@/lib/laper-loro";
import { formatStoryboardShotId } from "@/lib/storyboard-labels";
import {
  ShotPreviewCarousel,
  type ShotPreviewItem,
} from "@/components/app/project/storyboard/ShotPreviewCarousel";
import {
  ShotParamSelect,
  type ShotParamOption,
} from "@/components/app/project/storyboard/ShotParamSelect";
import { SketchPad } from "@/components/app/project/storyboard/SketchPad";
import { Button } from "@/components/ui/Button";

export type ShotFormValues = {
  size: string;
  angle: string;
  movement: string;
  lens: string;
  duration: string;
  description: string;
  storyboardImage: string;
  sketchPathsJson: string;
};

type StudioPanel = "sketch" | "params" | null;

type ShotEditLabels = {
  close: string;
  untitledScene: string;
  prevShot: string;
  nextShot: string;
  sketchBoard: string;
  technical: string;
  generateStoryboard: string;
  scriptSnippet: string;
  shotParams: string;
  insertBefore: string;
  insertAfter: string;
  promptPlaceholder: string;
  size: string;
  angle: string;
  movement: string;
  lens: string;
  shotSize: Record<string, string>;
  shotAngle: Record<string, string>;
  shotMovement: Record<string, string>;
  sketchPad: {
    pen: string;
    eraser: string;
    clear: string;
    undo: string;
    redo: string;
  };
};

type ShotEditSheetProps = {
  shot: LoroShot;
  sceneIndex: number;
  shotIndex: number;
  sceneSlug: string;
  sceneShots: LoroShot[];
  labels: ShotEditLabels;
  onClose: () => void;
  onPatch: (values: Partial<ShotFormValues>) => void | Promise<void>;
  onPrev?: () => void;
  onNext?: () => void;
  onInsertBefore?: () => void | Promise<void>;
  onInsertAfter?: () => void | Promise<void>;
  onOpenScript?: () => void;
  onGenerateStoryboard?: () => void;
  onSelectShotIndex?: (index: number) => void;
};

const SIZE_KEYS = Object.values(SHOT_SIZE);
const ANGLE_KEYS = Object.values(SHOT_ANGLE);
const MOVEMENT_KEYS = Object.values(SHOT_MOVEMENT);
const LENS_PRESETS = [
  "14mm",
  "24mm",
  "35mm",
  "50mm",
  "85mm",
  "135mm",
  "200mm",
] as const;

const PANEL_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

function parseSketchPaths(json?: string): CanvasPath[] {
  if (!json?.trim()) return [];
  try {
    const parsed = JSON.parse(json) as unknown;
    return Array.isArray(parsed) ? (parsed as CanvasPath[]) : [];
  } catch {
    return [];
  }
}

function StudioTag({
  children,
  mono = false,
}: {
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <span
      className={[
        "inline-flex shrink-0 items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground",
        mono ? "font-mono tabular-nums" : "",
      ].join(" ")}
    >
      {children}
    </span>
  );
}

function StudioIconButton({
  title,
  disabled,
  onClick,
  children,
}: {
  title: string;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function StudioCard({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={[
        "overflow-hidden rounded-2xl border border-border/60 bg-card shadow-xl",
        className,
      ].join(" ")}
      style={style}
    >
      {children}
    </div>
  );
}

function StudioPanelHeader({
  icon,
  title,
  onClose,
  closeLabel,
}: {
  icon: React.ReactNode;
  title: string;
  onClose: () => void;
  closeLabel: string;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2.5 border-b border-border/60 bg-muted/30 px-5 py-3">
      <span className="inline-flex shrink-0 items-center text-foreground">
        {icon}
      </span>
      <span className="text-sm font-semibold text-foreground">{title}</span>
      <div className="flex-1" />
      <button
        type="button"
        onClick={onClose}
        title={closeLabel}
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <X className="h-4 w-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}

/** Production Shot Studio — full-screen immersive editor. */
export function ShotEditSheet({
  shot,
  sceneIndex,
  shotIndex,
  sceneSlug,
  sceneShots,
  labels,
  onClose,
  onPatch,
  onPrev,
  onNext,
  onInsertBefore,
  onInsertAfter,
  onOpenScript,
  onGenerateStoryboard,
  onSelectShotIndex,
}: ShotEditSheetProps) {
  const [panel, setPanel] = useState<StudioPanel>(null);
  const [size, setSize] = useState(shot.size ?? "");
  const [angle, setAngle] = useState(shot.angle ?? "");
  const [movement, setMovement] = useState(shot.movement ?? "");
  const [lens, setLens] = useState(shot.lens ?? "");
  const [description, setDescription] = useState(shot.description ?? "");
  const [sketchPaths, setSketchPaths] = useState<CanvasPath[]>(() =>
    parseSketchPaths(shot.sketchPathsJson),
  );

  const composingRef = useRef(false);
  const descriptionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedDescriptionRef = useRef(shot.description ?? "");

  useEffect(() => {
    setPanel(null);
    setSize(shot.size ?? "");
    setAngle(shot.angle ?? "");
    setMovement(shot.movement ?? "");
    setLens(shot.lens ?? "");
    setDescription(shot.description ?? "");
    setSketchPaths(parseSketchPaths(shot.sketchPathsJson));
    lastSavedDescriptionRef.current = shot.description ?? "";
  }, [shot.id, shot]);

  const sceneNumber = String(sceneIndex + 1).padStart(2, "0");
  const shotCounter = `${shotIndex + 1} / ${Math.max(sceneShots.length, 1)}`;
  const slug = sceneSlug.trim() || labels.untitledScene;

  const previewItems = useMemo<ShotPreviewItem[]>(
    () =>
      sceneShots.map((entry, index) => ({
        shot: entry,
        index,
        label: `#${index + 1}`,
      })),
    [sceneShots],
  );

  const sizeOptions = useMemo<ShotParamOption[]>(
    () =>
      SIZE_KEYS.map((key) => ({
        value: key,
        label: labels.shotSize[key] ?? key,
      })),
    [labels.shotSize],
  );

  const angleOptions = useMemo<ShotParamOption[]>(
    () =>
      ANGLE_KEYS.map((key) => ({
        value: key,
        label: labels.shotAngle[key] ?? key,
      })),
    [labels.shotAngle],
  );

  const movementOptions = useMemo<ShotParamOption[]>(
    () =>
      MOVEMENT_KEYS.map((key) => ({
        value: key,
        label: labels.shotMovement[key] ?? key,
      })),
    [labels.shotMovement],
  );

  const lensOptions = useMemo<ShotParamOption[]>(
    () => LENS_PRESETS.map((value) => ({ value, label: value })),
    [],
  );

  const patchField = useCallback(
    (partial: Partial<ShotFormValues>) => {
      void onPatch(partial);
    },
    [onPatch],
  );

  const flushDescription = useCallback(
    (next: string) => {
      if (descriptionTimerRef.current) {
        clearTimeout(descriptionTimerRef.current);
        descriptionTimerRef.current = null;
      }
      if (next === lastSavedDescriptionRef.current) return;
      lastSavedDescriptionRef.current = next;
      patchField({ description: next });
    },
    [patchField],
  );

  const scheduleDescription = useCallback(
    (next: string) => {
      if (descriptionTimerRef.current) {
        clearTimeout(descriptionTimerRef.current);
      }
      descriptionTimerRef.current = setTimeout(() => {
        flushDescription(next);
      }, 250);
    },
    [flushDescription],
  );

  useEffect(
    () => () => {
      if (descriptionTimerRef.current) {
        clearTimeout(descriptionTimerRef.current);
      }
    },
    [],
  );

  const handleDescriptionChange = (value: string) => {
    setDescription(value);
    if (!composingRef.current) scheduleDescription(value);
  };

  const handleSketchStroke = useCallback(
    (paths: CanvasPath[]) => {
      setSketchPaths(paths);
      patchField({
        sketchPathsJson: paths.length > 0 ? JSON.stringify(paths) : "",
      });
    },
    [patchField],
  );

  const handleParamChange = (
    field: "size" | "angle" | "movement" | "lens",
    value: string,
  ) => {
    if (field === "size") setSize(value);
    if (field === "angle") setAngle(value);
    if (field === "movement") setMovement(value);
    if (field === "lens") setLens(value);
    patchField({ [field]: value });
  };

  const togglePanel = (next: StudioPanel) => {
    setPanel((current) => (current === next ? null : next));
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (event.key === "Escape") {
        if (panel) {
          setPanel(null);
          return;
        }
        onClose();
        return;
      }
      if (event.key === "ArrowLeft" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        onPrev?.();
      }
      if (event.key === "ArrowRight" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        onNext?.();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [panel, onClose, onPrev, onNext]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[2000] flex flex-col overflow-hidden bg-background"
      role="dialog"
      aria-modal
      aria-label={formatStoryboardShotId(sceneIndex, shotIndex)}
    >
      <header className="flex shrink-0 items-center border-b border-border/60 bg-background px-6 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <StudioTag mono>SCENE {sceneNumber}</StudioTag>
          <h2
            className="truncate font-mono text-base font-semibold tracking-wide text-foreground"
            title={slug}
          >
            {slug}
          </h2>
          <StudioTag mono>
            SHOT {String(shotIndex + 1).padStart(2, "0")}
          </StudioTag>
          <StudioTag mono>{shotCounter}</StudioTag>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <StudioIconButton
            title={labels.insertBefore}
            onClick={() => void onInsertBefore?.()}
          >
            <ListPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </StudioIconButton>
          <StudioIconButton
            title={labels.prevShot}
            disabled={shotIndex <= 0}
            onClick={onPrev}
          >
            <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </StudioIconButton>
          <StudioIconButton
            title={labels.nextShot}
            disabled={shotIndex >= sceneShots.length - 1}
            onClick={onNext}
          >
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </StudioIconButton>
          <StudioIconButton
            title={labels.insertAfter}
            onClick={() => void onInsertAfter?.()}
          >
            <ListPlus className="h-[18px] w-[18px] rotate-180" strokeWidth={1.75} />
          </StudioIconButton>
        </div>

        <div className="flex flex-1 justify-end pl-4">
          <StudioIconButton title={labels.close} onClick={onClose}>
            <X className="h-[18px] w-[18px]" strokeWidth={2} />
          </StudioIconButton>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted/20">
        <div className="flex min-h-0 flex-1 p-5">
          <div
            className="relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-3xl border border-border/50 shadow-xl"
            style={{
              background:
                "linear-gradient(135deg, #0f2a1f 0%, #1a4a35 55%, #0f2a1f 100%)",
            }}
          >
            <ShotPreviewCarousel
              items={previewItems}
              activeIndex={shotIndex}
              onIndexChange={(index) => onSelectShotIndex?.(index)}
            />
          </div>
        </div>

        <div className="relative z-20 -mt-10 flex shrink-0 justify-center px-6 pb-6">
          <div
            className="pointer-events-none absolute bottom-full left-0 right-0 z-30 mb-3 flex justify-center px-6"
            aria-hidden={!panel}
          >
            <div
              className="pointer-events-auto w-full"
              style={{ maxWidth: 760 }}
            >
              <AnimatePresence mode="wait">
                {panel === "sketch" ? (
                  <motion.div
                    key="sketch"
                    initial={{ y: 16, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 16, opacity: 0 }}
                    transition={PANEL_SPRING}
                  >
                    <StudioCard
                      className="flex flex-col"
                      style={{ height: 460 }}
                    >
                      <StudioPanelHeader
                        icon={
                          <Pencil className="h-[18px] w-[18px]" strokeWidth={1.75} />
                        }
                        title={labels.sketchBoard}
                        onClose={() => setPanel(null)}
                        closeLabel={labels.close}
                      />
                      <div className="flex min-h-0 flex-1 p-3">
                        <SketchPad
                          key={shot.id}
                          fill
                          stageFrame
                          stageRatio={16 / 9}
                          initialPaths={sketchPaths}
                          onStroke={handleSketchStroke}
                          labels={labels.sketchPad}
                        />
                      </div>
                    </StudioCard>
                  </motion.div>
                ) : null}

                {panel === "params" ? (
                  <motion.div
                    key="params"
                    initial={{ y: 16, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 16, opacity: 0 }}
                    transition={PANEL_SPRING}
                  >
                    <StudioCard
                      className="flex max-h-[460px] flex-col"
                    >
                      <StudioPanelHeader
                        icon={
                          <SlidersHorizontal
                            className="h-[18px] w-[18px]"
                            strokeWidth={1.75}
                          />
                        }
                        title={labels.shotParams}
                        onClose={() => setPanel(null)}
                        closeLabel={labels.close}
                      />
                      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                        <div className="flex flex-col gap-6">
                          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            {labels.technical}
                          </p>
                          <div className="grid grid-cols-2 gap-4">
                            <ShotParamSelect
                              label={labels.size}
                              value={size}
                              displayValue={
                                sizeOptions.find((o) => o.value === size)?.label
                              }
                              options={sizeOptions}
                              onSelect={(value) =>
                                handleParamChange("size", value)
                              }
                            />
                            <ShotParamSelect
                              label={labels.angle}
                              value={angle}
                              displayValue={
                                angleOptions.find((o) => o.value === angle)
                                  ?.label
                              }
                              options={angleOptions}
                              onSelect={(value) =>
                                handleParamChange("angle", value)
                              }
                            />
                            <ShotParamSelect
                              label={labels.movement}
                              value={movement}
                              displayValue={
                                movementOptions.find((o) => o.value === movement)
                                  ?.label
                              }
                              options={movementOptions}
                              onSelect={(value) =>
                                handleParamChange("movement", value)
                              }
                            />
                            <ShotParamSelect
                              label={labels.lens}
                              value={lens}
                              displayValue={lens}
                              options={lensOptions}
                              onSelect={(value) =>
                                handleParamChange("lens", value)
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </StudioCard>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>

          <div className="w-full" style={{ maxWidth: 760 }}>
            <StudioCard>
              <textarea
                value={description}
                onChange={(event) =>
                  handleDescriptionChange(event.target.value)
                }
                onCompositionStart={() => {
                  composingRef.current = true;
                }}
                onCompositionEnd={(event) => {
                  composingRef.current = false;
                  handleDescriptionChange(event.currentTarget.value);
                }}
                onBlur={() => flushDescription(description)}
                placeholder={labels.promptPlaceholder}
                rows={3}
                className="w-full resize-none border-0 bg-transparent px-5 pb-2 pt-4 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-0"
              />
              <div className="flex items-center gap-2 border-t border-border/40 bg-muted/10 px-3 py-2">
                <Button
                  variant="secondary"
                  size="small"
                  onClick={() => togglePanel("sketch")}
                >
                  <Pencil className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                  <span>{labels.sketchBoard}</span>
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={() => togglePanel("params")}
                >
                  <SlidersHorizontal
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={2.5}
                  />
                  <span>{labels.shotParams}</span>
                </Button>
                <div className="flex-1" />
                <Button
                  variant="secondary"
                  size="small"
                  onClick={onOpenScript}
                >
                  <ScrollText className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                  <span>{labels.scriptSnippet}</span>
                </Button>
                <Button
                  variant="prismatic"
                  size="small"
                  className="font-semibold"
                  onClick={onGenerateStoryboard}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                  <span>{labels.generateStoryboard}</span>
                </Button>
              </div>
            </StudioCard>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
