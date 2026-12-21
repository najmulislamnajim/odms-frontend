import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight, CircleAlert, Info, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { Controller, useFieldArray, useForm, useWatch, type Control } from "react-hook-form"
import { toast } from "sonner"

import { TagInput } from "@/components/common/tag-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

import {
  CONDITIONS_MAX,
  METHOD_LABELS,
  PRIORITY_MAX,
  PRIORITY_MIN,
  RULE_FIELDS,
  VALUE_MAX_LENGTH,
  VALUES_MAX,
  toInput,
} from "../constants"
import { useSaveRule } from "../hooks"
import { ruleFormSchema, type RuleFormValues } from "../schemas"
import type { BillingRule, BillingRuleField } from "../types"
import { BillingMethodBadge } from "./billing-method-badge"
import { RuleConditions } from "./rule-conditions"

interface RuleFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The rule to edit; empty for a new rule. */
  rule?: BillingRule | null
  /** Priority a new rule starts with (after the last rule). */
  defaultPriority: number
}

/** Side panel to create or edit a rule. Saving an edit replaces the whole rule. */
export function RuleFormSheet({ open, onOpenChange, rule, defaultPriority }: RuleFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-lg">{rule ? "Edit billing rule" : "New billing rule"}</SheetTitle>
          <SheetDescription>
            When an invoice matches the conditions, it gets the billing method you choose here.
          </SheetDescription>
        </SheetHeader>
        {/* Keyed so the form starts fresh for every rule it opens. */}
        {open && (
          <RuleForm key={rule?.id ?? "new"} rule={rule} defaultPriority={defaultPriority} onDone={() => onOpenChange(false)} />
        )}
      </SheetContent>
    </Sheet>
  )
}

function RuleForm({
  rule,
  defaultPriority,
  onDone,
}: {
  rule?: BillingRule | null
  defaultPriority: number
  onDone: () => void
}) {
  const saveRule = useSaveRule()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<RuleFormValues>({
    resolver: zodResolver(ruleFormSchema),
    defaultValues: rule
      ? toInput(rule)
      : {
          name: "",
          billing_method: "cash",
          match_type: "all",
          priority: defaultPriority,
          active: true,
          conditions: [{ field: "billing_type", match_values: [] }],
        },
  })
  const { control, register, handleSubmit, formState } = form
  const { errors } = formState
  const conditions = useFieldArray({ control, name: "conditions" })
  const watchedConditions = useWatch({ control, name: "conditions" })
  const matchType = useWatch({ control, name: "match_type" })

  const usedFields = new Set(watchedConditions.map((c) => c.field))
  const firstFreeField = RULE_FIELDS.find((f) => !usedFields.has(f.value))?.value

  function onSubmit(values: RuleFormValues) {
    setServerError(null)
    saveRule.mutate(
      { id: rule?.id, body: values },
      {
        onSuccess: (saved) => {
          toast.success(rule ? `Rule "${saved.name}" updated` : `Rule "${saved.name}" created`, {
            description: "It applies to invoices transformed from now on.",
          })
          onDone()
        },
        // 422 from the backend comes as "conditions.0.field: ...": show it as is.
        onError: (error) => setServerError(getErrorMessage(error)),
      }
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        {/* Name */}
        <div className="space-y-2">
          <Label htmlFor="rule-name">Rule name</Label>
          <Input
            id="rule-name"
            placeholder="e.g. Institution sales are credit"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          <FieldError message={errors.name?.message} />
        </div>

        {/* Conditions */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Conditions</h3>
              <p className="text-xs text-muted-foreground">Values are SAP codes, e.g. ZF2. Press Enter after each one.</p>
            </div>
            <Controller
              control={control}
              name="match_type"
              render={({ field }) => (
                <SegmentedControl
                  ariaLabel="How conditions combine"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "all", label: "Match all (AND)" },
                    { value: "any", label: "Match any (OR)" },
                  ]}
                />
              )}
            />
          </div>

          <div className="space-y-2">
            {conditions.fields.map((item, index) => (
              <div key={item.id}>
                {index > 0 && (
                  <div className="flex items-center gap-2 py-1" aria-hidden>
                    <span className="h-px flex-1 bg-border" />
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-secondary-foreground">
                      {matchType === "all" ? "AND" : "OR"}
                    </span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                )}
                <ConditionRow
                  index={index}
                  control={control}
                  usedFields={usedFields}
                  canRemove={conditions.fields.length > 1}
                  onRemove={() => conditions.remove(index)}
                  fieldError={errors.conditions?.[index]?.field?.message}
                  valuesError={
                    errors.conditions?.[index]?.match_values?.message ??
                    errors.conditions?.[index]?.match_values?.find?.((e) => e)?.message
                  }
                />
              </div>
            ))}
          </div>
          <FieldError message={errors.conditions?.root?.message ?? errors.conditions?.message} />

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!firstFreeField || conditions.fields.length >= CONDITIONS_MAX}
            onClick={() => firstFreeField && conditions.append({ field: firstFreeField, match_values: [] })}
          >
            <Plus className="size-3.5" /> Add condition
          </Button>
          {!firstFreeField && (
            <p className="text-xs text-muted-foreground">All {CONDITIONS_MAX} fields are used. Each field can be used once.</p>
          )}
        </section>

        {/* Result */}
        <div className="space-y-2">
          <Label id="rule-method-label">Then the invoice is</Label>
          <Controller
            control={control}
            name="billing_method"
            render={({ field }) => (
              <SegmentedControl
                ariaLabel="Billing method when the rule matches"
                className="w-full max-w-xs"
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "cash", label: METHOD_LABELS.cash },
                  { value: "credit", label: METHOD_LABELS.credit },
                ]}
              />
            )}
          />
        </div>

        {/* Priority + active */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="rule-priority">Priority</Label>
            <Input
              id="rule-priority"
              type="number"
              inputMode="numeric"
              min={PRIORITY_MIN}
              max={PRIORITY_MAX}
              className="w-32"
              aria-invalid={!!errors.priority}
              aria-describedby="rule-priority-help"
              {...register("priority", { valueAsNumber: true })}
            />
            <p id="rule-priority-help" className="text-xs text-muted-foreground">
              Lower number is checked first. The first matching rule wins.
            </p>
            <FieldError message={errors.priority?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rule-active">Status</Label>
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <div className="flex h-9 items-center gap-3">
                  <Switch id="rule-active" checked={field.value} onCheckedChange={field.onChange} />
                  <span className="text-sm">{field.value ? "Active" : "Inactive (kept, but not used)"}</span>
                </div>
              )}
            />
          </div>
        </div>

        <RulePreview control={control} />
      </div>

      {/* Footer stays at the bottom while the form scrolls. */}
      <div className="space-y-3 border-t bg-card px-6 py-4">
        {serverError && (
          <p className="flex items-start gap-2 text-sm text-danger" role="alert">
            <CircleAlert className="mt-0.5 size-4 shrink-0" /> {serverError}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Info className="size-3.5 shrink-0" /> Applies only to invoices transformed after you save.
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onDone} disabled={saveRule.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveRule.isPending}>
              {saveRule.isPending ? "Saving..." : rule ? "Save changes" : "Create rule"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}

interface ConditionRowProps {
  index: number
  control: Control<RuleFormValues>
  usedFields: Set<BillingRuleField>
  canRemove: boolean
  onRemove: () => void
  fieldError?: string
  valuesError?: string
}

/** One condition: which invoice column, and the codes it may have. */
function ConditionRow({ index, control, usedFields, canRemove, onRemove, fieldError, valuesError }: ConditionRowProps) {
  const fieldId = `condition-${index}-field`
  const valuesId = `condition-${index}-values`
  return (
    <div className={cn("relative rounded-lg border bg-muted/40 p-3", (fieldError || valuesError) && "border-destructive/60")}>
      <div className="grid gap-3 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-start">
        {/* On phones the field select leaves room for the remove button in the corner. */}
        <div className="space-y-1 pr-10 sm:pr-0">
          <label htmlFor={fieldId} className="text-xs font-medium text-muted-foreground">
            Field
          </label>
          <Controller
            control={control}
            name={`conditions.${index}.field`}
            render={({ field }) => (
              <NativeSelect id={fieldId} value={field.value} onChange={(e) => field.onChange(e.target.value)} aria-invalid={!!fieldError}>
                {RULE_FIELDS.map((option) => (
                  // A field another condition already uses cannot be picked again.
                  <option
                    key={option.value}
                    value={option.value}
                    disabled={option.value !== field.value && usedFields.has(option.value)}
                  >
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={valuesId} className="text-xs font-medium text-muted-foreground">
            Is one of
          </label>
          <Controller
            control={control}
            name={`conditions.${index}.match_values`}
            render={({ field }) => (
              <TagInput
                id={valuesId}
                value={field.value}
                onChange={field.onChange}
                placeholder="Type a code, press Enter"
                maxLength={VALUE_MAX_LENGTH}
                maxItems={VALUES_MAX}
                invalid={!!valuesError}
              />
            )}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 text-muted-foreground hover:text-danger sm:static sm:mt-5"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove condition ${index + 1}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <FieldError message={fieldError} />
      <FieldError message={valuesError} />
    </div>
  )
}

/** The rule in words, so the admin can read back what they built before saving. */
function RulePreview({ control }: { control: Control<RuleFormValues> }) {
  const values = useWatch({ control })
  const conditions = (values.conditions ?? []).filter(
    (c): c is { field: BillingRuleField; match_values: string[] } => !!c?.field && !!c.match_values?.length
  )
  return (
    <section className="rounded-lg border border-dashed p-4">
      <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Preview</h3>
      {conditions.length ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">If the invoice's</p>
            <RuleConditions conditions={conditions} matchType={values.match_type ?? "all"} />
          </div>
          <ArrowRight className="size-4 shrink-0 rotate-90 text-muted-foreground sm:rotate-0" aria-hidden />
          <div className="shrink-0">
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">then it is</p>
            <BillingMethodBadge method={values.billing_method ?? "cash"} className="px-3 py-1 text-sm" />
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Add a value to a condition to see the rule here.</p>
      )}
    </section>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="mt-1 text-xs text-danger" role="alert">
      {message}
    </p>
  )
}
