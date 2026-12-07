import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { dashboardPath, roleConfig } from '@/constants/roles'

/** After signing in, go back to the page the session ended on when it belongs to this role; otherwise to the role's dashboard. */
export function PublicRoute() {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth)
  const location = useLocation()
  if (!isAuthenticated || !user) return <Outlet />
  const from = (location.state as { from?: string } | null)?.from
  const back = from && from.startsWith(roleConfig[user.role].prefix) ? from : dashboardPath(user.role)
  return <Navigate to={back} replace />
}
