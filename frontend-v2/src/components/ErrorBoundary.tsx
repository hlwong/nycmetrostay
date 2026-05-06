import { Component, type ErrorInfo, type ReactNode } from "react"
import { sendTelemetry } from "@/api/client"
import { Button } from "@/components/ui/button"

interface Props {
    children: ReactNode
}

interface State {
    hasError: boolean
    error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props)
        this.state = { hasError: false, error: null }
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error }
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        sendTelemetry({
            flow_name: "runtime_error",
            outcome: "error",
            error_message: error.message,
            component_stack: info.componentStack?.slice(0, 1000),
        }).catch(() => {
            // fire-and-forget — don't re-throw telemetry failures
        })
    }

    handleRetry = () => {
        this.setState({ hasError: false, error: null })
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex h-screen flex-col items-center justify-center gap-4 p-8">
                    <div className="max-w-md text-center space-y-4">
                        <h1 className="text-xl font-semibold">
                            Something went wrong
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            An unexpected error occurred. The error has been
                            logged and we'll look into it.
                        </p>
                        {this.state.error && (
                            <pre className="max-h-32 overflow-auto rounded-md bg-muted p-3 text-xs text-muted-foreground">
                                {this.state.error.message}
                            </pre>
                        )}
                        <Button onClick={this.handleRetry} size="sm">
                            Try again
                        </Button>
                    </div>
                </div>
            )
        }

        return this.props.children
    }
}
