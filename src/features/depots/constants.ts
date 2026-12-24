import type { DepotRecord, DepotUpdateInput } from "./types"

// Limits the backend checks too (DepotCreate / DepotUpdate); the form shows them before saving.
export const DEPOT_CODE_MIN = 2
export const DEPOT_CODE_MAX = 10
/** Capital letters and digits only, e.g. "RD28". The backend refuses lowercase. */
export const DEPOT_CODE_PATTERN = /^[A-Z0-9]+$/
export const DEPOT_NAME_MAX = 100
/** Latitude and longitude are stored with 6 decimals (about 10 cm). */
export const COORD_DECIMALS = 6

export const PAGE_SIZES = [25, 50, 100, 200] as const
export const DEFAULT_PAGE_SIZE = 50

/** The PUT body for a depot we already have, e.g. to switch it off. */
export function toUpdateInput(depot: DepotRecord): DepotUpdateInput {
  return {
    depot_name: depot.depot_name,
    mobile_no: depot.mobile_no,
    email: depot.email,
    latitude: depot.latitude,
    longitude: depot.longitude,
    active: depot.active,
  }
}

/**
 * Why a depot cannot be switched off yet, or null. Same rule as the backend:
 * it must have no active DA and no active route.
 */
export function deactivateBlockReason(depot: DepotRecord): string | null {
  if (!depot.da_count && !depot.route_count) return null
  const parts = [
    depot.da_count ? `${depot.da_count} active DA${depot.da_count === 1 ? "" : "s"}` : null,
    depot.route_count ? `${depot.route_count} active route${depot.route_count === 1 ? "" : "s"}` : null,
  ].filter(Boolean)
  return `It still has ${parts.join(" and ")}. Move them to another depot or switch them off first.`
}

/** Google Maps link for a point, to check it on a map. */
export function mapUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
}
