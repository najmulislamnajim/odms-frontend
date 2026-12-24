import type { DaRecord, DaUpdateInput } from "./types"

// Limits the backend checks too (DaCreate / DaUpdate); the form shows them before saving.
export const DA_CODE_MAX = 10
/** Digits only, not starting with 0, e.g. "10234". */
export const DA_CODE_PATTERN = /^[1-9][0-9]*$/
export const DA_NAME_MAX = 100
/** 6 to 15 digits, may start with +. Required for a DA. */
export const DA_MOBILE_PATTERN = /^\+?[0-9]{6,15}$/
export const SHORT_TEXT_MAX = 50

export const PAGE_SIZES = [25, 50, 100, 200] as const
export const DEFAULT_PAGE_SIZE = 50

/** The PUT body for a DA we already have, e.g. to remove them. */
export function toUpdateInput(da: DaRecord): DaUpdateInput {
  return {
    da_name: da.da_name,
    mobile_no: da.mobile_no,
    user_type: da.user_type,
    designation: da.designation,
    depot_code: da.depot_code,
    active: da.active,
    allow_multi_device: da.allow_multi_device,
  }
}
