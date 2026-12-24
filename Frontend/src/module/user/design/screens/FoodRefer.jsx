import { useCallback, useEffect, useState } from "react"
import { Copy, Share2 } from "lucide-react"
import { userAPI } from "@food/api"
import { Button, ErrorState, SkeletonBox, toast } from "../index"
import { bodyOf } from "../data/useCheckout"
import { AccountPage, Panel, dateTime, money } from "./accountParts"

/** Invite friends: the customer's code, and who has joined with it. Rewards show only when admin has set one. */
const STATUS = { credited: "Reward added", pending: "Joined", rejected: "Not eligible" }

export default function FoodRefer() {
  const [state, setState] = useState({ status: "loading", stats: null, friends: [] })
  const load = useCallback(async () => {
    setState({ status: "loading", stats: null, friends: [] })
    try {
      const body = bodyOf(await userAPI.getReferralDetails())
      setState({ status: "ready", stats: body.stats || {}, friends: body.invitedFriends || [] })
    } catch {
      setState({ status: "error", stats: null, friends: [] })
    }
  }, [])
  useEffect(() => {
    load()
  }, [load])

  const { stats, friends } = state
  const reward = Number(stats?.rewardAmount) || 0
  const code = String(stats?.referralCode || "")
  const link = /^https?:/i.test(stats?.referralLink || "") ? stats.referralLink : window.location.origin

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      toast.success("Code copied")
    } catch {
      toast.info(`Your code is ${code}`)
    }
  }
  const share = async () => {
    const text = `Order food and groceries on Ongo. Use my code ${code} when you join: ${link}`
    try {
      if (navigator.share) await navigator.share({ title: "Ongo", text })
      else {
        await navigator.clipboard.writeText(text)
        toast.success("Invite copied")
      }
    } catch {
      /* closed the share sheet */
    }
  }

  return (
    <AccountPage title="Invite friends">
      {state.status === "loading" ? (
        <div className="ac-stack" role="status" aria-label="Loading">
          <SkeletonBox height={180} radius={20} />
          <SkeletonBox height={90} radius={20} />
        </div>
      ) : state.status === "error" ? (
        <ErrorState title="Your invite code didn't load" onRetry={load} />
      ) : (
        <>
          <Panel title={reward > 0 ? `Get ${money(reward)} for each friend who joins` : "Share Ongo with friends"}>
            <div className="ac-form">
              <p className="ac-muted">
                {reward > 0 ? "Friends enter your code when they sign up in the Ongo app. The reward goes to your wallet." : "Friends can enter your code when they sign up in the Ongo app. There is no reward running right now."}
              </p>
              {code && (
                <div className="ac-code">
                  <b>{code}</b>
                  <button type="button" className="ac-link" onClick={copy}>
                    <Copy aria-hidden="true" size={15} style={{ display: "inline", verticalAlign: "-2px" }} /> Copy
                  </button>
                </div>
              )}
              <Button onClick={share} leading={<Share2 aria-hidden="true" size={18} />}>
                Share invite
              </Button>
            </div>
          </Panel>
          {(friends.length > 0 || reward > 0) && (
            <Panel>
              <div className="ac-stats">
                <div>
                  <b>{friends.length}</b>
                  <small>Friends joined</small>
                </div>
                <div>
                  <b>{money(stats.totalReferralEarnings)}</b>
                  <small>Earned</small>
                </div>
              </div>
            </Panel>
          )}
          {friends.length > 0 && (
            <Panel title="Your friends">
              <ul className="ac-tx">
                {friends.map((f) => (
                  <li key={f.id}>
                    <span className="ac-tx__text">
                      <b>{f.name}</b>
                      <small>{[f.phone, dateTime(f.invitedAt)].filter(Boolean).join(" • ")}</small>
                    </span>
                    <span className={`ac-status ac-status--${f.status === "credited" ? "resolved" : "open"}`}>{STATUS[f.status] || "Joined"}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      )}
    </AccountPage>
  )
}
