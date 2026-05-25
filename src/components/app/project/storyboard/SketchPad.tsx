"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  Eraser,
  PenLine,
  Redo2,
  Trash2,
  Undo2,
} from "lucide-react";
import { ReactSketchCanvas, type CanvasPath } from "react-sketch-canvas";

export type SketchPadHandle = {
  exportImage: () => Promise<string> | undefined;
  exportPaths: () => Promise<CanvasPath[] | undefined> | undefined;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  isEmpty: () => Promise<boolean>;
};

type SketchPadProps = {
  width?: string;
  height?: string;
  fill?: boolean;
  stageFrame?: boolean;
  stageRatio?: number;
  className?: string;
  readOnly?: boolean;
  showToolbar?: boolean;
  canvasColor?: string;
  initialPaths?: CanvasPath[];
  onStroke?: (paths: CanvasPath[]) => void;
  labels: {
    pen: string;
    eraser: string;
    clear: string;
    undo: string;
    redo: string;
  };
};

function ToolbarIconButton({
  active,
  onClick,
  title,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={[
        "relative flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150 active:scale-95 xl:h-10 xl:w-10",
        active
          ? "shadow-sm hover:brightness-110"
          : "border border-[#e4e8e6] bg-white hover:bg-[#f5f7f6]",
      ].join(" ")}
      style={active ? { backgroundColor: "#1a4a35" } : undefined}
    >
      <span className={active ? "text-white" : "text-[#6b7280]"}>
        {children}
      </span>
    </button>
  );
}

function GhostIconButton({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6b7280] transition-colors hover:bg-[#f5f7f6] xl:h-10 xl:w-10"
    >
      {children}
    </button>
  );
}

/** Production SketchPad — react-sketch-canvas with framed storyboard stage. */
export const SketchPad = forwardRef<SketchPadHandle, SketchPadProps>(
  function SketchPad(
    {
      width = "100%",
      height = "300px",
      fill = false,
      stageFrame = false,
      stageRatio = 16 / 9,
      className,
      readOnly = false,
      showToolbar = true,
      canvasColor = "#fcfdfc",
      initialPaths,
      onStroke,
      labels,
    },
    ref,
  ) {
    const canvasRef = useRef<ComponentRef<typeof ReactSketchCanvas>>(null);
    const [eraserMode, setEraserMode] = useState(false);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.clearCanvas();
      if (Array.isArray(initialPaths) && initialPaths.length > 0) {
        void canvas.loadPaths(initialPaths);
      }
    }, [initialPaths]);

    const setPenMode = useCallback(() => {
      setEraserMode(false);
      canvasRef.current?.eraseMode(false);
    }, []);

    const setEraser = useCallback(() => {
      setEraserMode(true);
      canvasRef.current?.eraseMode(true);
    }, []);

    const emitPaths = useCallback(async () => {
      if (!onStroke) return;
      const paths = await canvasRef.current?.exportPaths();
      onStroke(paths ?? []);
    }, [onStroke]);

    const handleUndo = useCallback(async () => {
      canvasRef.current?.undo();
      await emitPaths();
    }, [emitPaths]);

    const handleRedo = useCallback(async () => {
      canvasRef.current?.redo();
      await emitPaths();
    }, [emitPaths]);

    const handleClear = useCallback(() => {
      canvasRef.current?.clearCanvas();
      onStroke?.([]);
    }, [onStroke]);

    useImperativeHandle(
      ref,
      () => ({
        exportImage: () => canvasRef.current?.exportImage("png"),
        exportPaths: () => canvasRef.current?.exportPaths(),
        clear: handleClear,
        undo: handleUndo,
        redo: handleRedo,
        isEmpty: async () => {
          const paths = await canvasRef.current?.exportPaths();
          return !paths || paths.length === 0;
        },
      }),
      [handleClear, handleRedo, handleUndo],
    );

    const canvas = (
      <ReactSketchCanvas
        ref={canvasRef}
        width="100%"
        height="100%"
        strokeColor="#171a19"
        strokeWidth={3}
        eraserWidth={16}
        canvasColor={canvasColor}
        onStroke={emitPaths}
        style={{ border: "none", borderRadius: 0 }}
        svgStyle={{ borderRadius: 0 }}
      />
    );

    return (
      <div
        className={[
          "flex flex-col gap-2",
          fill ? "h-full min-h-0" : "",
          className ?? "",
        ].join(" ")}
      >
        {showToolbar && !readOnly ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <ToolbarIconButton
                active={!eraserMode}
                onClick={setPenMode}
                title={labels.pen}
              >
                <PenLine className="h-4 w-4" strokeWidth={1.75} />
              </ToolbarIconButton>
              <ToolbarIconButton
                active={eraserMode}
                onClick={setEraser}
                title={labels.eraser}
              >
                <Eraser className="h-4 w-4" strokeWidth={1.75} />
              </ToolbarIconButton>
              <ToolbarIconButton onClick={handleClear} title={labels.clear}>
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </ToolbarIconButton>
            </div>
            <div className="flex-1" />
            <div className="flex items-center gap-1">
              <GhostIconButton
                onClick={() => void handleUndo()}
                title={labels.undo}
              >
                <Undo2 className="h-4 w-4" strokeWidth={1.75} />
              </GhostIconButton>
              <GhostIconButton
                onClick={() => void handleRedo()}
                title={labels.redo}
              >
                <Redo2 className="h-4 w-4" strokeWidth={1.75} />
              </GhostIconButton>
            </div>
          </div>
        ) : null}

        {stageFrame ? (
          <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#f3f4f6_0%,#fcfdfc_50%,#f3f4f6_100%)] p-4">
            <div
              className="relative max-h-full max-w-full"
              style={{ aspectRatio: stageRatio, width: "auto", height: "100%" }}
            >
              <div
                className="absolute inset-0 overflow-hidden rounded-xl border border-[#e4e8e6] shadow-md"
                style={{ background: canvasColor }}
              >
                {canvas}
              </div>
              <div className="pointer-events-none absolute inset-0 rounded-xl border-2 border-dashed border-[#1a4a35]/35" />
              <div className="pointer-events-none absolute -left-1 -top-1 h-4 w-4 rounded-tl-md border-l-2 border-t-2 border-[#1a4a35]" />
              <div className="pointer-events-none absolute -right-1 -top-1 h-4 w-4 rounded-tr-md border-r-2 border-t-2 border-[#1a4a35]" />
              <div className="pointer-events-none absolute -bottom-1 -left-1 h-4 w-4 rounded-bl-md border-b-2 border-l-2 border-[#1a4a35]" />
              <div className="pointer-events-none absolute -right-1 -bottom-1 h-4 w-4 rounded-br-md border-b-2 border-r-2 border-[#1a4a35]" />
            </div>
          </div>
        ) : (
          <div
            className={[
              "overflow-hidden rounded-xl border border-[#e4e8e6]",
              fill ? "min-h-0 flex-1" : "",
            ].join(" ")}
            style={fill ? { width } : { width, height }}
          >
            {canvas}
          </div>
        )}
      </div>
    );
  },
);
