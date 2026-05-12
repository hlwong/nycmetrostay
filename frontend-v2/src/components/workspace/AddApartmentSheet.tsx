import { useState } from "react"
import { Sheet } from "@/components/ui/sheet"
import { ApartmentEditorForm } from "@/components/workspace/ApartmentEditorForm"
import { ApartmentViewForm } from "@/components/workspace/ApartmentViewForm"
import type { AddApartmentSheetProps } from "@/components/workspace/apartment-form-utils"

export function AddApartmentSheet(props: AddApartmentSheetProps) {
    const { open, mode, apartment } = props

    const [internalMode, setInternalMode] = useState<"view" | "edit">(
        mode as "view" | "edit"
    )

    if (!open || (!apartment && mode === "view")) return null

    function handleEditClick() {
        if (internalMode === "view") {
            setInternalMode("edit")
        }
    }

    const editorMode =
        mode === "view" && internalMode === "edit" ? "edit" : mode

    return (
        <Sheet open={open} onOpenChange={props.onOpenChange}>
            <div
                key={`content-${internalMode}`}
                className="fade-in animate-in duration-200"
            >
                {open ? (
                    internalMode === "view" ? (
                        <ApartmentViewForm
                            key={`view-${apartment?.id ?? "new"}`}
                            {...props}
                            apartment={apartment}
                            onEditClick={handleEditClick}
                        />
                    ) : (
                        <ApartmentEditorForm
                            key={`${editorMode}-${apartment?.id ?? "new"}`}
                            {...props}
                            mode={editorMode}
                        />
                    )
                ) : null}
            </div>
        </Sheet>
    )
}
