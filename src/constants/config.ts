export const isDemoMode = false
export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5113/api/v1').replace(/\/$/, '')
// Unrouted legacy demos cannot opt production into mocks.
export const isMockServicesMode = false
