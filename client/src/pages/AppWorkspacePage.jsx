import RecentTicketsPanel from '../components/RecentTicketsPanel'
import WorkspaceLayout from '../components/WorkspaceLayout'
import { useAuth } from '../context/useAuth'

function getWorkspaceSubtitle(role) {
  if (role === 'admin') {
    return 'Monitor incoming incidents, review active priorities, and coordinate team assignments.'
  }
  if (role === 'developer') {
    return 'Track incidents you reported and review work assigned for investigation.'
  }
  return 'Follow the latest status of incidents you have reported.'
}

export default function AppWorkspacePage() {
  const { user } = useAuth()

  return (
    <WorkspaceLayout
      title={`Welcome back, ${user?.name || 'Member'}`}
      subtitle={getWorkspaceSubtitle(user?.role)}
    >
      <div className="space-y-6">
        <RecentTicketsPanel key={`${user?.id || 'anon'}-${user?.role || 'none'}`} />
      </div>
    </WorkspaceLayout>
  )
}
