"use client";

import type { LoroProp } from "@/lib/laper-loro";

type PropTableViewProps = {
  props: LoroProp[];
  selectedId: string | null;
  columns: {
    name: string;
    category: string;
    description: string;
  };
  unnamedLabel: string;
  categoryFallback: string;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
};

export function PropTableView({
  props,
  selectedId,
  columns,
  unnamedLabel,
  categoryFallback,
  onSelect,
  onEdit,
}: PropTableViewProps) {
  return (
    <div className="min-h-0 flex-1 overflow-auto bg-[#fcfdfc]">
      <table className="w-full min-w-[640px] border-collapse text-[13px]">
        <thead>
          <tr className="h-12 border-b border-[#e1e7e4] text-left text-[13px] font-medium text-[#6f7773]">
            <th className="px-6 font-medium">{columns.name}</th>
            <th className="w-[200px] px-4 font-medium">{columns.category}</th>
            <th className="px-6 font-medium">{columns.description}</th>
          </tr>
        </thead>
        <tbody>
          {props.map((prop) => {
            const selected = prop.id === selectedId;
            return (
              <tr
                key={prop.id}
                className={[
                  "cursor-pointer border-b border-[#eef1ef] transition-colors",
                  selected ? "bg-[#f3f7f5]" : "hover:bg-[#f8faf9]",
                ].join(" ")}
                onClick={() => onSelect(prop.id)}
                onDoubleClick={() => onEdit(prop.id)}
              >
                <td className="px-6 py-3 font-medium text-[#171a19]">
                  {prop.name?.trim() || unnamedLabel}
                </td>
                <td className="px-4 py-3 text-[#5c6561]">
                  {prop.category?.trim() || categoryFallback}
                </td>
                <td className="max-w-[480px] truncate px-6 py-3 text-[#5c6561]">
                  {prop.description?.trim() || "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
