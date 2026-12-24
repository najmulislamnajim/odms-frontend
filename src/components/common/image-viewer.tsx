import { X } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

/** Full-size photo over a dark backdrop. Closes on Esc, the X or a click outside. */
export function ImageViewer({ src, title, onClose }: { src: string | null; title: string; onClose: () => void }) {
  return (
    <DialogPrimitive.Root open={!!src} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 p-4 outline-none sm:p-10"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <DialogPrimitive.Title className="text-sm font-medium text-white">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Photo of {title}</DialogPrimitive.Description>
          {src && <img src={src} alt={title} className="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl" />}
          <DialogPrimitive.Close className="absolute top-4 right-4 cursor-pointer rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close">
            <X className="size-5" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
