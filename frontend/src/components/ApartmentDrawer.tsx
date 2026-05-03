import type { KeyboardEvent as ReactKeyboardEvent } from "react"
import { useEffect, useRef, useState } from "react"
import { applyVendorSuggestion } from "../apartment-utils"
import {
    canOpenCommuteInGoogleMaps,
    canOpenGoogleMapsForApartment
} from "../googleMaps"
import type {
    ApartmentDraft,
    DrawerMode,
    DrawerProvenance,
    RefreshDomain
} from "../types"
import {
    computeFinalDecisionScore,
    computeReviewAdjustment,
    confidenceLabels,
    formatCount,
    formatCurrency,
    formatFeatureValue,
    formatLaundryValue,
    formatListingSource,
    formatScore,
    formatTimestamp,
    joinTagString,
    mustHaveLabels,
    splitTagString,
    workflowLabels
} from "../workbench"

export function TagList({
    tone,
    values
}: {
    tone: "positive" | "warning"
    values: string[]
}) {
    return (
        <div className="tag-list">
            {values.map(value => (
                <span className={`tag tone-${tone}`} key={value}>
                    {value}
                </span>
            ))}
        </div>
    )
}

function ApartmentDrawer({
    apartment,
    busy,
    mode,
    provenance,
    commuteDestination,
    onClose,
    onOpenApartmentGoogleMaps,
    onOpenCommuteGoogleMaps,
    onRefresh,
    onSave
}: {
    apartment: ApartmentDraft
    busy: boolean
    mode: DrawerMode
    provenance: DrawerProvenance
    commuteDestination: string
    onClose: () => void
    onOpenApartmentGoogleMaps: (apartmentId: number) => void
    onOpenCommuteGoogleMaps: (apartmentId: number) => void
    onRefresh: (apartmentId: number, domains?: RefreshDomain[]) => void
    onSave: (apartment: ApartmentDraft, isNew: boolean) => void
}) {
    const [draft, setDraft] = useState<ApartmentDraft>(apartment)
    const panelRef = useRef<HTMLElement | null>(null)

    useEffect(() => {
        setDraft(apartment)
    }, [apartment])

    useEffect(() => {
        const panel = panelRef.current
        if (!panel) {
            return
        }

        const firstField = panel.querySelector<HTMLElement>(
            "input:not([type='hidden']), select, textarea"
        )
        ;(firstField ?? panel).focus({ preventScroll: true })
    }, [])

    const isNew = mode === "add"
    const previewAdjustment = computeReviewAdjustment(draft)
    const previewFinal = computeFinalDecisionScore(draft)
    const sourceLabels: Record<DrawerProvenance["sourceState"], string> = {
        api: "Live backend data",
        cache: "Cached browser snapshot",
        demo: "Demo fallback"
    }
    const originLabels: Record<DrawerProvenance["origin"], string> = {
        board: "Board tab",
        map: "Map tab"
    }
    const refreshDomains =
        provenance.origin === "map"
            ? (["map_data"] as RefreshDomain[])
            : undefined
    const canOpenApartmentMap = canOpenGoogleMapsForApartment(draft)
    const canOpenCommuteMap = canOpenCommuteInGoogleMaps(draft, {
        commuteDestination
    })

    function updateDraft<K extends keyof ApartmentDraft>(
        key: K,
        value: ApartmentDraft[K]
    ) {
        setDraft(current => ({
            ...current,
            [key]: value
        }))
    }

    function handlePanelKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
        if (event.key !== "Tab") {
            return
        }

        const panel = panelRef.current
        if (!panel) {
            return
        }

        const focusableElements = Array.from(
            panel.querySelectorAll<HTMLElement>(
                [
                    "button:not([disabled])",
                    "input:not([type='hidden']):not([disabled])",
                    "select:not([disabled])",
                    "textarea:not([disabled])",
                    "[tabindex]:not([tabindex='-1'])"
                ].join(", ")
            )
        ).filter(element => element.tabIndex >= 0)

        if (focusableElements.length === 0) {
            event.preventDefault()
            return
        }

        const currentIndex = focusableElements.indexOf(
            document.activeElement as HTMLElement
        )
        const lastIndex = focusableElements.length - 1

        if (currentIndex < 0) {
            event.preventDefault()
            focusableElements[0]?.focus({ preventScroll: true })
            return
        }

        if (event.shiftKey) {
            if (currentIndex <= 0) {
                event.preventDefault()
                focusableElements[lastIndex]?.focus({ preventScroll: true })
            }
            return
        }

        if (currentIndex === lastIndex) {
            event.preventDefault()
            focusableElements[0]?.focus({ preventScroll: true })
        }
    }

    return (
        <div className="drawer-shell">
            <button
                type="button"
                className="drawer-backdrop"
                onClick={onClose}
                aria-label="Close drawer"
            />
            <aside
                className="drawer-panel"
                aria-modal="true"
                aria-label={
                    mode === "review"
                        ? "Review apartment"
                        : isNew
                          ? "Add apartment"
                          : "Edit apartment"
                }
                aria-labelledby="apartment-drawer-title"
                onKeyDown={handlePanelKeyDown}
                ref={panelRef}
                role="dialog"
                tabIndex={-1}
            >
                <div className="drawer-header">
                    <div>
                        <p className="eyebrow">
                            {mode === "review"
                                ? "Review Workflow"
                                : isNew
                                  ? "New Apartment"
                                  : "Edit Apartment"}
                        </p>
                        <h2 id="apartment-drawer-title">
                            {draft.addressInput || "Apartment details"}
                        </h2>
                    </div>
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>

                <section
                    className={`drawer-provenance-strip${provenance.origin === "map" ? " drawer-provenance-map" : ""}`}
                    aria-label="Drawer source and provenance"
                >
                    <div className="drawer-provenance-copy">
                        <span className="card-label">Source</span>
                        <strong>{sourceLabels[provenance.sourceState]}</strong>
                        <span>
                            Opened from {originLabels[provenance.origin]}
                        </span>
                    </div>
                    {provenance.origin === "map" ? (
                        <div className="drawer-provenance-actions">
                            <span className="card-label">Map freshness</span>
                            <span className="helper-copy">
                                Cached map data can be refreshed from here.
                            </span>
                            <button
                                className="secondary-button"
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                    onRefresh(apartment.id, ["map_data"])
                                }
                            >
                                Refresh map data
                            </button>
                        </div>
                    ) : null}
                </section>

                <div className="drawer-body">
                    <section className="drawer-section">
                        <h3>Basic info</h3>
                        <label>
                            Address
                            <input
                                value={draft.addressInput}
                                onChange={event =>
                                    updateDraft(
                                        "addressInput",
                                        event.target.value
                                    )
                                }
                            />
                        </label>
                        <label>
                            Listing URL
                            <input
                                value={draft.listingUrl}
                                onChange={event =>
                                    updateDraft(
                                        "listingUrl",
                                        event.target.value
                                    )
                                }
                            />
                        </label>
                        <p className="helper-copy">
                            Listing source:{" "}
                            <strong>
                                {formatListingSource(
                                    draft.sourceName,
                                    draft.sourceListingId
                                )}
                            </strong>
                        </p>
                        <div className="field-row">
                            <label>
                                Rent
                                <input
                                    type="number"
                                    value={draft.rent ?? ""}
                                    onChange={event =>
                                        updateDraft(
                                            "rent",
                                            event.target.value
                                                ? Number(event.target.value)
                                                : null
                                        )
                                    }
                                />
                            </label>
                            <label>
                                Bedrooms
                                <input
                                    type="number"
                                    step="0.5"
                                    value={draft.bedrooms ?? ""}
                                    onChange={event =>
                                        updateDraft(
                                            "bedrooms",
                                            event.target.value
                                                ? Number(event.target.value)
                                                : null
                                        )
                                    }
                                />
                            </label>
                            <label>
                                Bathrooms
                                <input
                                    type="number"
                                    step="0.5"
                                    value={draft.bathrooms ?? ""}
                                    onChange={event =>
                                        updateDraft(
                                            "bathrooms",
                                            event.target.value
                                                ? Number(event.target.value)
                                                : null
                                        )
                                    }
                                />
                            </label>
                            <label>
                                Square feet
                                <input
                                    type="number"
                                    value={draft.squareFeet ?? ""}
                                    onChange={event =>
                                        updateDraft(
                                            "squareFeet",
                                            event.target.value
                                                ? Number(event.target.value)
                                                : null
                                        )
                                    }
                                />
                            </label>
                        </div>
                    </section>

                    <section className="drawer-section">
                        <h3>Workflow and annotations</h3>
                        <label>
                            Workflow status
                            <select
                                value={draft.workflowStatus}
                                onChange={event =>
                                    updateDraft(
                                        "workflowStatus",
                                        event.target
                                            .value as ApartmentDraft["workflowStatus"]
                                    )
                                }
                            >
                                {Object.entries(workflowLabels).map(
                                    ([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    )
                                )}
                            </select>
                        </label>
                        <label>
                            Must-have status
                            <select
                                value={draft.mustHaveState}
                                onChange={event =>
                                    updateDraft(
                                        "mustHaveState",
                                        event.target
                                            .value as ApartmentDraft["mustHaveState"]
                                    )
                                }
                            >
                                {Object.entries(mustHaveLabels).map(
                                    ([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    )
                                )}
                            </select>
                        </label>
                        <label>
                            Confidence
                            <select
                                value={draft.confidence}
                                onChange={event =>
                                    updateDraft(
                                        "confidence",
                                        event.target
                                            .value as ApartmentDraft["confidence"]
                                    )
                                }
                            >
                                {Object.entries(confidenceLabels).map(
                                    ([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    )
                                )}
                            </select>
                        </label>
                        <label>
                            Positive tags
                            <input
                                value={joinTagString(draft.positiveTags)}
                                onChange={event =>
                                    updateDraft(
                                        "positiveTags",
                                        splitTagString(event.target.value)
                                    )
                                }
                                placeholder="sunny living room, good layout"
                            />
                        </label>
                        <label>
                            Warning tags
                            <input
                                value={joinTagString(draft.warningTags)}
                                onChange={event =>
                                    updateDraft(
                                        "warningTags",
                                        splitTagString(event.target.value)
                                    )
                                }
                                placeholder="street noise, small bedroom"
                            />
                        </label>
                        <label>
                            Short note
                            <textarea
                                rows={2}
                                value={draft.shortNote}
                                onChange={event =>
                                    updateDraft("shortNote", event.target.value)
                                }
                            />
                        </label>
                        <label>
                            Detailed note
                            <textarea
                                rows={4}
                                value={draft.detailedNote}
                                onChange={event =>
                                    updateDraft(
                                        "detailedNote",
                                        event.target.value
                                    )
                                }
                            />
                        </label>
                    </section>

                    <section className="drawer-section">
                        <h3>Features</h3>
                        <div className="field-row">
                            <label>
                                Elevator
                                <select
                                    value={draft.elevator}
                                    onChange={event =>
                                        updateDraft(
                                            "elevator",
                                            event.target
                                                .value as ApartmentDraft["elevator"]
                                        )
                                    }
                                >
                                    <option value="yes">Yes</option>
                                    <option value="no">No</option>
                                    <option value="unknown">Unknown</option>
                                </select>
                            </label>
                            <label>
                                Laundry
                                <select
                                    value={draft.laundry}
                                    onChange={event =>
                                        updateDraft(
                                            "laundry",
                                            event.target
                                                .value as ApartmentDraft["laundry"]
                                        )
                                    }
                                >
                                    <option value="in_unit">In-unit</option>
                                    <option value="in_building">
                                        In-building
                                    </option>
                                    <option value="none">None</option>
                                    <option value="unknown">Unknown</option>
                                </select>
                            </label>
                            <label>
                                Dishwasher
                                <select
                                    value={draft.dishwasher}
                                    onChange={event =>
                                        updateDraft(
                                            "dishwasher",
                                            event.target
                                                .value as ApartmentDraft["dishwasher"]
                                        )
                                    }
                                >
                                    <option value="yes">Yes</option>
                                    <option value="no">No</option>
                                    <option value="unknown">Unknown</option>
                                </select>
                            </label>
                            <label>
                                Doorman
                                <select
                                    value={draft.doorman}
                                    onChange={event =>
                                        updateDraft(
                                            "doorman",
                                            event.target
                                                .value as ApartmentDraft["doorman"]
                                        )
                                    }
                                >
                                    <option value="yes">Yes</option>
                                    <option value="no">No</option>
                                    <option value="unknown">Unknown</option>
                                </select>
                            </label>
                            <label>
                                Live-in super
                                <select
                                    value={draft.liveInSuper}
                                    onChange={event =>
                                        updateDraft(
                                            "liveInSuper",
                                            event.target
                                                .value as ApartmentDraft["liveInSuper"]
                                        )
                                    }
                                >
                                    <option value="yes">Yes</option>
                                    <option value="no">No</option>
                                    <option value="unknown">Unknown</option>
                                </select>
                            </label>
                        </div>
                    </section>

                    <section className="drawer-section">
                        <h3>Review workflow</h3>
                        <div className="field-row ratings-row">
                            <RatingInput
                                label="Layout / Space Reality"
                                value={draft.layoutSpaceRating}
                                onChange={value =>
                                    updateDraft("layoutSpaceRating", value)
                                }
                            />
                            <RatingInput
                                label="Building / Common Areas"
                                value={draft.buildingCommonRating}
                                onChange={value =>
                                    updateDraft("buildingCommonRating", value)
                                }
                            />
                            <RatingInput
                                label="Street / Noise / Feel"
                                value={draft.streetNoiseRating}
                                onChange={value =>
                                    updateDraft("streetNoiseRating", value)
                                }
                            />
                            <RatingInput
                                label="Value After Seeing It"
                                value={draft.valueAfterSeeingRating}
                                onChange={value =>
                                    updateDraft("valueAfterSeeingRating", value)
                                }
                            />
                        </div>
                        <div className="preview-box">
                            <span>
                                Review adjustment preview:{" "}
                                <strong>
                                    {previewAdjustment == null
                                        ? "No review yet"
                                        : `${previewAdjustment > 0 ? "+" : ""}${previewAdjustment}`}
                                </strong>
                            </span>
                            <span>
                                Final decision preview:{" "}
                                <strong>
                                    {previewFinal == null
                                        ? "Search Fit only"
                                        : formatScore(previewFinal)}
                                </strong>
                            </span>
                        </div>
                    </section>

                    <section className="drawer-section">
                        <h3>Computed context</h3>
                        <div className="context-grid">
                            <div>
                                <span className="context-label">
                                    Search Fit
                                </span>
                                <strong>
                                    {formatScore(draft.searchFitScore)}
                                </strong>
                            </div>
                            <div>
                                <span className="context-label">
                                    Location Fit
                                </span>
                                <strong>
                                    {formatScore(draft.locationFit, 50)}
                                </strong>
                            </div>
                            <div>
                                <span className="context-label">
                                    Apartment Spec Fit
                                </span>
                                <strong>
                                    {formatScore(draft.apartmentSpecFit, 50)}
                                </strong>
                            </div>
                            <div>
                                <span className="context-label">
                                    Last vendor refresh
                                </span>
                                <strong>
                                    {formatTimestamp(draft.vendorRefreshedAt)}
                                </strong>
                            </div>
                        </div>
                        {!isNew ? (
                            <div className="drawer-button-row">
                                <button
                                    className="secondary-button"
                                    type="button"
                                    onClick={() =>
                                        onRefresh(draft.id, refreshDomains)
                                    }
                                >
                                    {provenance.origin === "map"
                                        ? "Refresh map data"
                                        : "Refresh this apartment"}
                                </button>
                                <button
                                    className="secondary-button"
                                    type="button"
                                    onClick={() =>
                                        onOpenApartmentGoogleMaps(draft.id)
                                    }
                                    disabled={!canOpenApartmentMap}
                                >
                                    Open in Google Maps
                                </button>
                                <button
                                    className="secondary-button"
                                    type="button"
                                    onClick={() =>
                                        onOpenCommuteGoogleMaps(draft.id)
                                    }
                                    disabled={!canOpenCommuteMap}
                                >
                                    Open commute in Google Maps
                                </button>
                                {draft.vendorSuggestion ? (
                                    <button
                                        className="secondary-button"
                                        type="button"
                                        onClick={() =>
                                            setDraft(current =>
                                                applyVendorSuggestion(current)
                                            )
                                        }
                                    >
                                        Apply imported details
                                    </button>
                                ) : null}
                            </div>
                        ) : null}
                    </section>

                    {draft.vendorSuggestion ? (
                        <section className="drawer-section">
                            <h3>Imported details ready for review</h3>
                            <div className="context-grid">
                                <div>
                                    <span className="context-label">
                                        Source
                                    </span>
                                    <strong>
                                        {draft.vendorSuggestion.sourceName ||
                                            "Vendor"}
                                    </strong>
                                </div>
                                <div>
                                    <span className="context-label">
                                        Confidence
                                    </span>
                                    <strong>
                                        {
                                            confidenceLabels[
                                                draft.vendorSuggestion
                                                    .confidence
                                            ]
                                        }
                                    </strong>
                                </div>
                                <div>
                                    <span className="context-label">Rent</span>
                                    <strong>
                                        {formatCurrency(
                                            draft.vendorSuggestion.rent || null
                                        )}
                                    </strong>
                                </div>
                                <div>
                                    <span className="context-label">
                                        Beds/Baths
                                    </span>
                                    <strong>{`${formatCount(draft.vendorSuggestion.bedrooms || null, "bd")} / ${formatCount(draft.vendorSuggestion.bathrooms || null, "ba")}`}</strong>
                                </div>
                                <div>
                                    <span className="context-label">
                                        Square feet
                                    </span>
                                    <strong>
                                        {formatCount(
                                            draft.vendorSuggestion.squareFeet ||
                                                null,
                                            "sq ft"
                                        )}
                                    </strong>
                                </div>
                                <div>
                                    <span className="context-label">
                                        Features
                                    </span>
                                    <strong>{`${formatFeatureValue(draft.vendorSuggestion.elevator)} elevator · ${formatLaundryValue(draft.vendorSuggestion.laundry)}`}</strong>
                                </div>
                            </div>
                            <span className="helper-copy">
                                Imported listing details stay advisory until you
                                apply or edit them.
                            </span>
                        </section>
                    ) : null}
                </div>

                <div className="drawer-footer">
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        className="primary-button"
                        type="button"
                        onClick={() => onSave(draft, isNew)}
                        disabled={busy || !draft.addressInput.trim()}
                    >
                        {busy
                            ? "Saving…"
                            : isNew
                              ? "Add apartment"
                              : "Save changes"}
                    </button>
                </div>
            </aside>
        </div>
    )
}

function RatingInput({
    label,
    onChange,
    value
}: {
    label: string
    onChange: (value: number) => void
    value: number
}) {
    return (
        <label>
            {label}
            <select
                value={value}
                onChange={event => onChange(Number(event.target.value))}
            >
                <option value={0}>Not rated</option>
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
                <option value={5}>5</option>
            </select>
        </label>
    )
}

export default ApartmentDrawer
