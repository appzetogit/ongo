import { useNavigate } from "react-router-dom"
import { ChevronRight } from "lucide-react"
import { AppBar, cx } from "../index"
import "./account.css"

/** Frame and small pieces shared by the account pages: wallet, favourites, notifications, help and policies. */

/** Back in history, or `to` when this page was opened directly. */
export function useBack(to = "/food/user/profile") {
  const navigate = useNavigate()
  // React Router keeps the position in history.state.idx; 0 is the first page of this visit.
  return () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(to, { replace: true }))
}

export function AccountPage({ title, backTo, actions, wide = false, children }) {
  const back = useBack(backTo)
  return (
    <div className={cx("ac", wide && "ac--wide")}>
      <AppBar title={title} onBack={back} actions={actions} />
      <main className="ac-body">{children}</main>
    </div>
  )
}

export function Panel({ title, action, className, children }) {
  return (
    <section className={cx("ac-panel", className)}>
      {title && (
        <div className="ac-panel__head">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** A tappable line: icon, title, note, chevron. Pass href for mail, phone and other outside links. */
export function LinkRow({ icon: Icon, title, note, href, onClick }) {
  const Tag = href ? "a" : "button"
  return (
    <Tag className="ac-row" {...(href ? { href } : { type: "button", onClick })}>
      {Icon && (
        <span className="ac-row__icon" aria-hidden="true">
          <Icon />
        </span>
      )}
      <span className="ac-row__text">
        <b>{title}</b>
        {note && <small>{note}</small>}
      </span>
      <ChevronRight className="ac-row__chevron" aria-hidden="true" />
    </Tag>
  )
}

export const dateTime = (value) => {
  const d = value ? new Date(value) : null
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : ""
}

export const money = (n) => {
  const value = Number(n) || 0
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })}`
}
