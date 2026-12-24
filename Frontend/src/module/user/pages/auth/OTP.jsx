import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, Loader2 } from "lucide-react"
import { authAPI } from "@/lib/api"
import { setAuthData as setUserAuthData } from "@/lib/utils/auth"
import loginBanner from "@/assets/loginbanner.png"
import { takeReturnTo } from "./returnTo"
import "./auth.css"

export default function OTP() {
  const navigate = useNavigate()
  const [otp, setOtp] = useState(["", "", "", "", "", ""])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const [authData, setAuthData] = useState(null)
  const [showNameInput, setShowNameInput] = useState(false)
  const [name, setName] = useState("")
  const [nameError, setNameError] = useState("")
  const [verifiedOtp, setVerifiedOtp] = useState("")
  const [contactInfo, setContactInfo] = useState("")
  const [contactType, setContactType] = useState("phone")
  const inputRefs = useRef([])

  useEffect(() => {
    // Redirect to home if already authenticated
    const isAuthenticated = localStorage.getItem("user_authenticated") === "true"
    if (isAuthenticated) {
      navigate("/food/user", { replace: true })
      return
    }

    // Get auth data from sessionStorage
    const stored = sessionStorage.getItem("userAuthData")
    if (!stored) {
      // No auth data, redirect to sign in
      navigate("/food/user/auth/sign-in", { replace: true })
      return
    }
    const data = JSON.parse(stored)
    setAuthData(data)

    // Handle both phone and email
    if (data.method === "email" && data.email) {
      setContactType("email")
      setContactInfo(data.email)
    } else if (data.phone) {
      setContactType("phone")
      // Extract and format phone number for display
      const phoneMatch = data.phone?.match(/(\+\d+)\s*(.+)/)
      if (phoneMatch) {
        const formattedPhone = `${phoneMatch[1]}-${phoneMatch[2].replace(/\D/g, "")}`
        setContactInfo(formattedPhone)
      } else {
        setContactInfo(data.phone || "")
      }

      // OTP auto-fill removed - user must manually enter OTP
    }

    // Start resend timer (60 seconds)
    setResendTimer(60)
    const timer = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [navigate])

  useEffect(() => {
    // Focus first input on mount
    if (inputRefs.current[0] && !showNameInput) {
      inputRefs.current[0].focus()
    }
  }, [showNameInput])

  const handleChange = (index, value) => {
    // Typing in a filled box replaces its digit; a phone filling in the whole
    // SMS code puts all of it in one box, so spread it across them.
    const digits = value.replace(/\D/g, "")
    if (value && !digits) return
    if (digits.length >= 6) {
      const filled = digits.slice(0, 6).split("")
      setOtp(filled)
      setError("")
      if (!showNameInput) handleVerify(filled.join(""))
      return
    }
    value = digits.length > 1 ? digits.replace(otp[index], "").slice(-1) || otp[index] : digits

    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)
    setError("")

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }

    // Auto-submit when all 6 digits are entered and we are in OTP step
    if (!showNameInput && newOtp.every((digit) => digit !== "") && newOtp.length === 6) {
      handleVerify(newOtp.join(""))
    }
  }

  const handleKeyDown = (index, e) => {
    // Handle backspace
    if (e.key === "Backspace") {
      if (otp[index]) {
        // If current input has value, clear it
        const newOtp = [...otp]
        newOtp[index] = ""
        setOtp(newOtp)
      } else if (index > 0) {
        // If current input is empty, move to previous and clear it
        inputRefs.current[index - 1]?.focus()
        const newOtp = [...otp]
        newOtp[index - 1] = ""
        setOtp(newOtp)
      }
    }
    // Handle paste
    if (e.key === "v" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      navigator.clipboard.readText().then((text) => {
        const digits = text.replace(/\D/g, "").slice(0, 6).split("")
        const newOtp = [...otp]
        digits.forEach((digit, i) => {
          if (i < 6) {
            newOtp[i] = digit
          }
        })
        setOtp(newOtp)
        if (!showNameInput && digits.length === 6) {
          handleVerify(newOtp.join(""))
        } else {
          inputRefs.current[digits.length]?.focus()
        }
      })
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData("text")
    const digits = pastedData.replace(/\D/g, "").slice(0, 6).split("")
    const newOtp = [...otp]
    digits.forEach((digit, i) => {
      if (i < 6) {
        newOtp[i] = digit
      }
    })
    setOtp(newOtp)
    if (!showNameInput && digits.length === 6) {
      handleVerify(newOtp.join(""))
    } else {
      inputRefs.current[digits.length]?.focus()
    }
  }

  const handleVerify = async (otpValue = null) => {
    if (showNameInput) {
      // In name collection step, ignore OTP auto-submit
      return
    }

    const code = otpValue || otp.join("")

    if (code.length !== 6) {
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const phone = authData?.method === "phone" ? authData.phone : null
      const email = authData?.method === "email" ? authData.email : null
      const purpose = authData?.isSignUp ? "register" : "login"

      // First attempt: verify OTP for login/register with user role
      const response = await authAPI.verifyOTP(phone, code, purpose, null, email, "user")
      const data = response?.data?.data || {}

      // If backend tells us this is a new user, ask for name
      if (data.needsName) {
        setShowNameInput(true)
        setVerifiedOtp(code)
        setOtp(["", "", "", "", "", ""])
        setSuccess(false)
        setIsLoading(false)
        return
      }

      // Otherwise, OTP verified and user logged in/registered
      const accessToken = data.accessToken
      const user = data.user

      if (!accessToken || !user) {
        throw new Error("Invalid response from server")
      }

      // Clear auth data from sessionStorage
      sessionStorage.removeItem("userAuthData")

      // Replace old token with new one (handles cross-module login)
      setUserAuthData("user", accessToken, user, data.refreshToken || null)

      // Dispatch custom event for same-tab updates
      window.dispatchEvent(new Event("userAuthChanged"))

      setSuccess(true)

      // Back to the page that asked for sign-in (the cart, say), after a short delay
      setTimeout(() => navigate(takeReturnTo(), { replace: true }), 500)
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to verify OTP. Please try again."
      setError(message)
      // Empty the boxes so the right code can be typed straight away; the
      // focus waits until they are enabled again.
      setOtp(["", "", "", "", "", ""])
      setTimeout(() => inputRefs.current[0]?.focus(), 50)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmitName = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      setNameError("Name is required")
      return
    }

    if (trimmedName.length < 2) {
      setNameError("Name must be at least 2 characters")
      return
    }

    if (!verifiedOtp) {
      setError("OTP verification step missing. Please request a new OTP.")
      return
    }

    setIsLoading(true)
    setError("")
    setNameError("")

    try {
      const phone = authData?.method === "phone" ? authData.phone : null
      const email = authData?.method === "email" ? authData.email : null
      const purpose = authData?.isSignUp ? "register" : "login"

      // Second call with name to auto-register and login
      const response = await authAPI.verifyOTP(phone, verifiedOtp, purpose, trimmedName, email, "user")
      const data = response?.data?.data || {}

      const accessToken = data.accessToken
      const user = data.user

      if (!accessToken || !user) {
        throw new Error("Invalid response from server")
      }

      // Clear auth data from sessionStorage
      sessionStorage.removeItem("userAuthData")

      // Replace old token with new one (handles cross-module login)
      setUserAuthData("user", accessToken, user, data.refreshToken || null)

      // Dispatch custom event for same-tab updates
      window.dispatchEvent(new Event("userAuthChanged"))

      setSuccess(true)

      // Back to the page that asked for sign-in (the cart, say), after a short delay
      setTimeout(() => navigate(takeReturnTo(), { replace: true }), 500)
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to complete registration. Please try again."
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleResend = async () => {
    if (resendTimer > 0) return

    setIsLoading(true)
    setError("")

    try {
      const phone = authData?.method === "phone" ? authData.phone : null
      const email = authData?.method === "email" ? authData.email : null
      const purpose = authData?.isSignUp ? "register" : "login"

      // Call backend to resend OTP
      await authAPI.sendOTP(phone, purpose, email)
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to resend OTP. Please try again."
      setError(message)
    } finally {
      setIsLoading(false)
    }

    // Reset timer to 60 seconds
    setResendTimer(60)
    const timer = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    setOtp(["", "", "", "", "", ""])
    setShowNameInput(false)
    setName("")
    setNameError("")
    setVerifiedOtp("")
    inputRefs.current[0]?.focus()
  }

  if (!authData) {
    return null
  }

  const channel = contactType === "email" ? "email" : "SMS"

  return (
    <main className="au">
      <div className="au-art" aria-hidden="true">
        <img src={loginBanner} alt="" />
      </div>

      <div className="au-panel">
        <div className="au-form">
          <button type="button" className="au-back" onClick={() => navigate("/food/user/auth/sign-in")}>
            <ArrowLeft aria-hidden="true" />
            Change {contactType === "email" ? "email" : "number"}
          </button>

          <header className="au-title">
            <h1>{showNameInput ? "What's your name?" : "Enter the code"}</h1>
            <p>
              {showNameInput ? (
                "Last step. We use it for your orders."
              ) : (
                <>
                  We sent a 6-digit code to <b>{contactInfo}</b>
                </>
              )}
            </p>
          </header>

          {error && (
            <p className="au-error" role="alert">
              {error}
            </p>
          )}

          {!showNameInput ? (
            <>
              <div className="au-otp" role="group" aria-label="6-digit code">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (inputRefs.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    aria-label={`Digit ${index + 1}`}
                    value={digit}
                    onChange={(e) => handleChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={index === 0 ? handlePaste : undefined}
                    disabled={isLoading}
                  />
                ))}
              </div>
              <p className="au-resend">
                {isLoading ? (
                  <Loader2 className="animate-spin" aria-label="Checking the code" />
                ) : resendTimer > 0 ? (
                  <>Didn&apos;t get the {channel}? Resend in {resendTimer}s</>
                ) : (
                  <button type="button" onClick={handleResend}>
                    Resend {channel}
                  </button>
                )}
              </p>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSubmitName()
              }}
            >
              <div className="au-field">
                <label htmlFor="otp-name">Full name</label>
                <input
                  id="otp-name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (nameError) setNameError("")
                  }}
                  disabled={isLoading}
                  placeholder="Enter your name"
                  aria-invalid={Boolean(nameError)}
                />
                {nameError && (
                  <p className="au-error" role="alert">
                    {nameError}
                  </p>
                )}
              </div>
              <button type="submit" className="au-submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin" aria-label="Please wait" /> : "Continue"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
