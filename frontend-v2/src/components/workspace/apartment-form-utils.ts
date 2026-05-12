import type {
    Apartment,
    ApartmentInput,
    FeatureValue,
    WorkflowStatus
} from "@/types"

export type ApartmentDraft = {
    addressInput: string
    listingUrl: string
    rent: string
    bedrooms: string
    bathrooms: string
    squareFeet: string
    workflowStatus: WorkflowStatus
    shortNote: string
    detailedNote: string
    elevator: FeatureValue
    laundry: string
    doorman: FeatureValue
    liveInSuper: FeatureValue
    dishwasher: FeatureValue
}

export type AddApartmentSheetProps = {
    open: boolean
    mode: "create" | "edit" | "view"
    apartment: Apartment | null
    existingAddresses: Array<{ id: number; address: string }>
    onOpenChange: (open: boolean) => void
    onSaveApartment: (apartment: ApartmentInput) => void
    onRefreshComplete?: () => void
}

export const blankDraft: ApartmentDraft = {
    addressInput: "",
    listingUrl: "",
    rent: "0",
    bedrooms: "0",
    bathrooms: "0",
    squareFeet: "0",
    workflowStatus: "new",
    shortNote: "",
    detailedNote: "",
    elevator: "unknown",
    laundry: "unknown",
    doorman: "unknown",
    liveInSuper: "unknown",
    dishwasher: "unknown"
}

export function draftFromApartment(
    apartment: Apartment | null,
    mode: "create" | "edit" | "view"
): ApartmentDraft {
    if ((mode === "edit" || mode === "view") && apartment) {
        return {
            addressInput: apartment.addressInput,
            listingUrl: apartment.listingUrl,
            rent: String(apartment.rent),
            bedrooms: String(apartment.bedrooms),
            bathrooms: String(apartment.bathrooms),
            squareFeet: String(apartment.squareFeet),
            workflowStatus: apartment.workflowStatus,
            shortNote: apartment.shortNote,
            detailedNote: apartment.detailedNote,
            elevator: apartment.elevator,
            laundry: apartment.laundry,
            doorman: apartment.doorman,
            liveInSuper: apartment.liveInSuper,
            dishwasher: apartment.dishwasher
        }
    }

    return blankDraft
}
