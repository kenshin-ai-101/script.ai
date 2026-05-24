"use client";

import { MapPin } from "lucide-react";

import type { LoroLocation, ScoutStatus } from "@/lib/laper-loro";
import {
  formatLocationAvailability,
  formatLocationRentalFee,
} from "@/lib/location-entity";

type LocationTableViewProps = {
  locations: LoroLocation[];
  selectedId: string | null;
  sceneCounts: Record<string, number>;
  columns: {
    name: string;
    scoutStatus: string;
    address: string;
    contactName: string;
    rentalFee: string;
    availability: string;
    sceneCount: string;
    sceneUnit: string;
  };
  scoutStatusLabels: Record<ScoutStatus, string>;
  unnamedLabel: string;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
};

const STATUS_STYLES: Record<
  ScoutStatus,
  { dot: string; bg: string; text: string; border: string }
> = {
  pending: {
    dot: "bg-muted-foreground/60",
    bg: "bg-muted",
    text: "text-muted-foreground",
    border: "border-border",
  },
  scouted: {
    dot: "bg-blue-500",
    bg: "bg-blue-500/10",
    text: "text-blue-600",
    border: "border-blue-500/30",
  },
  approved: {
    dot: "bg-primary",
    bg: "bg-primary/10",
    text: "text-primary",
    border: "border-primary/30",
  },
  rejected: {
    dot: "bg-destructive",
    bg: "bg-destructive/10",
    text: "text-destructive",
    border: "border-destructive/30",
  },
};

/** Production scout sheet table (`ScoutSheetView`). */
export function LocationTableView({
  locations,
  selectedId,
  sceneCounts,
  columns,
  scoutStatusLabels,
  unnamedLabel,
  onSelect,
  onEdit,
}: LocationTableViewProps) {
  return (
    <div className="min-h-0 flex-1 overflow-auto bg-[#fcfdfc]">
      <table className="w-full min-w-[960px] border-collapse text-[13px]">
        <thead>
          <tr className="h-12 border-b border-[#e1e7e4] text-left text-[13px] font-medium text-[#6f7773]">
            <th className="px-6 font-medium">{columns.name}</th>
            <th className="w-[110px] px-4 font-medium">{columns.scoutStatus}</th>
            <th className="w-[180px] px-4 font-medium">{columns.address}</th>
            <th className="w-[140px] px-4 font-medium">{columns.contactName}</th>
            <th className="w-[120px] px-4 font-medium">{columns.rentalFee}</th>
            <th className="w-[160px] px-4 font-medium">{columns.availability}</th>
            <th className="w-[100px] px-4 font-medium">{columns.sceneCount}</th>
          </tr>
        </thead>
        <tbody>
          {locations.map((location) => {
            const selected = location.id === selectedId;
            const status = location.scoutStatus ?? "pending";
            const statusStyle = STATUS_STYLES[status] ?? STATUS_STYLES.pending;
            return (
              <tr
                key={location.id}
                className={[
                  "h-16 cursor-pointer border-b border-[#eef1ef] transition-colors",
                  selected ? "bg-[#f3f7f5]" : "hover:bg-[#f8faf9]",
                ].join(" ")}
                onClick={() => onSelect(location.id)}
                onDoubleClick={() => onEdit(location.id)}
              >
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    <LocationThumb
                      location={location}
                      unnamedLabel={unnamedLabel}
                    />
                    <span className="truncate text-base font-medium text-[#171a19]">
                      {location.name?.trim() || unnamedLabel}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={[
                      "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
                      statusStyle.bg,
                      statusStyle.text,
                      statusStyle.border,
                    ].join(" ")}
                  >
                    <span
                      className={["h-1.5 w-1.5 rounded-full", statusStyle.dot].join(
                        " ",
                      )}
                    />
                    {scoutStatusLabels[status]}
                  </span>
                </td>
                <td className="max-w-[180px] truncate px-4 py-3 text-base text-muted-foreground">
                  {location.address?.trim() || "—"}
                </td>
                <td className="max-w-[140px] truncate px-4 py-3 text-base text-muted-foreground">
                  {location.contactName?.trim() || "—"}
                </td>
                <td className="px-4 py-3 text-base tabular-nums text-muted-foreground">
                  {formatLocationRentalFee(location) || "—"}
                </td>
                <td className="max-w-[160px] truncate px-4 py-3 text-base text-muted-foreground">
                  {formatLocationAvailability(location) || "—"}
                </td>
                <td className="px-4 py-3 text-base tabular-nums text-muted-foreground">
                  {sceneCounts[location.id] ?? 0}
                  {columns.sceneUnit}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function LocationThumb({
  location,
  unnamedLabel,
}: {
  location: LoroLocation;
  unnamedLabel: string;
}) {
  const image = location.scoutingImage?.trim();
  if (image) {
    return (
      <div className="h-[45px] w-20 shrink-0 overflow-hidden rounded-md">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={location.name?.trim() || unnamedLabel}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  return (
    <div className="flex h-[45px] w-20 shrink-0 items-center justify-center rounded-md bg-muted">
      <MapPin className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
    </div>
  );
}
