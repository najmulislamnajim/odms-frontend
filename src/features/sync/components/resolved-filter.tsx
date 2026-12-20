import { NativeSelect } from "@/components/ui/native-select"

import { FilterField } from "./list-filter-bar"

/** All / Open / Resolved, sent as resolved=false / true. */
export function ResolvedFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <FilterField label="Status">
      <NativeSelect className="w-36" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        <option value="false">Open</option>
        <option value="true">Resolved</option>
      </NativeSelect>
    </FilterField>
  )
}
