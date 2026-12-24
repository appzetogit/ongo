import { useCallback, useEffect, useState } from "react"
import apiClient from "@food/api"
import { isModuleAuthenticated } from "@/lib/utils/auth"
import { bodyOf } from "./useCheckout"

/** Support requests: Food and Mart keep separate lists on the server, shown here as one. */
const auth = { contextModule: "user" }

export const createTicket = ({ mart = false, orderId, issueType, description }) =>
  apiClient.post(`/${mart ? "quick" : "food"}/user/support/ticket`, { type: orderId ? "order" : "other", ...(orderId ? { orderId } : {}), issueType, description }, auth)

export function useTickets(orderId = null) {
  const signedIn = isModuleAuthenticated("user")
  const [state, setState] = useState({ status: signedIn ? "loading" : "ready", tickets: [] })
  const reload = useCallback(async () => {
    if (!isModuleAuthenticated("user")) return
    const results = await Promise.allSettled(["food", "quick"].map((v) => apiClient.get(`/${v}/user/support/my-tickets`, { ...auth, params: { limit: 50 } })))
    if (results.every((r) => r.status === "rejected")) {
      setState((s) => (s.tickets.length ? s : { status: "error", tickets: [] }))
      return
    }
    const all = results.flatMap((r) => (r.status === "fulfilled" ? bodyOf(r.value).tickets || [] : []))
    const unique = [...new Map(all.map((t) => [String(t._id), t])).values()]
    setState({ status: "ready", tickets: unique.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) })
  }, [])
  useEffect(() => {
    reload()
  }, [reload])
  const tickets = orderId ? state.tickets.filter((t) => String(t.orderId?._id || t.orderId || "") === String(orderId)) : state.tickets
  return { ...state, tickets, signedIn, reload }
}

/** Support email and phone, as published in admin's Support page. */
export function useSupportContact() {
  const [contact, setContact] = useState({ email: "", phone: "", label: "" })
  useEffect(() => {
    let alive = true
    apiClient
      .get("/food/pages/support", { ...auth, params: { module: "ALL" } })
      .then((res) => {
        const digits = String(res?.data?.data?.mobile || "").replace(/[^\d+]/g, "")
        const phone = /^\d{10}$/.test(digits) ? `+91${digits}` : digits
        const label = /^\+91\d{10}$/.test(phone) ? `+91 ${phone.slice(3, 8)} ${phone.slice(8)}` : phone
        if (alive) setContact({ email: String(res?.data?.data?.email || "").trim(), phone, label })
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  return contact
}
