import { useEffect, useRef, useState } from "react"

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
        <form className="quick-add-card" onSubmit={handleSubmit}>
            <div className="panel-heading">
                <div>
                    <p className="eyebrow">Quick Add</p>
                    <h2>Capture an address now</h2>
                </div>
                <button
                    className="ghost-button"
                    type="button"
                    onClick={onCancel}
                >
                    Close
                </button>
            </div>

            <label>
                Address
                <input
                    aria-label="Quick add address"
                    ref={addressInputRef}
                    value={values.addressInput}
                    onChange={event =>
                        setValues(current => ({
                            ...current,
                            addressInput: event.target.value
                        }))
                    }
                />
            </label>
            <label>
                Listing URL
                <input
                    aria-label="Quick add listing URL"
                    value={values.listingUrl}
                    onChange={event =>
                        setValues(current => ({
                            ...current,
                            listingUrl: event.target.value
                        }))
                    }
                />
            </label>

            <div className="quick-add-grid">
                <label>
                    Rent
                    <input
                        aria-label="Quick add rent"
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
                </label>
                <label>
                    Bedrooms
                    <input
                        aria-label="Quick add bedrooms"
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
                </label>
                <label>
                    Bathrooms
                    <input
                        aria-label="Quick add bathrooms"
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
                </label>
            </div>

            <p className="helper-copy">
                Leave rent, bedrooms, or bathrooms blank to preserve them as
                explicitly unknown instead of inventing placeholder zeros.
            </p>

            <div className="inline-actions">
                <button
                    className="secondary-button"
                    type="button"
                    onClick={onCancel}
                >
                    Cancel
                </button>
                <button
                    className="primary-button"
                    type="submit"
                    disabled={busy || values.addressInput.trim() === ""}
                >
                    {busy ? "Saving…" : "Add apartment"}
                </button>
            </div>
        </form>
    )
}
