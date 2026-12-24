import type { SelectOption } from "@/components/common/select-box"

/** Depots as dropdown options: "D001 · Dhaka", searchable by code or name. */
export function depotSelectOptions(depots: { depot_code: string; depot_name: string }[]): SelectOption[] {
  return depots.map((d) => ({
    value: d.depot_code,
    label: `${d.depot_code} · ${d.depot_name}`,
    searchText: `${d.depot_code} ${d.depot_name}`,
  }))
}
