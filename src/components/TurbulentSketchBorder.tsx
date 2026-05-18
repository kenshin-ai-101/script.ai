"use client";

import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

function colorWithAlpha(color: string, alpha: number): string {
  if (!color) return `rgba(0,0,0,${alpha})`;
  let hex = color.replace("#", "");
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const num = parseInt(hex, 16);
  if (Number.isNaN(num)) return color;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

type TurbulentSketchBorderProps = {
  children: ReactNode;
  color?: string;
  speed?: number;
  chaos?: number;
  thickness?: number;
  className?: string;
  style?: CSSProperties;
  isActive?: boolean;
};

/** Animated hand-drawn border via SVG feTurbulence displacement (matches laper.ai). */
export function TurbulentSketchBorder({
  children,
  color = "var(--ring)",
  speed = 1,
  chaos = 0.5,
  thickness = 3,
  className = "",
  style,
  isActive = true,
}: TurbulentSketchBorderProps) {
  const filterId = `turbulent-displace-${useId().replace(/[:]/g, "")}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const primaryBorderRef = useRef<HTMLDivElement>(null);

  const syncFilter = () => {
    const svg = svgRef.current;
    const root = rootRef.current;
    if (!svg || !root || !isActive) return;

    if (primaryBorderRef.current) {
      primaryBorderRef.current.style.filter = `url(#${filterId})`;
    }

    const width = Math.max(1, Math.round(root.clientWidth || root.getBoundingClientRect().width));
    const height = Math.max(1, Math.round(root.clientHeight || root.getBoundingClientRect().height));

    const dyAnims = Array.from(svg.querySelectorAll('feOffset > animate[attributeName="dy"]'));
    if (dyAnims.length >= 2) {
      dyAnims[0].setAttribute("values", `${height}; 0`);
      dyAnims[1].setAttribute("values", `0; -${height}`);
    }

    const dxAnims = Array.from(svg.querySelectorAll('feOffset > animate[attributeName="dx"]'));
    if (dxAnims.length >= 2) {
      dxAnims[0].setAttribute("values", `${width}; 0`);
      dxAnims[1].setAttribute("values", `0; -${width}`);
    }

    const duration = Math.max(0.001, 6 / (speed || 1));
    [...dyAnims, ...dxAnims].forEach((node) => node.setAttribute("dur", `${duration}s`));

    const displacement = svg.querySelector("feDisplacementMap");
    displacement?.setAttribute("scale", String(20 * (chaos || 1)));

    const filterEl = svg.querySelector(`#${CSS.escape(filterId)}`);
    if (filterEl) {
      filterEl.setAttribute("x", "-200%");
      filterEl.setAttribute("y", "-200%");
      filterEl.setAttribute("width", "500%");
      filterEl.setAttribute("height", "500%");
    }

    requestAnimationFrame(() => {
      [...dyAnims, ...dxAnims].forEach((node) => {
        if (typeof (node as SVGAnimateElement).beginElement === "function") {
          try {
            (node as SVGAnimateElement).beginElement();
          } catch {
            /* ignore */
          }
        }
      });
    });
  };

  useEffect(() => {
    syncFilter();
  }, [speed, chaos, isActive, filterId]);

  useLayoutEffect(() => {
    if (!rootRef.current) return;
    const observer = new ResizeObserver(() => syncFilter());
    observer.observe(rootRef.current);
    syncFilter();
    return () => observer.disconnect();
  }, [filterId, isActive]);

  const radius = style?.borderRadius ?? "12px";
  const shellRadius = { borderRadius: radius };

  if (!isActive) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const primaryLayer: CSSProperties = {
    ...shellRadius,
    borderWidth: thickness,
    borderStyle: "solid",
    borderColor: color,
    willChange: "filter",
    transform: "translateZ(0)",
  };

  const shadowLayer: CSSProperties = {
    ...shellRadius,
    borderWidth: thickness,
    borderStyle: "solid",
    borderColor: colorWithAlpha(color, 0.4),
    filter: `blur(${0.5 + 0.25 * thickness}px)`,
    opacity: 0.6,
    willChange: "filter, opacity",
    transform: "translateZ(0)",
  };

  const glowLayer: CSSProperties = {
    ...shellRadius,
    borderWidth: thickness,
    borderStyle: "solid",
    borderColor: color,
    filter: `blur(${2 + 0.5 * thickness}px)`,
    opacity: 0.3,
    willChange: "filter, opacity",
    transform: "translateZ(0)",
  };

  const ambientLayer: CSSProperties = {
    ...shellRadius,
    transform: "scale(1.05) translateZ(0)",
    filter: "blur(24px)",
    opacity: 0.2,
    zIndex: -1,
    background: `linear-gradient(-30deg, ${colorWithAlpha(color, 0.6)}, transparent, ${colorWithAlpha(color, 0.8)})`,
    willChange: "filter, opacity, transform",
  };

  return (
    <div ref={rootRef} className={className} style={{ ...style, position: "relative" }}>
      <svg
        ref={svgRef}
        className="pointer-events-none fixed -left-[10000px] -top-[10000px] h-[10px] w-[10px] opacity-[0.001]"
        aria-hidden
        focusable="false"
      >
        <defs>
          <filter
            id={filterId}
            colorInterpolationFilters="sRGB"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
          >
            <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves={10} result="noise1" seed="1" />
            <feOffset in="noise1" dx="0" dy="0" result="offsetNoise1">
              <animate attributeName="dy" values="700; 0" dur="6s" repeatCount="indefinite" calcMode="linear" />
            </feOffset>
            <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves={10} result="noise2" seed="1" />
            <feOffset in="noise2" dx="0" dy="0" result="offsetNoise2">
              <animate attributeName="dy" values="0; -700" dur="6s" repeatCount="indefinite" calcMode="linear" />
            </feOffset>
            <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves={10} result="noise3" seed="2" />
            <feOffset in="noise3" dx="0" dy="0" result="offsetNoise3">
              <animate attributeName="dx" values="490; 0" dur="6s" repeatCount="indefinite" calcMode="linear" />
            </feOffset>
            <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves={10} result="noise4" seed="2" />
            <feOffset in="noise4" dx="0" dy="0" result="offsetNoise4">
              <animate attributeName="dx" values="0; -490" dur="6s" repeatCount="indefinite" calcMode="linear" />
            </feOffset>
            <feComposite in="offsetNoise1" in2="offsetNoise2" result="part1" />
            <feComposite in="offsetNoise3" in2="offsetNoise4" result="part2" />
            <feBlend in="part1" in2="part2" mode="color-dodge" result="combinedNoise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="combinedNoise"
              scale="20"
              xChannelSelector="R"
              yChannelSelector="B"
            />
          </filter>
        </defs>
      </svg>

      <div className="pointer-events-none absolute inset-0" style={{ ...shellRadius, zIndex: 10 }}>
        <div ref={primaryBorderRef} className="absolute inset-0 box-border" style={primaryLayer} />
        <div className="absolute inset-0 box-border" style={shadowLayer} />
        <div className="absolute inset-0 box-border" style={glowLayer} />
        <div className="absolute inset-0" style={ambientLayer} />
      </div>

      {children}
    </div>
  );
}
