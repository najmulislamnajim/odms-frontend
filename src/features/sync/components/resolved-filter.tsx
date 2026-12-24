
import { FilterField } from "./list-filter-bar"
import { SelectBox } from "@/components/common/select-box"

/** All / Open / Resolved, sent as resolved=false / true. */
export function ResolvedFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <FilterField label="Status">
      <SelectBox
        className="w-36"
        value={value}
        onValueChange={onChange}
        options={[
          { value: "", label: "All" },
          { value: "false", label: "Open" },
          { value: "true", label: "Resolved" },
        ]}
      />
    </FilterField>
  )
}
