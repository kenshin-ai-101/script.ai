"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { drag } from "d3-drag";
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { select, type Selection } from "d3-selection";
import { zoom } from "d3-zoom";

import { ProximityDotGrid } from "@/components/ui/ProximityDotGrid";
import { PROJECT_CANVAS_DOT_GRID, PROJECT_CANVAS_DOT_GRID_BG } from "@/lib/project-dot-grid";
import type { LoroLocation, LoroLocationGroup } from "@/lib/laper-loro";
import {
  LOCATION_NETWORK_GROUP,
  LOCATION_NETWORK_LOCATION,
  locationNetworkNodePath,
} from "@/lib/location-network-path";

type GraphNode = SimulationNodeDatum & {
  id: string;
  kind: "location" | "group";
  label: string;
  color: string;
  image?: string | null;
  data: LoroLocation | LoroLocationGroup;
};

type GraphLink = SimulationLinkDatum<GraphNode> & {
  id: string;
};

type LocationNetworkViewProps = {
  locations: LoroLocation[];
  locationGroups: LoroLocationGroup[];
  selectedLocationId: string | null;
  selectedGroupId: string | null;
  unnamedLocationLabel: string;
  unnamedGroupLabel: string;
  ungroupedLabel: string;
  onSelectLocation: (id: string) => void;
  onSelectGroup: (id: string) => void;
};

const LOCATION_PATH = locationNetworkNodePath(
  LOCATION_NETWORK_LOCATION.width,
  LOCATION_NETWORK_LOCATION.height,
  LOCATION_NETWORK_LOCATION.radius,
);
const GROUP_PATH = locationNetworkNodePath(
  LOCATION_NETWORK_GROUP.width,
  LOCATION_NETWORK_GROUP.height,
  LOCATION_NETWORK_GROUP.radius,
);

function truncateLabel(label: string, max: number) {
  return label.length > max ? `${label.slice(0, max)}...` : label;
}

function readCssVar(name: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

/** Production locations network view (index-p2R6Cu07.js) — SVG force graph + pan/zoom. */
export function LocationNetworkView({
  locations,
  locationGroups,
  selectedLocationId,
  selectedGroupId,
  unnamedLocationLabel,
  unnamedGroupLabel,
  ungroupedLabel,
  onSelectLocation,
  onSelectGroup,
}: LocationNetworkViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onSelectLocationRef = useRef(onSelectLocation);
  const onSelectGroupRef = useRef(onSelectGroup);

  useEffect(() => {
    onSelectLocationRef.current = onSelectLocation;
  }, [onSelectLocation]);

  useEffect(() => {
    onSelectGroupRef.current = onSelectGroup;
  }, [onSelectGroup]);

  const graph = useMemo(() => {
    const nodes: GraphNode[] = [
      ...locationGroups.map((group) => ({
        id: group.id,
        kind: "group" as const,
        label: group.name?.trim() || unnamedGroupLabel,
        color: group.color?.trim() || readCssVar("--primary", "#1a1a1a"),
        data: group,
      })),
      ...locations.map((location) => ({
        id: location.id,
        kind: "location" as const,
        label: location.name?.trim() || unnamedLocationLabel,
        color: readCssVar("--chart-4", "#00a78e"),
        image: location.scoutingImage?.trim() || null,
        data: location,
      })),
    ];

    const links: GraphLink[] = locations.flatMap((location) => {
      if (!location.groupId) return [];
      return [
        {
          id: `${location.id}-${location.groupId}`,
          source: location.id,
          target: location.groupId,
        },
      ];
    });

    return { nodes, links };
  }, [
    locationGroups,
    locations,
    unnamedGroupLabel,
    unnamedLocationLabel,
  ]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || graph.nodes.length === 0) return;

    let disposed = false;
    let activeSimulation: ReturnType<typeof forceSimulation<GraphNode>> | null =
      null;

    const render = () => {
      if (disposed) return;

      activeSimulation?.stop();
      activeSimulation = null;

      const width = host.clientWidth;
      const height = host.clientHeight;
      if (width <= 0 || height <= 0) return;

      select(host).select("svg").remove();

    const mutedForeground = readCssVar("--muted-foreground", "#999999");
    const muted = readCssVar("--muted", "#f5f5f5");
    const foreground = readCssVar("--foreground", "#1a1a1a");

    const svg = select(host)
      .append("svg")
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", [-width / 2, -height / 2, width, height].join(" "))
      .attr("style", "max-width: 100%; height: 100%; display: block;");

    const zoomLayer = svg.append("g");

    const zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on("zoom", (event) => {
        zoomLayer.attr("transform", event.transform.toString());
      });

    svg.call(zoomBehavior);

    const simulationNodes: GraphNode[] = graph.nodes.map((node) => ({ ...node }));
    const simulationLinks: GraphLink[] = graph.links.map((link) => ({ ...link }));

    const simulation = forceSimulation(simulationNodes)
      .force(
        "link",
        forceLink<GraphNode, GraphLink>(simulationLinks)
          .id((node) => node.id)
          .distance(220),
      )
      .force("charge", forceManyBody().strength(-2000))
      .force(
        "collide",
        forceCollide<GraphNode>().radius((node) =>
          node.kind === "group" ? 70 : 90,
        ),
      )
      .force("x", forceX(0).strength(0.02))
      .force("y", forceY(0).strength(0.02))
      .force("center", forceCenter(0, 0))
      .alphaDecay(0.02)
      .velocityDecay(0.3);

    const defs = svg.append("defs");

    defs
      .append("clipPath")
      .attr("id", "clip-location-network-location")
      .append("path")
      .attr("d", LOCATION_PATH);

    defs
      .append("clipPath")
      .attr("id", "clip-location-network-group")
      .append("path")
      .attr("d", GROUP_PATH);

    const gradient = defs
      .append("linearGradient")
      .attr("id", "location-network-node-gradient")
      .attr("x1", "0%")
      .attr("y1", "0%")
      .attr("x2", "0%")
      .attr("y2", "100%");

    gradient
      .append("stop")
      .attr("offset", "0%")
      .attr("stop-color", "black")
      .attr("stop-opacity", 0);
    gradient
      .append("stop")
      .attr("offset", "100%")
      .attr("stop-color", "black")
      .attr("stop-opacity", 0.7);

    for (const node of simulationNodes) {
      if (node.kind !== "location" || !node.image) continue;
      defs
        .append("pattern")
        .attr("id", `location-network-pattern-${node.id}`)
        .attr("patternUnits", "objectBoundingBox")
        .attr("width", 1)
        .attr("height", 1)
        .append("image")
        .attr("href", node.image)
        .attr("width", LOCATION_NETWORK_LOCATION.width)
        .attr("height", LOCATION_NETWORK_LOCATION.height)
        .attr("preserveAspectRatio", "xMidYMid slice");
    }

    const linkSelection = zoomLayer
      .append("g")
      .attr("class", "links")
      .selectAll("line")
      .data(simulationLinks)
      .join("line")
      .attr("stroke", mutedForeground)
      .attr("stroke-opacity", 0.5)
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "6 8")
      .attr("stroke-linecap", "round");

    const nodeSelection = zoomLayer
      .append("g")
      .attr("class", "nodes")
      .selectAll<SVGGElement, GraphNode>("g")
      .data(simulationNodes)
      .join("g")
      .attr("cursor", "grab");

    const locationNodes = nodeSelection.filter((node) => node.kind === "location");
    const groupNodes = nodeSelection.filter((node) => node.kind === "group");

    locationNodes
      .append("path")
      .attr("d", LOCATION_PATH)
      .attr("fill", (node) =>
        node.image
          ? `url(#location-network-pattern-${node.id})`
          : muted,
      )
      .attr("stroke", (node) => {
        if (node.id === selectedLocationId) return readCssVar("--primary", "#526c4b");
        return node.color;
      })
      .attr("stroke-width", (node) => (node.id === selectedLocationId ? 3 : 2));

    locationNodes
      .filter((node) => Boolean(node.image))
      .append("rect")
      .attr("x", -LOCATION_NETWORK_LOCATION.width / 2)
      .attr("y", 8)
      .attr("width", LOCATION_NETWORK_LOCATION.width)
      .attr("height", 28)
      .attr("fill", "url(#location-network-node-gradient)")
      .attr("clip-path", "url(#clip-location-network-location)");

    locationNodes
      .append("text")
      .attr("y", 28)
      .attr("text-anchor", "middle")
      .attr("font-size", 12)
      .attr("font-weight", 600)
      .attr("fill", (node) => (node.image ? "white" : foreground))
      .text((node) => truncateLabel(node.label, 10));

    groupNodes
      .append("path")
      .attr("d", GROUP_PATH)
      .attr("fill", (node) => node.color)
      .attr("fill-opacity", 0.15)
      .attr("stroke", (node) => {
        if (node.id === selectedGroupId) return readCssVar("--primary", "#526c4b");
        return node.color;
      })
      .attr("stroke-width", (node) => (node.id === selectedGroupId ? 4 : 3));

    groupNodes
      .append("text")
      .attr("y", 4)
      .attr("text-anchor", "middle")
      .attr("font-size", 13)
      .attr("font-weight", 700)
      .attr("fill", (node) => node.color)
      .text((node) => truncateLabel(node.label, 8));

    const dragBehavior = drag<SVGGElement, GraphNode>()
      .on("start", (event, node) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        node.fx = node.x;
        node.fy = node.y;
      })
      .on("drag", (event, node) => {
        node.fx = event.x;
        node.fy = event.y;
      })
      .on("end", (event, node) => {
        if (!event.active) simulation.alphaTarget(0);
        node.fx = null;
        node.fy = null;
      });

    (
      nodeSelection as Selection<SVGGElement, GraphNode, SVGGElement, unknown>
    ).call(dragBehavior);

    nodeSelection.on("click", (event, node) => {
      event.stopPropagation();
      if (node.kind === "location") {
        onSelectLocationRef.current(node.id);
      } else {
        onSelectGroupRef.current(node.id);
      }
    });

    simulation.on("tick", () => {
      linkSelection
        .attr("x1", (link) => (link.source as GraphNode).x ?? 0)
        .attr("y1", (link) => (link.source as GraphNode).y ?? 0)
        .attr("x2", (link) => (link.target as GraphNode).x ?? 0)
        .attr("y2", (link) => (link.target as GraphNode).y ?? 0);

      nodeSelection.attr(
        "transform",
        (node) => `translate(${node.x ?? 0}, ${node.y ?? 0})`,
      );
    });

      activeSimulation = simulation;
    };

    render();

    const observer = new ResizeObserver(() => {
      render();
    });
    observer.observe(host);

    return () => {
      disposed = true;
      observer.disconnect();
      activeSimulation?.stop();
      select(host).select("svg").remove();
    };
  }, [
    graph,
    selectedGroupId,
    selectedLocationId,
  ]);

  const hasUngrouped = locations.some((location) => !location.groupId);
  const trackingRef = useRef<HTMLDivElement>(null);

  return (
    <NetworkRoot trackingRef={trackingRef}>
      <ProximityDotGrid
        trackingRef={trackingRef}
        className="absolute inset-0 z-0"
        style={{ backgroundColor: PROJECT_CANVAS_DOT_GRID_BG }}
        {...PROJECT_CANVAS_DOT_GRID}
      />
      <div
        ref={hostRef}
        className="absolute inset-0 z-10 touch-none"
        style={{ minHeight: 400 }}
      />

      {graph.nodes.length === 0 ? <NetworkEmpty>—</NetworkEmpty> : null}

      {hasUngrouped ? <UngroupedBadge label={ungroupedLabel} /> : null}
    </NetworkRoot>
  );
}

function NetworkRoot({
  children,
  trackingRef,
}: {
  children: ReactNode;
  trackingRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={trackingRef}
      className="relative h-full min-h-0 w-full overflow-hidden"
    >
      {children}
    </div>
  );
}

function NetworkEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

function UngroupedBadge({ label }: { label: string }) {
  return (
    <div className="absolute bottom-3 left-3 z-[3] rounded bg-background/85 px-2 py-1 text-xs text-muted-foreground backdrop-blur-sm">
      {label}
    </div>
  );
}
