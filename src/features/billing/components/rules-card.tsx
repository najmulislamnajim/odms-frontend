import { Pencil, Plus, Trash2 } from "lucide-react"
import { useState, type ReactNode } from "react"
import { toast } from "sonner"

import { DataTable, type Column } from "@/components/common/data-table"
import { Button } from "@/components/ui/button"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getErrorMessage } from "@/lib/api-client"
import { formatDateTime } from "@/lib/dhaka-time"
import { cn } from "@/lib/utils"

import { nextPriority, toInput } from "../constants"
import { useBillingRules, useSaveRule } from "../hooks"
import type { BillingRule } from "../types"
import { BillingMethodBadge } from "./billing-method-badge"
import { DeleteRuleDialog } from "./delete-rule-dialog"
import { RuleConditions } from "./rule-conditions"
import { RuleFormSheet } from "./rule-form-sheet"

type StatusFilter = "all" | "active" | "inactive"

/** The rule list in the order the transform checks them, with create / edit / switch off / delete. */
export function RulesCard() {
  const { data: rules, isLoading, isFetching, error } = useBillingRules()
  const [filter, setFilter] = useState<StatusFilter>("all")
  // The form keeps its rule after closing, so it does not go blank while it slides out.
  const [formOpen, setFormOpen] = useState(false)
  const [formRule, setFormRule] = useState<BillingRule | null>(null)
  const [deleting, setDeleting] = useState<BillingRule | null>(null)

  const activeCount = rules?.filter((r) => r.active).length ?? 0
  const inactiveCount = (rules?.length ?? 0) - activeCount
  const shown = rules?.filter((r) => filter === "all" || r.active === (filter === "active"))

  /** Opens the form for a rule, or for a new rule when `rule` is empty. */
  function openForm(rule: BillingRule | null) {
    setFormRule(rule)
    setFormOpen(true)
  }

  const columns: Column<BillingRule>[] = [
    {
      header: "Priority",
      className: "w-20",
      cell: (rule) => <span className="font-mono text-sm font-semibold tabular-nums">{rule.priority}</span>,
    },
    {
      header: "Rule",
      className: "w-56",
      cell: (rule) => (
        <div className={cn(!rule.active && "opacity-60")}>
          <p className="font-medium">{rule.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Updated {formatDateTime(rule.updated_at)}</p>
        </div>
      ),
    },
    {
      header: "If the invoice's",
      cell: (rule) => (
        <div className={cn(!rule.active && "opacity-60")}>
          <RuleConditions conditions={rule.conditions} matchType={rule.match_type} />
        </div>
      ),
    },
    {
      header: "Then",
      className: "w-28",
      cell: (rule) => <BillingMethodBadge method={rule.billing_method} />,
    },
    {
      header: "Active",
      className: "w-24",
      cell: (rule) => <ActiveSwitch rule={rule} />,
    },
    {
      header: "Actions",
      className: "w-24 text-right",
      cell: (rule) => (
        <div className="flex justify-end gap-1">
          <IconAction label={`Edit ${rule.name}`} onClick={() => openForm(rule)}>
            <Pencil className="size-4" />
          </IconAction>
          <IconAction label={`Delete ${rule.name}`} onClick={() => setDeleting(rule)} danger>
            <Trash2 className="size-4" />
          </IconAction>
        </div>
      ),
    },
  ]

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Rules</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Checked from the lowest priority number. The first active rule that matches sets the billing method.
          </p>
        </div>
        <Button onClick={() => openForm(null)}>
          <Plus className="size-4" /> New rule
        </Button>
      </div>

      {!!rules?.length && (
        <div className="px-5 pb-4">
          <SegmentedControl
            ariaLabel="Show rules"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: <>All <Count n={rules.length} /></> },
              { value: "active", label: <>Active <Count n={activeCount} /></> },
              { value: "inactive", label: <>Inactive <Count n={inactiveCount} /></> },
            ]}
          />
        </div>
      )}

      <DataTable
        columns={columns}
        rows={shown}
        rowKey={(rule) => rule.id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={
          rules?.length
            ? `No ${filter} rules.`
            : "No rules yet, so every invoice gets the default above. Add a rule to start."
        }
        minWidth={860}
      />

      <RuleFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        rule={formRule}
        defaultPriority={nextPriority(rules)}
      />
      <DeleteRuleDialog rule={deleting} onClose={() => setDeleting(null)} />
    </section>
  )
}

/** Turns a rule on or off straight from the list. PUT needs the whole rule, so it sends it back with the new flag. */
function ActiveSwitch({ rule }: { rule: BillingRule }) {
  const saveRule = useSaveRule()
  return (
    <Switch
      checked={rule.active}
      disabled={saveRule.isPending}
      aria-label={rule.active ? `Switch off ${rule.name}` : `Switch on ${rule.name}`}
      onCheckedChange={(active) =>
        saveRule.mutate(
          { id: rule.id, body: { ...toInput(rule), active } },
          {
            onSuccess: () => toast.success(`"${rule.name}" is ${active ? "on" : "off"}`),
            onError: (error) => toast.error("Could not change the rule", { description: getErrorMessage(error) }),
          }
        )
      }
    />
  )
}

function IconAction({
  label,
  onClick,
  danger,
  children,
}: {
  label: string
  onClick: () => void
  danger?: boolean
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          onClick={onClick}
          className={cn("text-muted-foreground", danger ? "hover:text-danger" : "hover:text-foreground")}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label.split(" ")[0]}</TooltipContent>
    </Tooltip>
  )
}

function Count({ n }: { n: number }) {
  return <span className="rounded bg-background/70 px-1.5 text-xs tabular-nums text-muted-foreground">{n}</span>
}
