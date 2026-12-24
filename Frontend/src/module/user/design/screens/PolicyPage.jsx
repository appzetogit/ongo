import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { FileText, Headset, ShoppingBasket, UtensilsCrossed } from "lucide-react"
import apiClient from "@food/api"
import { Button, EmptyState, ErrorState, SkeletonBox } from "../index"
import { safeHtml } from "../data/safeHtml"
import { AccountPage, LinkRow, Panel } from "./accountParts"

/**
 * About, terms, privacy, refund, delivery and cancellation: the text published
 * in admin. Open without signing in -- people need to read them before joining.
 */
const TITLES = {
  about: "About Ongo",
  terms: "Terms and conditions",
  privacy: "Privacy policy",
  refund: "Refund policy",
  shipping: "Delivery policy",
  cancellation: "Cancellation policy",
}

function AboutBasics() {
  const navigate = useNavigate()
  return (
    <>
      <Panel>
        <p className="ac-muted">
          Ongo brings you food from restaurants near you, and groceries and daily essentials from local stores. One account, one wallet and one place to follow every order to your door.
        </p>
      </Panel>
      <Panel>
        <div className="ac-rows">
          <LinkRow icon={UtensilsCrossed} title="Order food" onClick={() => navigate("/food/user")} />
          <LinkRow icon={ShoppingBasket} title="Shop groceries" onClick={() => navigate("/food/user/in-mart")} />
          <LinkRow icon={Headset} title="Get help" onClick={() => navigate("/food/user/help")} />
        </div>
      </Panel>
    </>
  )
}

export default function PolicyPage({ page }) {
  const navigate = useNavigate()
  const [state, setState] = useState({ status: "loading", html: "" })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setState({ status: "loading", html: "" })
    const get = (module) => apiClient.get(`/food/pages/${page}`, { contextModule: "user", params: { module } }).then((res) => res?.data?.data)
    // Shared policies are stored for everyone; older ones for customers only.
    const text = (d) => String((page === "about" ? d?.description : d?.content) || "")
    ;(async () => {
      try {
        let html = page === "about" ? "" : text(await get("ALL"))
        if (!html) html = text(await get("USER"))
        if (alive) setState({ status: "ready", html })
      } catch {
        if (alive) setState({ status: "error", html: "" })
      }
    })()
    return () => {
      alive = false
    }
  }, [page, attempt])

  const html = useMemo(() => safeHtml(state.html), [state.html])

  return (
    <AccountPage title={TITLES[page]}>
      {state.status === "loading" ? (
        <div className="ac-stack" role="status" aria-label="Loading">
          <SkeletonBox width="50%" height={20} />
          <SkeletonBox height={90} radius={12} />
          <SkeletonBox width="40%" height={20} />
          <SkeletonBox height={120} radius={12} />
        </div>
      ) : state.status === "error" && page !== "about" ? (
        <ErrorState title="This page didn't load" onRetry={() => setAttempt((n) => n + 1)} />
      ) : html ? (
        <div className="ac-doc" dangerouslySetInnerHTML={{ __html: html }} />
      ) : page === "about" ? (
        <AboutBasics />
      ) : (
        <EmptyState
          icon={FileText}
          title="Not published yet"
          subtitle="Contact us and we will help with your question."
          action={
            <Button size="md" block={false} onClick={() => navigate("/food/user/help")}>
              Get help
            </Button>
          }
        />
      )}
    </AccountPage>
  )
}
