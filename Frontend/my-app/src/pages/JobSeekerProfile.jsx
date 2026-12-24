import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest as request, downloadFile } from '../api'
 
const emptyProfile = {
  phone: '',
  location: '',
  professionalSummary: '',
  skills: '',
  preferredLocations: '',
  expectedSalary: '',
  employmentPreferences: [],
}
 
const employmentTypes = [
  ['full-time', 'Full-time'],
  ['part-time', 'Part-time'],
  ['contract', 'Contract'],
  ['internship', 'Internship'],
]
 
function toList(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}
 
export default function JobSeekerProfile() {
  const [profile, setProfile] = useState(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [resume, setResume] = useState(null)
  const [resumeFile, setResumeFile] = useState(null)
  const [uploadingResume, setUploadingResume] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
 
  useEffect(() => {
    request('/api/profile')
      .then((data) => {
        const saved = data.profile
        setProfile({
          phone: saved.phone || '',
          location: saved.location || '',
          professionalSummary: saved.professionalSummary || '',
          skills: (saved.skills || []).join(', '),
          preferredLocations: (saved.preferredLocations || []).join(', '),
          expectedSalary: saved.expectedSalary || '',
          employmentPreferences: saved.employmentPreferences || [],
        })
        setResume(saved.resume || null)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])
 
  function updateField(event) {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
  }
 
  function togglePreference(value) {
    setProfile((current) => {
      const selected = current.employmentPreferences.includes(value)
      return {
        ...current,
        employmentPreferences: selected
          ? current.employmentPreferences.filter((item) => item !== value)
          : [...current.employmentPreferences, value],
      }
    })
  }
 
  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
 
    try {
      await request('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profile,
          skills: toList(profile.skills),
          preferredLocations: toList(profile.preferredLocations),
        }),
      })
      setMessage('Profile saved')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function uploadResume(event) {
    event.preventDefault()
    if (!resumeFile) return

    setError('')
    setMessage('')
    setUploadingResume(true)
    const form = event.currentTarget
    const formData = new FormData()
    formData.append('resume', resumeFile)

    try {
      const data = await request('/api/profile/resume', {
        method: 'POST',
        body: formData,
      })
      setResume(data.profile.resume)
      setResumeFile(null)
      form.reset()
      setMessage('Resume uploaded')
    } catch (err) {
      setError(err.message)
    } finally {
      setUploadingResume(false)
    }
  }

  async function downloadOwnResume() {
    setError('')
    try {
      await downloadFile('/api/profile/resume', resume.fileName)
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) {
    return <p className="status">Loading profile…</p>
  }
 
  return (
<section className="jobs-page form-page">
<div className="page-heading">
<div>
<p className="eyebrow">Job seeker</p>
<h1>My profile</h1>
</div>
</div>
 
      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="status">{message}</p> : null}

      <section className="resume-section" aria-labelledby="resume-heading">
        <h2 id="resume-heading">Resume</h2>
        {resume ? (
          <div className="resume-current">
            <span>{resume.fileName}</span>
            <button
              className="button-secondary"
              type="button"
              onClick={downloadOwnResume}
            >
              Download
            </button>
          </div>
        ) : (
          <p className="status">No resume uploaded yet.</p>
        )}
        <form className="resume-form" onSubmit={uploadResume}>
          <label>
            Upload a resume (PDF, DOC, or DOCX; max 5 MB)
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => {
                setResumeFile(event.target.files?.[0] || null)
                setError('')
                setMessage('')
              }}
            />
          </label>
          <button
            className="button"
            type="submit"
            disabled={!resumeFile || uploadingResume}
          >
            {uploadingResume ? 'Uploading…' : resume ? 'Replace resume' : 'Upload resume'}
          </button>
        </form>
      </section>

      <form className="job-form" onSubmit={saveProfile}>
        <div className="form-row">
<label>
            Phone
<input
              type="text"
              name="phone"
              value={profile.phone}
              onChange={updateField}
              placeholder="416-555-0100"
            />
</label>
 
          <label>
            Location
<input
              type="text"
              name="location"
              value={profile.location}
              onChange={updateField}
              placeholder="Toronto, Ontario"
            />
</label>
</div>
 
        <label>
          Professional summary
<textarea
            name="professionalSummary"
            value={profile.professionalSummary}
            onChange={updateField}
            rows="5"
            placeholder="Describe your experience and what you are looking for."
          />
</label>
 
        <label>
          Skills
<input
            type="text"
            name="skills"
            value={profile.skills}
            onChange={updateField}
            placeholder="React, JavaScript, CSS"
          />
</label>
 
        <label>
          Preferred job locations
<input
            type="text"
            name="preferredLocations"
            value={profile.preferredLocations}
            onChange={updateField}
            placeholder="Toronto, Remote"
          />
</label>
 
        <label>
          Expected salary
<input
            type="text"
            name="expectedSalary"
            value={profile.expectedSalary}
            onChange={updateField}
            placeholder="$70k - $85k"
          />
</label>
 
        <fieldset>
<legend>Employment preferences</legend>
          {employmentTypes.map(([value, label]) => (
<label className="choice" key={value}>
<input
                type="checkbox"
                checked={profile.employmentPreferences.includes(value)}
                onChange={() => togglePreference(value)}
              />
              {label}
</label>
          ))}
</fieldset>
 
        <div className="form-actions">
<button className="button" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save profile'}
</button>
<Link className="button-secondary" to="/">
            Cancel
</Link>
</div>
</form>
</section>
  )
}