/**
 * MOUNTED UNDER /food/user, so every child path here is relative.
 *
 * The old app rendered this router at the site root, so its routes were
 * written absolute ('/in-mart'). React Router v6 throws on an absolute child
 * path inside a nested <Routes>, so the leading slash is stripped -- the only
 * change made to this file, and the only one needed to mount it in place.
 */
import { Routes, Route, Navigate, useLocation } from "react-router-dom"
import NextLayout from "../design/shell/NextLayout"
import { PageSkeleton } from "../design/components/skeleton"
import { readShellChoice } from "../design/shell/shellFlag"
import { APP_ROUTE_ALIASES, AliasRedirect } from "../design/shell/routeAliases"
import { lazy as lazyRoute, Suspense as RouteSuspense } from "react"
// Phase 1 review page for the Ongo design system. Unlinked, and lazy so it adds nothing to the main bundle.
const DesignKit = lazyRoute(() => import("../design/DesignKit"))
const MartHome = lazyRoute(() => import("../design/screens/MartHome"))
const MartListing = lazyRoute(() => import("../design/screens/MartListing"))
const MartProduct = lazyRoute(() => import("../design/screens/MartProduct"))
const MartSearch = lazyRoute(() => import("../design/screens/MartSearch"))
const InMart = lazyRoute(() => import("../pages/InMart"))
const InMartProductCategory = lazyRoute(() => import("../pages/InMartProductCategory"))
const ProductSectionPage = lazyRoute(() => import("../pages/ProductSectionPage"))
const MartCategories = lazyRoute(() => import("../design/screens/MartCategories"))
// Phase 3: rebuilt screens render only inside the opt-in shell; the classic layout keeps the current ones.
const FoodHome = lazyRoute(() => import("../design/screens/FoodHome"))
const FoodRestaurant = lazyRoute(() => import("../design/screens/FoodRestaurant"))
const FoodSearch = lazyRoute(() => import("../design/screens/FoodSearch"))
const FoodCart = lazyRoute(() => import("../design/screens/FoodCart"))
const FoodTracking = lazyRoute(() => import("../design/screens/FoodTracking"))
const FoodStore99 = lazyRoute(() => import("../design/screens/FoodStore99"))
const FoodOffers = lazyRoute(() => import("../design/screens/FoodOffers"))
const FoodOrders = lazyRoute(() => import("../design/screens/FoodOrders"))
const FoodProfile = lazyRoute(() => import("../design/screens/FoodProfile"))
const FoodEditProfile = lazyRoute(() => import("../design/screens/FoodEditProfile"))
const FoodAddresses = lazyRoute(() => import("../design/screens/FoodAddresses"))
const FoodAddressForm = lazyRoute(() => import("../design/screens/FoodAddressForm"))
import ProtectedRoute from "@/components/ProtectedRoute"
import AuthRedirect from "@/components/AuthRedirect"
import UserLayout from "./UserLayout"



// Home & Discovery
import Home from "../pages/Home"
import Under250 from "../pages/Under250"
import CategoryPage from "../pages/CategoryPage"
import Restaurants from "../pages/restaurants/Restaurants"
import RestaurantDetails from "../pages/restaurants/RestaurantDetails"
import SearchResults from "../pages/SearchResults"

// Cart
import Cart from "../pages/cart/Cart"

// Orders
import Orders from "../pages/orders/Orders"
import OrderTracking from "../pages/orders/OrderTracking"
import OrderInvoice from "../pages/orders/OrderInvoice"
import UserOrderDetails from "../pages/orders/UserOrderDetails"

// Offers
import Offers from "../pages/Offers"

// Gourmet
import Gourmet from "../pages/Gourmet"

// Top 10
import Top10 from "../pages/Top10"

// Collections
import Collections from "../pages/Collections"
import CollectionDetail from "../pages/CollectionDetail"

// Gift Cards
import GiftCards from "../pages/GiftCards"
import GiftCardCheckout from "../pages/GiftCardCheckout"

// Profile
import Profile from "../pages/profile/Profile"
import EditProfile from "../pages/profile/EditProfile"
import Payments from "../pages/profile/Payments"
import AddPayment from "../pages/profile/AddPayment"
import EditPayment from "../pages/profile/EditPayment"
import Favorites from "../pages/profile/Favorites"
import Settings from "../pages/profile/Settings"
import Coupons from "../pages/profile/Coupons"
import RedeemGoldCoupon from "../pages/profile/RedeemGoldCoupon"
import About from "../pages/profile/About"
import Terms from "../pages/profile/Terms"
import Privacy from "../pages/profile/Privacy"
import Refund from "../pages/profile/Refund"
import Shipping from "../pages/profile/Shipping"
import Cancellation from "../pages/profile/Cancellation"
import SendFeedback from "../pages/profile/SendFeedback"
import ReportSafetyEmergency from "../pages/profile/ReportSafetyEmergency"
import Accessibility from "../pages/profile/Accessibility"
import Logout from "../pages/profile/Logout"

// Auth
import SignIn from "../pages/auth/SignIn"
import OTP from "../pages/auth/OTP"
import AuthCallback from "../pages/auth/AuthCallback"

// Help
import Help from "../pages/help/Help"
import OrderHelp from "../pages/help/OrderHelp"

// Notifications
import Notifications from "../pages/Notifications"

// Wallet
import Wallet from "../pages/Wallet"

// Complaints
import SubmitComplaint from "../pages/complaints/SubmitComplaint"

export default function UserRouter() {
  // ?shell=next opts this browser into the app-style shell (Phase 2 beta);
  // everyone else keeps the classic layout on the same URLs.
  const location = useLocation()
  const nextShell = readShellChoice(location.search) === "next"
  return (
    <Routes>
      <Route element={nextShell ? <NextLayout /> : <UserLayout />}>
        {/* Home & Discovery: open to visitors. Sign-in is asked for at the
            cart, orders and profile, which are protected below. */}
        <Route
          path=""
          element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodHome /></RouteSuspense> : <Home />}
        />
        <Route path="in-mart" element={<RouteSuspense fallback={<PageSkeleton />}>{nextShell ? <MartHome /> : <InMart />}</RouteSuspense>} />
        <Route path="in-mart/categories" element={<RouteSuspense fallback={<PageSkeleton />}><MartCategories /></RouteSuspense>} />

        <Route path="in-mart/search" element={<RouteSuspense fallback={<PageSkeleton />}><MartSearch /></RouteSuspense>} />
        <Route path="in-mart/products/:categorySlug" element={<RouteSuspense fallback={<PageSkeleton />}>{nextShell ? <MartListing /> : <InMartProductCategory />}</RouteSuspense>} />
        <Route path="in-mart/section/:sectionId" element={<RouteSuspense fallback={<PageSkeleton />}>{nextShell ? <MartListing /> : <ProductSectionPage />}</RouteSuspense>} />
        {/* Old demo pages (made-up shops and prices): their links go to the real Mart. */}
        <Route path="in-mart/*" element={<Navigate to="/food/user/in-mart" replace />} />
        <Route path="under-250" element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodStore99 /></RouteSuspense> : <Under250 />} />
        <Route path="category/:category" element={<CategoryPage />} />
        <Route path="restaurants" element={<Restaurants />} />
        <Route path="restaurants/:slug" element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodRestaurant /></RouteSuspense> : <RestaurantDetails />} />
        <Route path="design-kit" element={<RouteSuspense fallback={<PageSkeleton />}><DesignKit /></RouteSuspense>} />
        {/* Local development only (stripped from production builds): the cart without sign-in, to check its layout. */}
        {import.meta.env.DEV && <Route path="dev/cart" element={<RouteSuspense fallback={<PageSkeleton />}><FoodCart /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/order/:orderId" element={<RouteSuspense fallback={<PageSkeleton />}><FoodTracking /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/orders" element={<RouteSuspense fallback={<PageSkeleton />}><FoodOrders demo /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/home" element={<RouteSuspense fallback={<PageSkeleton />}><FoodHome /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/profile" element={<RouteSuspense fallback={<PageSkeleton />}><FoodProfile /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/profile/edit" element={<RouteSuspense fallback={<PageSkeleton />}><FoodEditProfile /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/addresses" element={<RouteSuspense fallback={<PageSkeleton />}><FoodAddresses /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/addresses/new" element={<RouteSuspense fallback={<PageSkeleton />}><FoodAddressForm /></RouteSuspense>} />}
        <Route path="search" element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodSearch /></RouteSuspense> : <SearchResults />} />
        <Route path="product/:id" element={<RouteSuspense fallback={<PageSkeleton />}><MartProduct /></RouteSuspense>} />

        {/* Cart - Protected */}
        <Route
          path="cart"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodCart /></RouteSuspense> : <Cart />}
            </ProtectedRoute>
          }
        />
        {/* The old checkout page was a template that faked orders (setTimeout, local-only, prices x83). */}
        {/* The real checkout is the cart page, so old links land there. */}
        <Route path="cart/checkout" element={<Navigate to="/food/user/cart" replace />} />

        {/* Orders - Protected */}
        <Route
          path="orders"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodOrders /></RouteSuspense> : <Orders />}
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/:orderId"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodTracking /></RouteSuspense> : <OrderTracking />}
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/:orderId/invoice"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <OrderInvoice />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/:orderId/details"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <UserOrderDetails />
            </ProtectedRoute>
          }
        />

        {/* Offers */}
        <Route path="offers" element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodOffers /></RouteSuspense> : <Offers />} />

        {/* Gourmet */}
        <Route path="gourmet" element={<Gourmet />} />

        {/* Top 10 */}
        <Route path="top-10" element={<Top10 />} />

        {/* Collections */}
        <Route path="collections" element={<Collections />} />
        <Route
          path="collections/:id"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <CollectionDetail />
            </ProtectedRoute>
          }
        />

        {/* Gift Cards */}
        <Route path="gift-card" element={<GiftCards />} />
        <Route
          path="gift-card/checkout"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <GiftCardCheckout />
            </ProtectedRoute>
          }
        />

        {/* Profile - Protected */}
        <Route
          path="profile"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodProfile /></RouteSuspense> : <Profile />}
            </ProtectedRoute>
          }
        />
        {/* Delivery addresses: rebuilt screens in the new shell; the classic site had none. */}
        <Route path="addresses" element={nextShell ? <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in"><RouteSuspense fallback={<PageSkeleton />}><FoodAddresses /></RouteSuspense></ProtectedRoute> : <Navigate to="/food/user/profile" replace />} />
        <Route path="addresses/new" element={nextShell ? <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in"><RouteSuspense fallback={<PageSkeleton />}><FoodAddressForm /></RouteSuspense></ProtectedRoute> : <Navigate to="/food/user/profile" replace />} />
        <Route path="addresses/:addressId/edit" element={nextShell ? <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in"><RouteSuspense fallback={<PageSkeleton />}><FoodAddressForm /></RouteSuspense></ProtectedRoute> : <Navigate to="/food/user/profile" replace />} />
        <Route
          path="profile/edit"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodEditProfile /></RouteSuspense> : <EditProfile />}
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/payments"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Payments />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/payments/new"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <AddPayment />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/payments/:id/edit"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <EditPayment />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/favorites"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Favorites />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/settings"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/coupons"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Coupons />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/redeem-gold-coupon"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <RedeemGoldCoupon />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/about"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <About />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/terms"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Terms />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/privacy"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Privacy />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/refund"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Refund />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/shipping"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Shipping />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/cancellation"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Cancellation />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/send-feedback"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <SendFeedback />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/report-safety-emergency"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <ReportSafetyEmergency />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/accessibility"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Accessibility />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile/logout"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Logout />
            </ProtectedRoute>
          }
        />

        {/* Auth */}
        <Route path="auth/sign-in" element={<AuthRedirect module="user"><SignIn /></AuthRedirect>} />
        <Route path="auth/otp" element={<AuthRedirect module="user"><OTP /></AuthRedirect>} />
        <Route path="auth/callback" element={<AuthRedirect module="user"><AuthCallback /></AuthRedirect>} />

        {/* Help */}
        <Route path="help" element={<Help />} />
        <Route path="help/orders/:orderId" element={<OrderHelp />} />

        {/* Notifications - Protected */}
        <Route
          path="notifications"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Notifications />
            </ProtectedRoute>
          }
        />

        {/* Wallet - Protected */}
        <Route
          path="wallet"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <Wallet />
            </ProtectedRoute>
          }
        />

        {/* Complaints - Protected */}
        <Route
          path="complaints/submit/:orderId"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              <SubmitComplaint />
            </ProtectedRoute>
          }
        />

        {/* The app's own paths (share links, notification deep links) -> the website's screens. */}
        {APP_ROUTE_ALIASES.map(([from, to]) => (
          <Route key={from} path={from} element={<AliasRedirect to={to} />} />
        ))}
      </Route>
    </Routes>
  )
}

