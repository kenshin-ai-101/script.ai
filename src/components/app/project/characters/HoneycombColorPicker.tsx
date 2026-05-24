"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { useDictionary } from "@/i18n/dictionary-context";
import {
  ENTITY_THEME_COLORS,
  buildHoneycombPositions,
  findThemeColorByHex,
  honeycombBreatheStyle,
  honeycombColorGlow,
  honeycombConicGradient,
  honeycombLensSize,
} from "@/lib/entity-theme-colors";
import { normalizeCharacterColor } from "@/lib/character-entity";

const KEYFRAMES_ID = "honeycomb-color-picker-keyframes";

type HoneycombColorPickerProps = {
  value: string;
  onChange: (color: string) => void;
  disabled?: boolean;
};

type PositionedColor = (typeof ENTITY_THEME_COLORS)[number] & {
  position: { x: number; y: number; ring: number };
};

function ensureKeyframes() {
  if (typeof document === "undefined") return;
  if (document.getElementById(KEYFRAMES_ID)) return;
  const style = document.createElement("style");
  style.id = KEYFRAMES_ID;
  style.textContent = `
    @keyframes honeycomb-breathe {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(var(--breathe-min, 0.95)); }
    }
    @keyframes honeycomb-lens-expand {
      0% { transform: scale(0.1) rotate(0deg); opacity: 0; }
      60% { transform: scale(1.05) rotate(360deg); opacity: 1; }
      100% { transform: scale(1) rotate(360deg); opacity: 1; }
    }
    @keyframes honeycomb-color-appear {
      0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
      60% { transform: translate(-50%, -50%) scale(1.15); opacity: 1; }
      100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
    }
  `;
  document.head.appendChild(style);
}

const ColorCircle = memo(function ColorCircle({
  color,
  position,
  isSelected,
  onClick,
  disabled,
  ring,
  appearDelay,
  label,
}: {
  color: (typeof ENTITY_THEME_COLORS)[number];
  position: { x: number; y: number; ring: number };
  isSelected: boolean;
  onClick: (hex: string) => void;
  disabled?: boolean;
  ring: number;
  appearDelay: number;
  label: string;
}) {
  const [hovered, setHovered] = useState(false);
  const zIndex = hovered ? 100 : 50 - ring;
  const breathe = honeycombBreatheStyle(color.hex);

  const wrapperStyle = useMemo(
    () => ({
      left: `calc(50% + ${position.x}px)`,
      top: `calc(50% + ${position.y}px)`,
      animation: `honeycomb-color-appear 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) ${appearDelay}s both`,
      zIndex,
    }),
    [appearDelay, position.x, position.y, zIndex],
  );

  const breatheStyle = useMemo(
    () =>
      ({
        animation: `honeycomb-breathe ${breathe.duration}s ease-in-out ${breathe.delay}s infinite`,
        "--breathe-min": breathe.minScale,
        animationPlayState: hovered ? "paused" : "running",
        width: 52,
        height: 52,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transformOrigin: "center center",
      }) as React.CSSProperties,
    [breathe.delay, breathe.duration, breathe.minScale, hovered],
  );

  const dotStyle = useMemo(
    () => ({
      width: hovered ? 52 : 40,
      height: hovered ? 52 : 40,
      backgroundColor: color.hex,
      boxShadow: honeycombColorGlow(color.hex),
    }),
    [color.hex, hovered],
  );

  return (
    <button
      type="button"
      className="absolute border-0 bg-transparent p-0 will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      style={wrapperStyle}
      onMouseEnter={() => !disabled && setHovered(true)}
      onMouseLeave={() => !disabled && setHovered(false)}
      onClick={() => !disabled && onClick(color.hex)}
      aria-label={label}
      disabled={disabled}
    >
      <div
        className="will-change-transform motion-reduce:!animate-none"
        style={breatheStyle}
      >
        <div
          className={[
            "relative flex cursor-pointer items-center justify-center rounded-full",
            "transition-[width,height,box-shadow,opacity] duration-300 ease-out",
            disabled ? "cursor-not-allowed opacity-50" : "",
          ].join(" ")}
          style={dotStyle}
        >
          {isSelected ? (
            <div
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                boxShadow: `
                  0 0 0 2px var(--background),
                  0 0 8px 4px color-mix(in srgb, var(--foreground) 30%, transparent),
                  0 0 16px 6px color-mix(in srgb, var(--foreground) 15%, transparent)
                `,
              }}
            />
          ) : null}
        </div>
      </div>
    </button>
  );
});

/** Production honeycomb theme color picker (laper.ai `HoneycombColorPicker`). */
export function HoneycombColorPicker({
  value,
  onChange,
  disabled = false,
}: HoneycombColorPickerProps) {
  const { dict } = useDictionary();
  const colorLabels = dict.common.colors;
  const selected = normalizeCharacterColor(value);

  const [open, setOpen] = useState(false);
  const [lensVisible, setLensVisible] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const positions = useMemo(
    () => buildHoneycombPositions(ENTITY_THEME_COLORS.length),
    [],
  );
  const lensSize = useMemo(() => honeycombLensSize(positions), [positions]);
  const conicGradient = useMemo(() => honeycombConicGradient(), []);
  const colorsWithPositions = useMemo<PositionedColor[]>(
    () =>
      ENTITY_THEME_COLORS.map((color, index) => ({
        ...color,
        position: positions[index]!,
      })),
    [positions],
  );

  const colorName = useMemo(() => {
    const entry = findThemeColorByHex(selected);
    if (entry) {
      const label = colorLabels[entry.i18nKey as keyof typeof colorLabels];
      if (label && typeof label === "object" && "name" in label) {
        return label.name;
      }
    }
    return colorLabels.custom;
  }, [colorLabels, selected]);

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const margin = 16;
    let x = rect.left;
    let y = rect.bottom + 8;
    if (x + lensSize > window.innerWidth - margin) {
      x = window.innerWidth - lensSize - margin;
    }
    if (x < margin) x = margin;
    if (y + lensSize > window.innerHeight - margin) {
      y = rect.top - lensSize - 8;
    }
    if (y < margin) y = margin;
    setPopoverPos({ x, y });
  }, [lensSize]);

  useEffect(() => {
    ensureKeyframes();
  }, []);

  useLayoutEffect(() => {
    if (open) {
      updatePopoverPosition();
      setLensVisible(true);
    } else {
      setLensVisible(false);
      setPopoverPos(null);
    }
  }, [open, updatePopoverPosition]);

  useEffect(() => {
    if (!open) return;
    const onLayout = () => updatePopoverPosition();
    window.addEventListener("resize", onLayout);
    window.addEventListener("scroll", onLayout, true);
    return () => {
      window.removeEventListener("resize", onLayout);
      window.removeEventListener("scroll", onLayout, true);
    };
  }, [open, updatePopoverPosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const handleSelect = useCallback(
    (hex: string) => {
      onChange(hex);
      setOpen(false);
    },
    [onChange],
  );

  const getLabel = useCallback(
    (i18nKey: string) => {
      const entry = colorLabels[i18nKey as keyof typeof colorLabels];
      if (entry && typeof entry === "object" && "name" in entry) {
        return entry.name;
      }
      return i18nKey;
    },
    [colorLabels],
  );

  const popoverStyle = useMemo(
    () => ({
      position: "fixed" as const,
      left: popoverPos?.x ?? 0,
      top: popoverPos?.y ?? 0,
      zIndex: 9999,
    }),
    [popoverPos],
  );

  const lensStyle = useMemo(
    () => ({
      width: `${lensSize}px`,
      height: `${lensSize}px`,
      boxShadow: "var(--shadow-lg)",
      animation: lensVisible
        ? "honeycomb-lens-expand 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both"
        : "none",
    }),
    [lensSize, lensVisible],
  );

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => !disabled && setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        disabled={disabled}
        className={[
          "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full",
          "border border-border bg-background px-5 shadow-sm",
          "transition-[background-color,border-color,box-shadow,transform] duration-200",
          "hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          disabled ? "cursor-not-allowed opacity-50" : "",
        ].join(" ")}
      >
        <div
          className="h-5 w-5 shrink-0 rounded-full shadow-sm"
          style={{ backgroundColor: selected }}
        />
        <span className="text-sm font-medium text-foreground">{colorName}</span>
      </button>

      {open && popoverPos && typeof document !== "undefined"
        ? createPortal(
            <div ref={popoverRef} style={popoverStyle}>
              <div
                className="relative rounded-full bg-black backdrop-blur-xl will-change-transform"
                style={lensStyle}
              >
                <div
                  className="pointer-events-none absolute -inset-1 rounded-full opacity-70"
                  style={{
                    background: conicGradient,
                    WebkitMask:
                      "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                    WebkitMaskComposite: "xor",
                    mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                    maskComposite: "exclude",
                    padding: "4px",
                  }}
                />
                <div className="relative h-full w-full">
                  {[...colorsWithPositions]
                    .sort((a, b) => b.position.ring - a.position.ring)
                    .map((color) => (
                      <ColorCircle
                        key={color.hex}
                        color={color}
                        position={color.position}
                        isSelected={color.hex.toLowerCase() === selected.toLowerCase()}
                        onClick={handleSelect}
                        disabled={disabled}
                        ring={color.position.ring}
                        appearDelay={0.5 + 0.025 * color.position.ring}
                        label={getLabel(color.i18nKey)}
                      />
                    ))}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
