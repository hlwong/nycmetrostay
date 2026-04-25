import { useState } from "react"

export interface UseAppStateReturn {
    flashMessage: string
    errorState: { message: string; retry?: () => void } | null
    setFlashMessage: (msg: string) => void
    setErrorState: (
        state: { message: string; retry?: () => void } | null
    ) => void
}

export function useAppState(): UseAppStateReturn {
    const [flashMessage, setFlashMessage] = useState<string>("")
    const [errorState, setErrorState] = useState<{
        message: string
        retry?: () => void
    } | null>(null)

    return {
        flashMessage,
        errorState,
        setFlashMessage,
        setErrorState,
    }
}
