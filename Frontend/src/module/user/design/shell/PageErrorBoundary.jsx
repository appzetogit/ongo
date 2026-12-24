import { Component } from "react"
import { ErrorState } from "../components/chrome"

/** One broken page shows a message; the header, tabs and the rest of the site keep working. */
export default class PageErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error("Page failed to render", error, info?.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <ErrorState title="This page didn't open" subtitle="Reload to try again. Your cart is safe." actionLabel="Reload" onRetry={() => window.location.reload()} />
  }
}
