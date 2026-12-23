import { NavLink, BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AuthProvider, useAuth } from './auth/AuthContext'

import Home from './pages/Home'

import Login from './pages/Login'

import Register from './pages/Register'

import EmployerJobs from './pages/EmployerJobs'

import EmployerJobForm from './pages/EmployerJobForm'

import JobSeekerProfile from './pages/JobSeekerProfile'

import CompanyProfile from './pages/CompanyProfile'

import JobList from './pages/JobList'

import JobDetails from './pages/JobDetails'
import MyApplications from './pages/MyApplications'
import EmployerApplications from './pages/EmployerApplications'

import './App.css'
 
function Navigation() {

  const { user, logout } = useAuth()

  console.log(user)

  return (
<header className="nav">
<NavLink to="/" className="brand" end>

        Proleed
</NavLink>
<nav>
<NavLink to="/" end>

          Home
</NavLink>
<NavLink to="/jobs">Find jobs</NavLink>

        {user ? (
<>

            {user.role === 'employer' ? (
<>
<NavLink to="/employer/jobs">My jobs</NavLink>
<NavLink to="/employer/company">Company profile</NavLink>
</>

            ) : (
<>
<NavLink to="/profile">My profile</NavLink>
<NavLink to="/applications">Applications</NavLink>
</>

            )}
<button type="button" className="nav-button" onClick={logout}>

              Log out
</button>
</>

        ) : (
<>
<NavLink to="/login">Log in</NavLink>
<NavLink to="/register">Register</NavLink>
</>

        )}
</nav>
</header>

  )

}
 
function JobSeekerRoute({ children }) {

  const { user, loading } = useAuth()
 
  if (loading) return <p className="status">Checking your session…</p>

  if (!user) return <Navigate to="/login" replace />

  if (user.role !== 'jobseeker') return <Navigate to="/" replace />
 
  return children

}
 
function EmployerRoute({ children }) {

  const { user, loading } = useAuth()
 
  if (loading) return <p className="status">Checking your session…</p>

  if (!user) return <Navigate to="/login" replace />

  if (user.role !== 'employer') return <Navigate to="/" replace />
 
  return children

}
 
function AppRoutes() {

  return (
<>
<Navigation />
<main>
<Routes>
<Route path="/" element={<Home />} />
<Route path="/jobs" element={<JobList />} />
<Route path="/jobs/:id" element={<JobDetails />} />
<Route path="/login" element={<Login />} />
<Route path="/register" element={<Register />} />
<Route
            path="/profile"

            element={<JobSeekerRoute><JobSeekerProfile /></JobSeekerRoute>}

          />
<Route
            path="/applications"
            element={<JobSeekerRoute><MyApplications /></JobSeekerRoute>}
          />
<Route

            path="/employer/jobs"

            element={<EmployerRoute><EmployerJobs /></EmployerRoute>}

          />
<Route

            path="/employer/jobs/new"

            element={<EmployerRoute><EmployerJobForm /></EmployerRoute>}

          />
<Route
            path="/employer/jobs/:id/edit"

            element={<EmployerRoute><EmployerJobForm /></EmployerRoute>}

          />
<Route
            path="/employer/jobs/:id/applications"
            element={<EmployerRoute><EmployerApplications /></EmployerRoute>}
          />
<Route

            path="/employer/company"

            element={<EmployerRoute><CompanyProfile /></EmployerRoute>}

          />
<Route path="*" element={<Navigate to="/" replace />} />
</Routes>
</main>
</>

  )

}
 
export default function App() {

  return (
<BrowserRouter>
<AuthProvider>
<AppRoutes />
</AuthProvider>
</BrowserRouter>

  )

}
 