import { useEffect, useId, useRef, useState } from "react"
import { Button } from "../ui/button"
import { Card, CardContent, CardHeader } from "../ui/card"
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet
} from "../ui/field"
import { Input } from "../ui/input"
import { Separator } from "../ui/separator"

export interface QuickAddValues {
    addressInput: string
    listingUrl: string
    rent: number | null
    bedrooms: number | null
    bathrooms: number | null
}

function parseOptionalNumber(value: string): number | null {
    const trimmed = value.trim()
    if (trimmed === "") {
        return null
    }

    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : null
}

function createInitialValues(): {
    addressInput: string
    listingUrl: string
    rent: string
    bedrooms: string
    bathrooms: string
} {
    return {
        addressInput: "",
        listingUrl: "",
        rent: "",
        bedrooms: "",
        bathrooms: ""
    }
}

export function QuickAddForm({
    busy,
    onCancel,
    onSubmit
}: {
    busy: boolean
    onCancel: () => void
    onSubmit: (values: QuickAddValues) => Promise<void> | void
}) {
    const [values, setValues] = useState(createInitialValues)
    const addressInputRef = useRef<HTMLInputElement | null>(null)
    const idPrefix = useId()

    useEffect(() => {
        if (!busy) {
            setValues(createInitialValues())
        }
    }, [busy])

    useEffect(() => {
        addressInputRef.current?.focus()
    }, [])

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        await onSubmit({
            addressInput: values.addressInput.trim(),
            listingUrl: values.listingUrl.trim(),
            rent: parseOptionalNumber(values.rent),
            bedrooms: parseOptionalNumber(values.bedrooms),
            bathrooms: parseOptionalNumber(values.bathrooms)
        })
    }

    return (
        <Card className="p-0">
            <form className="space-y-4" onSubmit={handleSubmit}>
                <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-0">
                    <div className="space-y-2">
                        <p className="eyebrow">Quick Add</p>
                        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                            Capture an address now
                        </h2>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={onCancel}
                    >
                        Close
                    </Button>
                </CardHeader>

                <CardContent className="space-y-4">
                    <FieldGroup>
                        <Field>
                            <FieldLabel htmlFor={`${idPrefix}-address`}>
                                Address
                            </FieldLabel>
                            <Input
                                aria-label="Quick add address"
                                id={`${idPrefix}-address`}
                                ref={addressInputRef}
                                value={values.addressInput}
                                onChange={event =>
                                    setValues(current => ({
                                        ...current,
                                        addressInput: event.target.value
                                    }))
                                }
                            />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor={`${idPrefix}-listing-url`}>
                                Listing URL
                            </FieldLabel>
                            <Input
                                aria-label="Quick add listing URL"
                                id={`${idPrefix}-listing-url`}
                                value={values.listingUrl}
                                onChange={event =>
                                    setValues(current => ({
                                        ...current,
                                        listingUrl: event.target.value
                                    }))
                                }
                            />
                        </Field>
                    </FieldGroup>

                    <Separator />

                    <FieldSet>
                        <FieldLegend variant="label">Known details</FieldLegend>
                        <FieldDescription>
                            Leave rent, bedrooms, or bathrooms blank to keep
                            them explicitly unknown instead of inventing zeros.
                        </FieldDescription>
                        <FieldGroup className="grid gap-3 md:grid-cols-3">
                            <Field>
                                <FieldLabel htmlFor={`${idPrefix}-rent`}>
                                    Rent
                                </FieldLabel>
                                <Input
                                    aria-label="Quick add rent"
                                    id={`${idPrefix}-rent`}
                                    inputMode="decimal"
                                    placeholder="Unknown"
                                    value={values.rent}
                                    onChange={event =>
                                        setValues(current => ({
                                            ...current,
                                            rent: event.target.value
                                        }))
                                    }
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor={`${idPrefix}-bedrooms`}>
                                    Bedrooms
                                </FieldLabel>
                                <Input
                                    aria-label="Quick add bedrooms"
                                    id={`${idPrefix}-bedrooms`}
                                    inputMode="decimal"
                                    placeholder="Unknown"
                                    value={values.bedrooms}
                                    onChange={event =>
                                        setValues(current => ({
                                            ...current,
                                            bedrooms: event.target.value
                                        }))
                                    }
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor={`${idPrefix}-bathrooms`}>
                                    Bathrooms
                                </FieldLabel>
                                <Input
                                    aria-label="Quick add bathrooms"
                                    id={`${idPrefix}-bathrooms`}
                                    inputMode="decimal"
                                    placeholder="Unknown"
                                    value={values.bathrooms}
                                    onChange={event =>
                                        setValues(current => ({
                                            ...current,
                                            bathrooms: event.target.value
                                        }))
                                    }
                                />
                            </Field>
                        </FieldGroup>
                    </FieldSet>

                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="secondary"
                            type="button"
                            onClick={onCancel}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={busy || values.addressInput.trim() === ""}
                        >
                            {busy ? "Saving…" : "Add apartment"}
                        </Button>
                    </div>
                </CardContent>
            </form>
        </Card>
    )
}
