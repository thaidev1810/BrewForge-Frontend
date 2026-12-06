import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
let removed = 0, closed = 0, registrations = 0, deletes = 0
const subscription = { endpoint: 'https://push.example.invalid/TEST_ONLY', unsubscribe: async () => { removed++; return true } }
const registration = { active: { scriptURL: 'http://localhost/push-worker.js' }, pushManager: { getSubscription: async () => subscription }, getNotifications: async () => [{ close: () => { closed++ } }] }
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { serviceWorker: { getRegistration: async () => { registrations++; return registration } } } })
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => null, setItem() {}, removeItem() {} } })
try {
  const { store } = await server.ssrLoadModule('/src/app/store.ts')
  const { login, signOut } = await server.ssrLoadModule('/src/features/auth/authSlice.ts')
  const { authTransport } = await server.ssrLoadModule('/src/services/apiClient.ts')
  let refuseDelete = false
  authTransport.defaults.adapter = async config => {
    if (config.method === 'delete') { deletes++; if (refuseDelete) throw new Error('TEST_ONLY network refusal') }
    const user = { id: 91, username: 'TEST_ONLY', fullName: 'TEST_ONLY', email: 'synthetic@example.invalid', role: 'TRAINER', branchId: 1, status: 'ACTIVE', permissions: [] }
    return { config, status: 200, statusText: 'OK', headers: {}, data: config.url === '/auth/login' ? { accessToken: 'TEST_ONLY', refreshToken: 'TEST_ONLY', user } : config.url === '/auth/me' ? user : {} }
  }
  await store.dispatch(login({ username: 'TEST_ONLY', password: 'TEST_ONLY' }))
  assert.equal(store.getState().auth.status, 'authenticated')
  removed = 0; closed = 0
  await store.dispatch(signOut())
  assert.equal(removed, 1); assert.equal(closed, 1); assert.equal(deletes, 1)
  console.log('PASS logout removes this browser push endpoint and closes existing notifications')
  refuseDelete = true
  await store.dispatch(login({ username: 'TEST_ONLY', password: 'TEST_ONLY' }))
  const count = removed; await store.dispatch(signOut())
  assert.equal(removed, count + 1); assert.equal(store.getState().auth.status, 'unauthenticated')
  console.log('PASS failed server unsubscribe still disables browser subscription and signs out locally')
  registration.active.scriptURL = 'http://localhost/unrelated-worker.js'
  const before = removed; await store.dispatch(login({ username: 'TEST_ONLY', password: 'TEST_ONLY' })); await store.dispatch(signOut())
  assert.equal(removed, before)
  console.log('PASS unrelated service worker subscriptions are retained')
  registration.active.scriptURL = 'http://localhost/push-worker.js'
  const previous = removed; await store.dispatch(login({ username: 'TEST_ONLY', password: 'TEST_ONLY' }))
  assert.equal(removed, previous + 1); assert.ok(registrations > 0)
  console.log('PASS fresh account login detaches leftover prior-browser subscription before authentication')
  console.log('Completed 4 push/session checks with TEST_ONLY browser/HTTP adapters; no provider calls.')
} finally { await server.close() }
