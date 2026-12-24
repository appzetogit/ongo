import { useEffect, useState } from "react"
import { useLocation as useUserLocation } from "../../hooks/useLocation"
import { useZone } from "../../hooks/useZone"

/**
 * The customer's delivery zone, and whether the page can load its lists yet.
 *
 * With no location there is no zone to wait for. With one, wait for the lookup
 * so the lists don't flash every zone's restaurants first -- but never for more
 * than 4s, so a failed lookup can't leave the page empty.
 */
export function useDeliveryZone() {
  const { location, loading: locating } = useUserLocation()
  const lat = Number(location?.latitude)
  const lng = Number(location?.longitude)
  const { zoneId, zoneStatus, isOutOfService } = useZone(location)
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)
  const noLocation = !hasCoords && !locating

  const [waitOver, setWaitOver] = useState(false)
  useEffect(() => {
    if (noLocation || zoneId) return undefined
    const t = setTimeout(() => setWaitOver(true), 4000)
    return () => clearTimeout(t)
  }, [noLocation, zoneId])

  return {
    location,
    lat,
    lng,
    zoneId: isOutOfService ? null : zoneId,
    isOutOfService,
    zoneReady: noLocation || Boolean(zoneId) || zoneStatus === "OUT_OF_SERVICE" || zoneStatus === "NO_LOCATION" || waitOver,
  }
}
