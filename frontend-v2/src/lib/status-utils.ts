import type { WorkflowStatus } from "@/types"

/**
 * Maps a WorkflowStatus to the appropriate shadcn badge variant.
 * When no direct variant exists, returns a string that can be passed
 * as the `variant` prop — either a built-in variant or a custom class.
 *
 * Mapping:
 *   new       → secondary (gray)
 *   maybe     → warning custom class
 *   toured    → default (blue)
 *   shortlist → success custom class
 *   rejected  → destructive (red)
 */
export function getStatusBadgeVariant(
    status: WorkflowStatus
): "default" | "secondary" | "destructive" | "outline" {
    switch (status) {
        case "new":
            return "secondary"
        case "maybe":
            return "outline"
        case "toured":
            return "default"
        case "shortlist":
            return "default"
        case "rejected":
            return "destructive"
        case "deleted":
            return "destructive"
        default:
            return "secondary"
    }
}
