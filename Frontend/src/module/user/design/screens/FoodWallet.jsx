import { useCallback, useEffect, useState } from "react"
import { ArrowDownLeft, ArrowUpRight, Plus, RotateCcw, Wallet } from "lucide-react"
import apiClient, { userAPI } from "@food/api"
import { initRazorpayPayment } from "@/lib/utils/razorpay"
import { useProfile } from "../../context/ProfileContext"
import { BottomSheet, Button, Chip, EmptyState, ErrorState, SkeletonBox, TextField, toast } from "../index"
import { bodyOf, messageOf } from "../data/useCheckout"
import { AccountPage, Panel, dateTime, money } from "./accountParts"

/**
 * Wallet: balance, adding money through Razorpay, and every movement.
 * The smallest and largest top-up come from the server (admin's wallet settings).
 */
const FILTERS = [
  ["all", "All"],
  ["addition", "Added"],
  ["deduction", "Spent"],
  ["refund", "Refunds"],
]
const KIND = {
  addition: { icon: ArrowDownLeft, label: "Money added" },
  refund: { icon: RotateCcw, label: "Refund" },
  deduction: { icon: ArrowUpRight, label: "Paid from wallet" },
}

function AddMoneySheet({ open, onClose, limits, onAdded }) {
  const { userProfile } = useProfile()
  const [amount, setAmount] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const { min, max } = limits
  const quick = [100, 200, 500, 1000, 2000].filter((n) => n >= min && n <= max).slice(0, 4)

  const pay = async (e) => {
    e.preventDefault()
    const value = Number(amount)
    if (!(value >= min) || value > max) {
      setError(value > max ? `You can add up to ${money(max)} at a time` : `Enter ${money(min)} or more`)
      return
    }
    setBusy(true)
    try {
      const { razorpay } = bodyOf(await userAPI.createWalletTopupOrder(value))
      if (!razorpay?.orderId || !razorpay?.key) throw new Error("no payment order")
      setBusy(false)
      setAmount("")
      onClose()
      await initRazorpayPayment({
        key: razorpay.key,
        amount: razorpay.amount, // already in paise
        currency: razorpay.currency || "INR",
        order_id: razorpay.orderId,
        name: "ONGO",
        description: "Add money to wallet",
        prefill: {
          name: userProfile?.name || "",
          email: userProfile?.email || "",
          contact: String(userProfile?.phone || "").replace(/\D/g, "").slice(-10),
        },
        notes: { type: "wallet_topup" },
        handler: async (resp) => {
          toast.info("Confirming your payment…")
          try {
            await userAPI.verifyWalletTopupPayment({
              razorpayOrderId: resp?.razorpay_order_id,
              razorpayPaymentId: resp?.razorpay_payment_id,
              razorpaySignature: resp?.razorpay_signature,
              amount: value,
            })
            toast.success(`${money(value)} added to your wallet`)
          } catch (err) {
            toast.error(messageOf(err, "We couldn't confirm this payment. If money left your account, contact us from Help."))
          }
          onAdded()
        },
        onError: (err) => {
          if (err?.code !== "PAYMENT_CANCELLED") toast.error(err?.description || "Payment failed. Please try again.")
        },
      })
    } catch (err) {
      setBusy(false)
      toast.error(messageOf(err, "Could not start the payment. Please try again."))
    }
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Add money">
      <form className="ac-sheet" onSubmit={pay} noValidate>
        <TextField
          label="Amount"
          variant="outlined"
          inputMode="numeric"
          autoComplete="off"
          leading="₹"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value.replace(/\D/g, "").slice(0, 7))
            setError("")
          }}
          error={error}
          hint={`From ${money(min)} to ${money(max)}`}
        />
        {quick.length > 0 && (
          <div className="ac-amounts">
            {quick.map((n) => (
              <Chip
                key={n}
                selected={Number(amount) === n}
                onClick={() => {
                  setAmount(String(n))
                  setError("")
                }}
              >
                {money(n)}
              </Chip>
            ))}
          </div>
        )}
        <Button type="submit" loading={busy}>
          Continue to pay
        </Button>
      </form>
    </BottomSheet>
  )
}

export default function FoodWallet() {
  const [state, setState] = useState({ status: "loading", wallet: null })
  const [filter, setFilter] = useState("all")
  const [adding, setAdding] = useState(false)

  const load = useCallback(async () => {
    try {
      // Asked directly: userAPI.getWallet answers from memory for a few seconds,
      // which would hide a top-up that has just gone through.
      const wallet = bodyOf(await apiClient.get("/food/user/wallet", { contextModule: "user" }))?.wallet
      setState({ status: "ready", wallet: wallet || {} })
    } catch {
      setState((s) => (s.wallet ? s : { status: "error", wallet: null }))
    }
  }, [])
  useEffect(() => {
    load()
  }, [load])

  const retry = () => {
    setState({ status: "loading", wallet: null })
    load()
  }

  if (state.status === "error") {
    return (
      <AccountPage title="Wallet">
        <ErrorState title="Your wallet didn't load" onRetry={retry} />
      </AccountPage>
    )
  }

  const w = state.wallet
  const all = Array.isArray(w?.transactions) ? w.transactions : []
  const list = filter === "all" ? all : all.filter((t) => t.type === filter)
  const limits = { min: Number(w?.topupLimits?.min) || 1, max: Number(w?.topupLimits?.max) || 50000 }

  return (
    <AccountPage title="Wallet">
      {!w ? (
        <div className="ac-stack" role="status" aria-label="Loading your wallet">
          <SkeletonBox height={158} radius={24} />
          <SkeletonBox height={240} radius={20} />
        </div>
      ) : (
        <>
          <section className="ac-balance" aria-label="Wallet balance">
            <small>Ongo wallet balance</small>
            <b>{money(w.balance)}</b>
            <small>Pay with it on food and Mart orders</small>
            <button type="button" onClick={() => setAdding(true)}>
              <Plus aria-hidden="true" />
              Add money
            </button>
          </section>

          <Panel title="History">
            {all.length === 0 ? (
              <EmptyState icon={Wallet} title="Nothing here yet" subtitle="Money you add, spend or get back shows here." />
            ) : (
              <>
                <div className="ac-filters" role="toolbar" aria-label="Filter history">
                  {FILTERS.map(([id, label]) => (
                    <Chip key={id} selected={filter === id} onClick={() => setFilter(id)}>
                      {label}
                    </Chip>
                  ))}
                </div>
                {list.length === 0 && <p className="ac-muted" style={{ marginTop: 16 }}>Nothing in this list yet.</p>}
                <ul className="ac-tx">
                  {list.map((t) => {
                    const kind = KIND[t.type] || KIND.addition
                    const out = t.type === "deduction"
                    const pending = String(t.status || "").toLowerCase()
                    return (
                      <li key={t.id}>
                        <span className="ac-tx__icon" aria-hidden="true">
                          <kind.icon />
                        </span>
                        <span className="ac-tx__text">
                          <b>{t.description || kind.label}</b>
                          <small>
                            {dateTime(t.createdAt || t.date)}
                            {pending && pending !== "completed" ? ` • ${t.status}` : ""}
                          </small>
                        </span>
                        <span className={out ? "ac-tx__amount" : "ac-tx__amount is-in"}>
                          {out ? "−" : "+"}
                          {money(t.amount)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </Panel>
          <AddMoneySheet open={adding} onClose={() => setAdding(false)} limits={limits} onAdded={load} />
        </>
      )}
    </AccountPage>
  )
}
