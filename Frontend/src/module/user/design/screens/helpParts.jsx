import { useState } from "react"
import { Mail, Phone } from "lucide-react"
import { Button, Chip, toast } from "../index"
import { createTicket, useSupportContact } from "../data/support"
import { messageOf } from "../data/useCheckout"
import { LinkRow, Panel, dateTime } from "./accountParts"

/** Pieces shared by Help and order help. */
const STATUS = { open: "Open", "in-progress": "In progress", resolved: "Resolved" }

export function TicketList({ tickets }) {
  return (
    <ul className="ac-tickets">
      {tickets.map((t) => (
        <li key={t._id} className="ac-ticket">
          <div className="ac-ticket__head">
            <b>{t.issueType}</b>
            <span className={`ac-status ac-status--${t.status}`}>{STATUS[t.status] || "Open"}</span>
          </div>
          {t.description && <p>{t.description}</p>}
          {t.adminResponse && (
            <div className="ac-ticket__reply">
              <b>Our reply</b>
              <p>{t.adminResponse}</p>
            </div>
          )}
          <small>{dateTime(t.createdAt)}</small>
        </li>
      ))}
    </ul>
  )
}

export function TicketForm({ issues, order = null, mart = false, onSent }) {
  const [issue, setIssue] = useState("")
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const send = async (e) => {
    e.preventDefault()
    if (!issue) return setError("Choose what this is about.")
    if (text.trim().length < 10) return setError("Tell us a little more, so we can help the first time.")
    setBusy(true)
    setError("")
    try {
      await createTicket({ mart, orderId: order, issueType: issue, description: text.trim() })
      toast.success("Sent. Our reply will show on this page.")
      setIssue("")
      setText("")
      onSent?.()
    } catch (err) {
      setError(messageOf(err, "This didn't send. Please try again."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="ac-form" onSubmit={send}>
      <fieldset>
        <legend>What is it about?</legend>
        <div className="ac-filters">
          {issues.map((name) => (
            <Chip key={name} selected={issue === name} onClick={() => setIssue(name)}>
              {name}
            </Chip>
          ))}
        </div>
      </fieldset>
      <label className="ac-area">
        Tell us what happened
        <textarea value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} />
        <small>Never share an OTP, password or card number.</small>
      </label>
      {error && (
        <p className="mv-field__error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" loading={busy}>
        Send
      </Button>
    </form>
  )
}

export function ContactPanel() {
  const { email, phone, label } = useSupportContact()
  if (!email && !phone) return null
  return (
    <Panel title="Talk to us">
      <div className="ac-rows">
        {phone && <LinkRow icon={Phone} title="Call us" note={label} href={`tel:${phone}`} />}
        {email && <LinkRow icon={Mail} title="Email us" note={email} href={`mailto:${email}`} />}
      </div>
    </Panel>
  )
}
