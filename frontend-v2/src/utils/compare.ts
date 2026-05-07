/**
 * Deduplicates an array of IDs and limits it to the last 3 entries.
 * Used to enforce the max compare set size across the application.
 */
export function limitCompareSelection(ids: number[]): number[] {
    return Array.from(new Set(ids)).slice(-3)
}
