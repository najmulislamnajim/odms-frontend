import { QueryClientProvider } from "@tanstack/react-query"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { RouterProvider } from "react-router"

import { router } from "@/app/router"
import { ThemeSync } from "@/components/theme/theme-sync"
import { Toaster } from "@/components/ui/sonner"
import { queryClient } from "@/lib/query-client"

import "./index.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeSync />
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors={false} />
    </QueryClientProvider>
  </StrictMode>
)
