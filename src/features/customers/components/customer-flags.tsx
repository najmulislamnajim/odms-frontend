import { AlertTriangle, Banknote, Camera, CameraOff, MapPin, MapPinOff, PackageOpen } from "lucide-react"

import { mapUrl } from "@/features/depots/constants"
import { Tag } from "@/features/users/components/user-badges"

import type { CustomerRecord } from "../types"

/** Today's open work for the customer: delivery, collection, older unpaid invoices. */
export function CustomerWorkTags({ customer }: { customer: CustomerRecord }) {
  const { has_pending_delivery, has_pending_collection, has_overdue } = customer
  if (!has_pending_delivery && !has_pending_collection && !has_overdue) {
    return <span className="text-xs text-muted-foreground">Nothing pending</span>
  }
  return (
    <div className="flex flex-col items-start gap-1">
      {has_pending_delivery && (
        <Tag className="bg-warning-soft text-warning">
          <PackageOpen className="size-3" /> Delivery pending
        </Tag>
      )}
      {has_pending_collection && (
        <Tag className="bg-info-soft text-info">
          <Banknote className="size-3" /> Collection pending
        </Tag>
      )}
      {has_overdue && (
        <Tag className="bg-danger-soft text-danger">
          <AlertTriangle className="size-3" /> Overdue invoice
        </Tag>
      )}
    </div>
  )
}

/** Whether a DA has saved the shop's location and photo. The location opens Google Maps, the photo opens the viewer. */
export function CustomerSavedInfo({ customer, onShowPhoto }: { customer: CustomerRecord; onShowPhoto: () => void }) {
  const { has_location, latitude, longitude, has_photo, photo_url } = customer
  return (
    <div className="flex flex-col items-start gap-1">
      {has_location && latitude !== null && longitude !== null ? (
        <a href={mapUrl(latitude, longitude)} target="_blank" rel="noreferrer" title="Open in Google Maps" className="hover:opacity-80">
          <Tag className="bg-success-soft text-success">
            <MapPin className="size-3" /> Location
          </Tag>
        </a>
      ) : (
        <Tag className="bg-muted text-muted-foreground">
          <MapPinOff className="size-3" /> No location
        </Tag>
      )}
      {has_photo && photo_url ? (
        <button type="button" onClick={onShowPhoto} title="Show the photo" className="cursor-zoom-in hover:opacity-80">
          <Tag className="bg-success-soft text-success">
            <Camera className="size-3" /> Photo
          </Tag>
        </button>
      ) : (
        <Tag className="bg-muted text-muted-foreground">
          <CameraOff className="size-3" /> No photo
        </Tag>
      )}
    </div>
  )
}
