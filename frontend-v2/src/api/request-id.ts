/**
 * Generates a new correlation ID for API request tracing.
 * Uses crypto.randomUUID() for RFC 9562 UUIDv4 generation.
 */
export function generateRequestId(): string {
    return crypto.randomUUID()
}
