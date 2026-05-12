interface ErrorBannerProps {
    message: string
    onDismiss: () => void
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
    return (
        <div className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
            <div className="flex items-center justify-between">
                <p className="text-red-800 text-sm">{message}</p>
                <button
                    type="button"
                    onClick={onDismiss}
                    className="rounded px-2 py-1 text-red-600 text-xs hover:bg-red-100"
                >
                    Dismiss
                </button>
            </div>
        </div>
    )
}
