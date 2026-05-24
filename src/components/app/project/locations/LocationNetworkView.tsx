"use client";

import { MapPin } from "lucide-react";

import type { LoroLocation, LoroLocationGroup } from "@/lib/laper-loro";

type LocationNetworkViewProps = {
  locations: LoroLocation[];
  locationGroups: LoroLocationGroup[];
  selectedId: string | null;
  unnamedLocationLabel: string;
  unnamedGroupLabel: string;
  onSelectLocation: (id: string) => void;
  onSelectGroup: (id: string) => void;
};

/** Simplified relationships view — group nodes + linked locations. */
export function LocationNetworkView({
  locations,
  locationGroups,
  selectedId,
  unnamedLocationLabel,
  unnamedGroupLabel,
  onSelectLocation,
  onSelectGroup,
}: LocationNetworkViewProps) {
  const ungrouped = locations.filter((location) => !location.groupId);

  return (
    <div className="h-full overflow-auto p-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-10">
        {locationGroups.map((group) => {
          const children = locations.filter(
            (location) => location.groupId === group.id,
          );
          const color = group.color || "#526c4b";
          return (
            <section key={group.id} className="flex flex-col gap-4">
              <button
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:border-foreground/20"
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: color }}
                />
                {group.name?.trim() || unnamedGroupLabel}
              </button>
              <div className="flex flex-wrap gap-4 pl-6">
                {children.map((location) => (
                  <NetworkLocationNode
                    key={location.id}
                    location={location}
                    selected={selectedId === location.id}
                    unnamedLabel={unnamedLocationLabel}
                    onSelect={() => onSelectLocation(location.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}

        {ungrouped.length > 0 ? (
          <section className="flex flex-col gap-4">
            <p className="text-sm font-medium text-muted-foreground">
              {ungrouped.length} ungrouped
            </p>
            <div className="flex flex-wrap gap-4">
              {ungrouped.map((location) => (
                <NetworkLocationNode
                  key={location.id}
                  location={location}
                  selected={selectedId === location.id}
                  unnamedLabel={unnamedLocationLabel}
                  onSelect={() => onSelectLocation(location.id)}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function NetworkLocationNode({
  location,
  selected,
  unnamedLabel,
  onSelect,
}: {
  location: LoroLocation;
  selected: boolean;
  unnamedLabel: string;
  onSelect: () => void;
}) {
  const name = location.name?.trim() || unnamedLabel;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        "flex w-[168px] flex-col overflow-hidden rounded-2xl border bg-background text-left shadow-sm transition-all",
        selected
          ? "border-primary/50 ring-2 ring-primary/15"
          : "border-border/80 hover:border-foreground/20",
      ].join(" ")}
    >
      <div className="flex h-[72px] items-center justify-center bg-muted">
        {location.scoutingImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={location.scoutingImage}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          <MapPin className="h-8 w-8 text-muted-foreground opacity-50" />
        )}
      </div>
      <div className="truncate px-3 py-2 text-sm font-medium">{name}</div>
    </button>
  );
}
