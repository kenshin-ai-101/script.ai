"use client";

import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { motion } from "framer-motion";

const SLIDER_HEIGHT_REM = 1.75;
const TRACK_PADDING_REM = 0.125;
const SPRING = { type: "spring" as const, stiffness: 400, damping: 35, mass: 0.8 };

export type SegmentedItem<T extends string> = {
  value: T;
  label: string;
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
};

type ProjectAnimatedSegmentedControlProps<T extends string> = {
  items: SegmentedItem<T>[];
  value: T;
  onChange: (value: T) => void;
  fullWidth?: boolean;
  iconOnly?: boolean;
  activeShowLabel?: boolean;
  className?: string;
};

/** Production `ix` / `Ls` — sliding pill segmented control. */
export function ProjectAnimatedSegmentedControl<T extends string>({
  items,
  value,
  onChange,
  fullWidth = false,
  iconOnly = false,
  activeShowLabel = false,
  className = "",
}: ProjectAnimatedSegmentedControlProps<T>) {
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  const activeIndex = useMemo(
    () => items.findIndex((item) => item.value === value),
    [items, value],
  );

  const measure = useCallback(() => {
    if (activeIndex === -1 || !buttonsRef.current[activeIndex]) return;
    const el = buttonsRef.current[activeIndex]!;
    setIndicator((prev) =>
      prev.left === el.offsetLeft && prev.width === el.offsetWidth
        ? prev
        : { left: el.offsetLeft, width: el.offsetWidth },
    );
  }, [activeIndex]);

  useLayoutEffect(() => {
    measure();
    const timer = window.setTimeout(measure, 350);
    return () => window.clearTimeout(timer);
  }, [measure, items, value]);

  const trackHeightRem = SLIDER_HEIGHT_REM + 2 * TRACK_PADDING_REM;
  const showIndicator = activeIndex !== -1 && indicator.width > 0;

  return (
    <div
      className={[
        "relative rounded-2xl border border-border bg-accent",
        fullWidth ? "flex w-full" : "inline-flex",
        className,
      ].join(" ")}
      style={{
        padding: `${TRACK_PADDING_REM}rem`,
        height: `${trackHeightRem}rem`,
      }}
    >
      <style>{`
        .segment-btn {
          color: var(--btn-color);
          opacity: var(--btn-opacity);
        }
        .segment-btn:hover {
          opacity: var(--btn-hover-opacity);
        }
      `}</style>

      {showIndicator ? (
        <motion.div
          className="pointer-events-none absolute rounded-2xl bg-background"
          initial={false}
          animate={{
            left: indicator.left,
            width: indicator.width,
          }}
          transition={SPRING}
          style={{
            height: `${SLIDER_HEIGHT_REM}rem`,
            top: "50%",
            transform: "translateY(-50%)",
            boxShadow:
              "0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)",
          }}
        />
      ) : null}

      {items.map((item, index) => (
        <SegmentButton
          key={item.value}
          item={item}
          index={index}
          isActive={item.value === value}
          fullWidth={fullWidth}
          iconOnly={iconOnly}
          activeShowLabel={activeShowLabel}
          buttonsRef={buttonsRef}
          onChange={onChange}
        />
      ))}
    </div>
  );
}

function SegmentButton<T extends string>({
  item,
  index,
  isActive,
  fullWidth,
  iconOnly,
  activeShowLabel,
  buttonsRef,
  onChange,
}: {
  item: SegmentedItem<T>;
  index: number;
  isActive: boolean;
  fullWidth: boolean;
  iconOnly: boolean;
  activeShowLabel: boolean;
  buttonsRef: React.MutableRefObject<(HTMLButtonElement | null)[]>;
  onChange: (value: T) => void;
}) {
  const Icon = item.icon;
  const showLabel = !iconOnly || (activeShowLabel && isActive);

  return (
    <button
      ref={(el) => {
        buttonsRef.current[index] = el;
      }}
      type="button"
      onClick={() => onChange(item.value)}
      className={[
        "segment-btn relative z-10 flex h-7 cursor-pointer items-center justify-center gap-1.5 border-0 bg-transparent px-3 text-sm font-medium whitespace-nowrap transition-opacity duration-200",
        fullWidth ? "flex-1" : "",
      ].join(" ")}
      style={{
        ["--btn-color" as string]: isActive
          ? "var(--foreground)"
          : "var(--muted-foreground)",
        ["--btn-opacity" as string]: isActive ? "1" : "0.6",
        ["--btn-hover-opacity" as string]: "1",
      }}
    >
      {Icon ? (
        <Icon
          className="h-3.5 w-3.5 shrink-0"
          strokeWidth={isActive ? 2.25 : 1.75}
        />
      ) : null}
      {showLabel ? <span>{item.label}</span> : null}
    </button>
  );
}
