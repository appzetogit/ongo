import { useState } from "react"
import { ShieldAlert } from "lucide-react"
import { userAPI } from "@food/api"
import { Button, toast } from "../index"
import { messageOf } from "../data/useCheckout"
import { AccountPage, Panel, useBack } from "./accountParts"
import { ContactPanel } from "./helpParts"

/** Report a safety problem: goes to the safety reports list in admin. */
export default function FoodSafety() {
  const back = useBack("/food/user/help")
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const send = async (e) => {
    e.preventDefault()
    if (text.trim().length < 10) return setError("Tell us what happened, in a sentence or two.")
    setBusy(true)
    setError("")
    try {
      await userAPI.createSafetyEmergencyReport(text.trim())
      toast.success("Thank you. Our team has your report.")
      back()
    } catch (err) {
      setBusy(false)
      setError(messageOf(err, "This didn't send. Please try again."))
    }
  }

  return (
    <AccountPage title="Report a safety problem" backTo="/food/user/help">
      <p className="ac-notice">
        <ShieldAlert aria-hidden="true" />
        <span>
          In danger right now? Call <a href="tel:112">112</a> first. This form is not an emergency service.
        </span>
      </p>
      <Panel>
        <form className="ac-form" onSubmit={send}>
          <label className="ac-area">
            What happened?
            <textarea value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
            <small>Add the order number, time and place if you know them.</small>
          </label>
          {error && (
            <p className="mv-field__error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" loading={busy}>
            Send report
          </Button>
        </form>
      </Panel>
      <ContactPanel />
    </AccountPage>
  )
}
