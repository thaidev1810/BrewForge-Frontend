export const isDemoMode = import.meta.env.VITE_ENABLE_MOCK_AUTH === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCK_AUTH !== 'false')

export const isMockServicesMode = import.meta.env.VITE_ENABLE_MOCK_SERVICES === 'true'

/**
 * Seeded test accounts and their shared password are only offered in a local dev build that opts in
 * (VITE_SHOW_SEED_ACCOUNTS=true), or in mock mode where they are fake. Never in a deployed build (Playbook D-05).
 */
export const showSeedAccounts = isDemoMode || (import.meta.env.DEV && import.meta.env.VITE_SHOW_SEED_ACCOUNTS === 'true')
