import { useEffect } from "react"

/**
 * Browser tab titles: "Wallet | Ongo". The shell names every fixed page; pages
 * whose name comes from data (a restaurant, a product) name themselves with
 * `usePageTitle`, and `shellTitle` returns null for those.
 */
const TITLES = {
  "/": "Order food online",
  "/in-mart": "Mart",
  "/in-mart/categories": "Mart categories",
  "/in-mart/search": "Search Mart",
  "/under-250": "99 Store",
  "/restaurants": "Restaurants",
  "/gourmet": "Gourmet",
  "/top-10": "Top 10",
  "/search": "Search",
  "/offers": "Offers",
  "/cart": "Cart",
  "/orders": "Your orders",
  "/profile": "Profile",
  "/profile/edit": "Edit profile",
  "/profile/favorites": "Favourites",
  "/profile/coupons": "Coupons",
  "/profile/about": "About Ongo",
  "/profile/terms": "Terms and conditions",
  "/profile/privacy": "Privacy policy",
  "/profile/refund": "Refund policy",
  "/profile/shipping": "Shipping policy",
  "/profile/cancellation": "Cancellation policy",
  "/profile/report-safety-emergency": "Report a safety issue",
  "/addresses": "Addresses",
  "/addresses/new": "Add address",
  "/wallet": "Wallet",
  "/notifications": "Notifications",
  "/help": "Help",
  "/refer": "Invite friends",
  "/auth/sign-in": "Sign in",
  "/auth/otp": "Enter your code",
}
const NAMES_ITSELF = /^\/(restaurants|product|in-mart\/(products|section))\/[^/]+$/

export function shellTitle(relPath) {
  const path = relPath.replace(/\/+$/, "") || "/"
  if (NAMES_ITSELF.test(path)) return null
  if (Object.hasOwn(TITLES, path)) return TITLES[path]
  if (/^\/orders\/[^/]+$/.test(path)) return "Order details"
  if (/^\/help\/orders\/[^/]+$/.test(path)) return "Order help"
  if (/^\/addresses\/[^/]+\/edit$/.test(path)) return "Edit address"
  return ""
}

/** null leaves the title alone; "" shows just the brand. */
export function usePageTitle(title) {
  useEffect(() => {
    if (title === null) return
    // Tells the admin settings loader (businessSettings.updateTitle) not to replace it.
    document.documentElement.dataset.ownTitle = "1"
    document.title = title ? `${title} | Ongo` : "Ongo"
  }, [title])
}
