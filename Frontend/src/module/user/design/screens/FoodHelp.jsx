import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ChevronDown, FileText, Receipt, ShieldAlert, ShoppingBag } from "lucide-react"
import { orderAPI } from "@food/api"
import { Button } from "../index"
import { isMartOrder } from "../data/orderWords"
import { useTickets } from "../data/support"
import { bodyOf } from "../data/useCheckout"
import { useAppMode } from "../shell/AppModeProvider"
import { AccountPage, LinkRow, Panel, dateTime } from "./accountParts"
import { ContactPanel, TicketForm, TicketList } from "./helpParts"

/**
 * Help: recent orders, answers, sending a request and its replies.
 *
 * The page it replaces was a template: dollar prices, Apple Pay, scheduled
 * orders and passwords, none of which Ongo has. Every answer here describes
 * something the website does.
 */
const FAQ = [
  ["Where is my order?", "Open Orders and choose the order. You can see each step, and the rider on the map once they are on the way."],
  ["Can I cancel an order?", "Yes, for a short time after you order. Open the order and tap Cancel order. When the button has gone, contact us and we will check what is possible."],
  ["An item is missing, wrong or damaged", "Open the order, tap “Need help with this order?” and tell us what happened. We check it with the restaurant or store and reply here."],
  ["How can I pay?", "The cart shows every way to pay for your order, such as UPI, cards, your Ongo wallet and cash on delivery where it is offered."],
  ["I paid, but the order did not go through", "Check Orders first, because a payment can take a minute to confirm. If the order is not there, send us a request below with the time and amount."],
  ["How do I use a coupon?", "Open Coupons in your profile, copy a code and apply it in the cart. Some codes need a minimum order or work only at some places."],
  ["What is the delivery code for?", "Your order page shows a code when a rider is on the way. Share it only when the order is in your hands."],
  ["How do I change my address?", "Open Addresses in your profile to add, edit or remove one. An order that is already placed keeps its address."],
  ["How do I delete my account?", "Open Profile and choose Delete Account, or email us from your registered address."],
]
const ISSUES = ["Payment or refund", "Wallet", "Coupon or offer", "My account", "App or website problem", "Suggestion", "Something else"]
const nameOf = (o) => (typeof o.restaurantId === "object" && o.restaurantId?.restaurantName) || o.restaurantName || (isMartOrder(o) ? "Mart order" : "Food order")

export default function FoodHelp() {
  const navigate = useNavigate()
  const { mode } = useAppMode()
  const { signedIn, tickets, reload } = useTickets()
  const [orders, setOrders] = useState([])

  useEffect(() => {
    if (!signedIn) return undefined
    let alive = true
    orderAPI
      .getOrders({ page: 1, limit: 3 })
      .then((res) => {
        const body = bodyOf(res)
        const list = Array.isArray(body) ? body : body.orders || body.data || []
        if (alive) setOrders(list.slice(0, 3))
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [signedIn])

  return (
    <AccountPage title="Help" wide>
      <div className="ac-split">
        <div className="ac-stack">
          {orders.length > 0 && (
            <Panel
              title="Help with an order"
              action={
                <button type="button" className="ac-link" onClick={() => navigate("/food/user/orders")}>
                  All orders
                </button>
              }
            >
              <div className="ac-rows">
                {orders.map((o) => {
                  const id = String(o.orderId || o.order_id || o._id)
                  return <LinkRow key={id} icon={ShoppingBag} title={nameOf(o)} note={`${id} • ${dateTime(o.createdAt)}`} onClick={() => navigate(`/food/user/help/orders/${encodeURIComponent(id)}`)} />
                })}
              </div>
            </Panel>
          )}
          <Panel title="Common questions">
            <div className="ac-faq">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <ChevronDown aria-hidden="true" />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </Panel>
        </div>
        <div className="ac-stack">
          <ContactPanel />
          <Panel title="Send us a request">
            {signedIn ? (
              <TicketForm issues={ISSUES} mart={mode === "mart"} onSent={reload} />
            ) : (
              <div className="ac-form">
                <p className="ac-muted">Sign in to send a request and see our reply.</p>
                <Button size="md" onClick={() => navigate("/food/user/auth/sign-in", { state: { from: "/food/user/help" } })}>
                  Sign in
                </Button>
              </div>
            )}
          </Panel>
          {tickets.length > 0 && (
            <Panel title="Your requests">
              <TicketList tickets={tickets} />
            </Panel>
          )}
          <Panel title="More">
            <div className="ac-rows">
              <LinkRow icon={ShieldAlert} title="Report a safety problem" note="Something that made you feel unsafe" onClick={() => navigate("/food/user/profile/report-safety-emergency")} />
              <LinkRow icon={Receipt} title="Refund policy" onClick={() => navigate("/food/user/profile/refund")} />
              <LinkRow icon={FileText} title="Cancellation policy" onClick={() => navigate("/food/user/profile/cancellation")} />
            </div>
          </Panel>
        </div>
      </div>
    </AccountPage>
  )
}
