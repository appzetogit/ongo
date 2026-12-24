import { useState, useEffect, useRef } from "react"
import { Link, useNavigate, useLocation } from "react-router-dom"
import { adminAPI } from "@food/api"
import { setAuthData } from "@food/utils/auth"
import { loadBusinessSettings } from "@food/utils/businessSettings"
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react"
import { OngoLockup, OngoMark } from "../../../../../app/landing/OngoMark"
import "../../../../../app/landing/brandFonts"
import "../../../../../app/landing/landing.css"
import "./admin-login.css"

/**
 * Ongo admin sign-in, in the same brand as ongofood.in: Ongo red, the logo's
 * order riding out of the O, slanted pills. The sign-in itself is unchanged:
 * same checks, same adminAPI.login call, same session storage and redirect.
 * An image uploaded in Business Setup -> Admin login image replaces the
 * illustration.
 */
export default function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [heroImageUrl, setHeroImageUrl] = useState("")
  const submittingRef = useRef(false)

  useEffect(() => {
    const message = location.state?.message
    if (message) {
      setSuccessMessage(message)
      window.history.replaceState({}, document.title, location.pathname)
    }
  }, [location.state?.message, location.pathname])

  useEffect(() => {
    const prev = document.title
    document.title = "Sign in | Ongo Admin"
    let alive = true
    const load = async (force) => {
      try {
        const settings = await loadBusinessSettings({ force })
        if (alive) setHeroImageUrl(settings?.adminLoginImage?.url || "")
      } catch {
        /* keep the illustration */
      }
    }
    load(true)
    const onUpdate = () => load(true)
    window.addEventListener("businessSettingsUpdated", onUpdate)
    return () => {
      alive = false
      document.title = prev
      window.removeEventListener("businessSettingsUpdated", onUpdate)
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccessMessage("")
    if (submittingRef.current) return

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError("Email is required")
      return
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(trimmedEmail)) {
      setError("Please enter a valid email address")
      return
    }
    if (!password) {
      setError("Password is required")
      return
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    submittingRef.current = true
    setIsLoading(true)

    try {
      const response = await adminAPI.login(trimmedEmail, password)
      const data = response?.data?.data || response?.data || {}

      const accessToken = data.accessToken
      const adminUser = data.user || data.admin
      const refreshToken = data.refreshToken ?? null

      if (!accessToken || !adminUser) {
        throw new Error("Invalid response from server")
      }
      if (!refreshToken) {
        throw new Error("Invalid response from server: missing refresh token")
      }
      setAuthData("admin", accessToken, adminUser, refreshToken)
      navigate("/admin/store", { replace: true })
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Login failed. Please check your credentials."
      setError(message)
    } finally {
      setIsLoading(false)
      submittingRef.current = false
    }
  }

  return (
    <div className="ol al">
      <aside className="al-brand" aria-label="Ongo">
        <div className="al-brand-top">
          <OngoLockup onDark />
        </div>
        {heroImageUrl ? (
          <img className="al-brand-photo" src={heroImageUrl} alt="" />
        ) : (
          <div className="al-brand-mark">
            <OngoMark title="" />
          </div>
        )}
        <div className="al-brand-copy">
          <h1>
            Run the whole <em>route.</em>
          </h1>
          <p>Restaurants, stores, riders and every order on its way, all from one place.</p>
        </div>
      </aside>

      <main className="al-main">
        <div className="al-card">
          <h2>Admin sign in</h2>
          <svg className="al-arc" viewBox="0 0 120 14" aria-hidden="true">
            <path d="M2 12 Q60 -2 118 8 Q60 4 2 12 Z" fill="currentColor" />
          </svg>
          <p className="al-sub">Use the email and password for your Ongo admin account.</p>

          <form className="al-form" onSubmit={handleSubmit} noValidate>
            {successMessage && (
              <div role="status" className="al-msg al-msg--ok">
                {successMessage}
              </div>
            )}
            {error && (
              <div role="alert" className="al-msg al-msg--error">
                {error}
              </div>
            )}

            <div className="al-field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                className="al-input"
                type="email"
                inputMode="email"
                placeholder="you@ongofood.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                autoComplete="username"
                required
              />
            </div>

            <div className="al-field">
              <label htmlFor="password">Password</label>
              <div className="al-input-wrap">
                <input
                  id="password"
                  className="al-input al-input--pw"
                  type={showPassword ? "text" : "password"}
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="al-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={isLoading}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="al-row">
              <button
                type="button"
                className="al-link"
                onClick={() => navigate("/admin/forgot-password")}
                disabled={isLoading}
              >
                Forgot password?
              </button>
            </div>

            <button type="submit" className="ol-btn ol-btn--red al-submit" disabled={isLoading}>
              {isLoading ? (
                <span>
                  <Loader2 className="al-spin" aria-hidden="true" style={{ width: 20, height: 20, verticalAlign: -4, marginRight: 8 }} />
                  Signing in…
                </span>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="al-foot">
            <span>
              <ShieldCheck aria-hidden="true" />
              Admins only
            </span>
            <Link to="/" className="al-link">
              <ArrowLeft aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: -3, marginRight: 4 }} />
              ongofood.in
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
