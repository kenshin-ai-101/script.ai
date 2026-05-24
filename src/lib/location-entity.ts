import type { LoroLocation, LoroScene } from "@/lib/laper-loro";

export function formatLocationMessage(template: string, name: string) {
  return template.replace("{{name}}", name.trim());
}

export function countScenesForLocation(
  scenes: LoroScene[],
  locationId: string,
) {
  return scenes.filter((scene) => scene.locationId === locationId).length;
}

export function formatLocationAvailability(location: LoroLocation) {
  const start = location.availabilityStart?.trim();
  const end = location.availabilityEnd?.trim();
  if (start && end) return `${start} – ${end}`;
  return start || end || "";
}

export function formatLocationRentalFee(location: LoroLocation) {
  if (location.rentalFeePerDay == null || Number.isNaN(location.rentalFeePerDay)) {
    return "";
  }
  const currency = location.currency?.trim() || "USD";
  return `${currency} ${location.rentalFeePerDay}`;
}
