import { useNavigate } from "react-router-dom"
import { MapPinOff } from "lucide-react"
import { Button, EmptyState } from "../index"
import { useAppMode } from "../shell/AppModeProvider"
import "./account.css"

/** Any address under /food/user that has no page. These used to be blank. */
export default function NotFound() {
  const navigate = useNavigate()
  const { mode } = useAppMode()
  return (
    <main className="ac ac-404">
      <EmptyState
        icon={MapPinOff}
        title="Page not found"
        subtitle="This link is old or mistyped. Your cart and orders are safe."
        action={
          <div className="ac-404__links">
            <Button size="md" block={false} onClick={() => navigate(mode === "mart" ? "/food/user/in-mart" : "/food/user", { replace: true })}>
              {mode === "mart" ? "Go to Mart" : "Go to home"}
            </Button>
            <Button size="md" block={false} variant="outline" onClick={() => navigate("/food/user/orders")}>
              My orders
            </Button>
          </div>
        }
      />
    </main>
  )
}
