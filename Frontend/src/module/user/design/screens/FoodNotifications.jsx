import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Bell, X } from "lucide-react"
import apiClient, { notificationAPI } from "@food/api"
import { Button, EmptyState, ErrorState, IconButton, SkeletonBox, toast } from "../index"
import { bodyOf } from "../data/useCheckout"
import { MOUNT, relPathOf } from "../shell/AppModeProvider"
import { AccountPage, dateTime } from "./accountParts"

/** Notifications: the customer's real inbox. The page it replaces showed made-up orders. */
const auth = { contextModule: "user" }
const PAGE = 20

/** Admin can type any link; only pages of this site are opened. */
function inSite(link) {
  const text = String(link || "").trim()
  if (!text) return null
  try {
    const url = new URL(text, window.location.origin)
    if (url.origin !== window.location.origin) return null
    if (url.pathname.startsWith("/pages/")) return url.pathname
    const rel = relPathOf(url.pathname)
    return `${MOUNT}${rel === "/" ? "" : rel}${url.search}`
  } catch {
    return null
  }
}

export default function FoodNotifications() {
  const navigate = useNavigate()
  const [state, setState] = useState({ status: "loading", items: [], page: 1, pages: 1, unread: 0 })
  const [more, setMore] = useState(false)

  const load = useCallback(async (page = 1) => {
    try {
      const body = bodyOf(await notificationAPI.getInbox({ page, limit: PAGE }, auth))
      const items = Array.isArray(body.items) ? body.items : []
      setState((s) => {
        const seen = new Set(page > 1 ? s.items.map((n) => n._id) : [])
        return {
          status: "ready",
          items: page > 1 ? [...s.items, ...items.filter((n) => !seen.has(n._id))] : items,
          page,
          pages: Number(body.pagination?.totalPages) || 1,
          unread: Number(body.unreadCount) || 0,
        }
      })
    } catch {
      if (page > 1) toast.error("Could not load more. Please try again.")
      else setState((s) => ({ ...s, status: "error" }))
    }
  }, [])
  useEffect(() => {
    load()
  }, [load])

  const readAll = async () => {
    const before = state
    setState((s) => ({ ...s, unread: 0, items: s.items.map((n) => ({ ...n, isRead: true })) }))
    try {
      await apiClient.patch("/food/notifications/inbox/read-all", {}, auth)
    } catch {
      setState(before)
      toast.error("Could not update your notifications")
    }
  }

  const open = (n) => {
    if (!n.isRead) {
      setState((s) => ({ ...s, unread: Math.max(0, s.unread - 1), items: s.items.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)) }))
      notificationAPI.markAsRead(n._id, auth).catch(() => {})
    }
    const to = inSite(n.link)
    if (to) navigate(to)
  }

  const remove = async (n) => {
    try {
      await notificationAPI.dismiss(n._id, auth)
      setState((s) => ({ ...s, unread: Math.max(0, s.unread - (n.isRead ? 0 : 1)), items: s.items.filter((x) => x._id !== n._id) }))
    } catch {
      toast.error("Could not remove this notification")
    }
  }

  return (
    <AccountPage
      title="Notifications"
      actions={
        state.unread > 0 && (
          <button type="button" className="ac-link" onClick={readAll}>
            Mark all read
          </button>
        )
      }
    >
      {state.status === "loading" ? (
        <div className="ac-stack" role="status" aria-label="Loading notifications">
          {[0, 1, 2].map((i) => (
            <SkeletonBox key={i} height={92} radius={18} />
          ))}
        </div>
      ) : state.status === "error" ? (
        <ErrorState title="Notifications didn't load" onRetry={() => load()} />
      ) : state.items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" subtitle="Offers and replies from our team show here." />
      ) : (
        <>
          <ul className="ac-notes">
            {state.items.map((n) => (
              <li key={n._id} className={n.isRead ? "ac-note" : "ac-note is-unread"}>
                <button type="button" className="ac-note__main" onClick={() => open(n)}>
                  <span className="ac-row__icon" aria-hidden="true">
                    <Bell />
                  </span>
                  <span className="ac-note__text">
                    <b>
                      {n.title}
                      {!n.isRead && <span className="sr-only"> (new)</span>}
                    </b>
                    <span>{n.message}</span>
                    <small>{dateTime(n.createdAt)}</small>
                  </span>
                </button>
                <IconButton label={`Remove ${n.title}`} onClick={() => remove(n)}>
                  <X />
                </IconButton>
              </li>
            ))}
          </ul>
          {state.page < state.pages && (
            <Button
              variant="outline"
              size="md"
              loading={more}
              onClick={async () => {
                setMore(true)
                await load(state.page + 1)
                setMore(false)
              }}
            >
              Show more
            </Button>
          )}
        </>
      )}
    </AccountPage>
  )
}
