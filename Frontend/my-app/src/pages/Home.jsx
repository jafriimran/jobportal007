import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function Home() {
  const { user, loading } = useAuth()

  if (loading) {
    return <p className="status">Checking your session…</p>
  }

  if (!user) {
    return (
      <section className="panel">
        <h1>Find your next role</h1>
        <p>Create an account as a job seeker or an employer, then sign in to continue.</p>
        <div className="actions">
          <Link className="button" to="/register">
            Create account
          </Link>
          <Link className="button button-secondary" to="/login">
            Log in
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="panel">
      <h1>Welcome, {user.name}</h1>
      <p>
        You are signed in as <strong>{user.email}</strong> ({user.role}).
      </p>
      {user.role === 'employer' ? (
        <div className="actions">
          <Link className="button" to="/employer/jobs">
            Manage jobs
          </Link>
          <Link className="button button-secondary" to="/employer/jobs/new">
            Post a job
          </Link>
        </div>
      ) : (
        <div className="actions">
          <Link className="button" to="/jobs">
            Find jobs
          </Link>
          <Link className="button button-secondary" to="/applications">
            My applications
          </Link>
          <Link className="button button-secondary" to="/profile">
            Complete profile
          </Link>
        </div>
      )}
    </section>
  )
}
