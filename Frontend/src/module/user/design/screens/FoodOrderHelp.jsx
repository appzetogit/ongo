import { useCallback, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { MapPin } from "lucide-react"
import { orderAPI } from "@food/api"
import { ErrorState, SkeletonBox } from "../index"
import { isMartOrder } from "../data/orderWords"
import { useTickets } from "../data/support"
import { bodyOf, messageOf } from "../data/useCheckout"
import { AccountPage, LinkRow, Panel, dateTime, money } from "./accountParts"
import { ContactPanel, TicketForm, TicketList } from "./helpParts"

/** Help with one order: what was ordered, a request to the team, and earlier requests about it. */
const ISSUES = ["Order is late", "Item missing", "Wrong item", "Damaged or poor quality", "Payment or refund", "Rider", "Something else"]

export default function FoodOrderHelp() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const [state, setState] = useState({ status: "loading", order: null, error: "" })

  const load = useCallback(async () => {
    setState({ status: "loading", order: null, error: "" })
    try {
      const body = bodyOf(await orderAPI.getOrderDetails(orderId))
      const order = body?.order ?? body
      if (!order?._id && !order?.orderMongoId) throw new Error("missing")
      setState({ status: "ready", order, error: "" })
    } catch (err) {
      setState({ status: "error", order: null, error: messageOf(err, "Check the order in your orders list and try again.") })
    }
  }, [orderId])
  useEffect(() => {
    load()
  }, [load])

  const { order } = state
  const mongoId = order ? String(order._id || order.orderMongoId) : null
  const { tickets, reload } = useTickets(mongoId || "none")
  const id = String(order?.orderId || order?.order_id || orderId)
  const shop = (typeof order?.restaurantId === "object" && order.restaurantId?.restaurantName) || order?.restaurantName || (isMartOrder(order) ? "Mart order" : "Food order")
  const items = (order?.items || []).map((i) => `${i.quantity} × ${i.name}`).join(", ")
  const total = order?.pricing?.total ?? order?.totalAmount

  return (
    <AccountPage title="Order help" backTo="/food/user/help">
      {state.status === "loading" ? (
        <div className="ac-stack" role="status" aria-label="Loading your order">
          <SkeletonBox height={120} radius={20} />
          <SkeletonBox height={320} radius={20} />
        </div>
      ) : state.status === "error" ? (
        <ErrorState title="This order didn't load" subtitle={state.error} onRetry={load} />
      ) : (
        <>
          <Panel>
            <div className="ac-order">
              <b>{shop}</b>
              <p className="ac-muted">
                {id} • {dateTime(order.createdAt)}
              </p>
              {items && <p className="ac-muted">{items}</p>}
              {total != null && <p className="ac-muted">Total {money(total)}</p>}
            </div>
          </Panel>
          <Panel>
            <div className="ac-rows">
              <LinkRow icon={MapPin} title="See this order" note="Status, bill, cancel and rating" onClick={() => navigate(`/food/user/orders/${encodeURIComponent(id)}`)} />
            </div>
          </Panel>
          {tickets.length > 0 && (
            <Panel title="Your requests about this order">
              <TicketList tickets={tickets} />
            </Panel>
          )}
          <Panel title="Tell us what went wrong">
            <TicketForm issues={ISSUES} order={mongoId} mart={isMartOrder(order)} onSent={reload} />
          </Panel>
          <ContactPanel />
        </>
      )}
    </AccountPage>
  )
}
