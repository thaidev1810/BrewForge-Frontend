import { authTransport } from '@/services/apiClient'

// A push subscription belongs to a browser, not to the token in this tab.
// Remove it at account boundaries so a signed-out browser cannot receive the previous user's content.
let pending: Promise<void> = Promise.resolve()
export function detachBrowserPush(accessToken?: string | null): Promise<void> {
  pending = pending.catch(() => undefined).then(async () => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
    const registration = await navigator.serviceWorker.getRegistration()
    const worker = registration?.active ?? registration?.waiting ?? registration?.installing
    if (!registration || !worker || new URL(worker.scriptURL).pathname !== '/push-worker.js') return
    const subscription = await registration.pushManager.getSubscription()
    // Disable delivery locally first, even if the old server identity is already revoked.
    if (subscription) await subscription.unsubscribe().catch(() => false)
    for (const notification of await registration.getNotifications().catch(() => [])) notification.close()
    if (subscription && accessToken) {
      await authTransport.delete('/me/push-subscriptions', {
        params: { endpoint: subscription.endpoint }, headers: { Authorization: `Bearer ${accessToken}` }, timeout: 3000,
      }).catch(() => undefined)
    }
  }).catch(() => undefined)
  return pending
}
