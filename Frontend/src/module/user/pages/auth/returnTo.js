const KEY = "userReturnTo"

/** ProtectedRoute passes the page the customer was heading to; keep it across the OTP step. */
export function rememberReturnTo(from) {
  if (typeof from === "string" && from.startsWith("/food/user/") && !from.startsWith("/food/user/auth/")) {
    sessionStorage.setItem(KEY, from)
  }
}

/** The page to open after signing in: once only, Home when there is none. */
export function takeReturnTo() {
  const to = sessionStorage.getItem(KEY)
  sessionStorage.removeItem(KEY)
  return to || "/food/user"
}
