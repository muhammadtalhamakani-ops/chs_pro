import { useState } from 'react'
import { createWorker } from 'tesseract.js'
import './ComplaintRegister.css'

const complaintFields = [
  { key: 'name', label: 'Full name', type: 'text' },
  { key: 'contactNumber', label: 'Contact number', type: 'tel' },
  { key: 'houseNumber', label: 'House number', type: 'text' },
  { key: 'streetBlock', label: 'Street / block', type: 'text' },
  { key: 'category', label: 'Category', type: 'select', options: ['Water', 'Electricity', 'Security', 'Maintenance', 'Cleaning', 'Other'] },
  { key: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'] },
  { key: 'subject', label: 'Subject', type: 'text' },
  { key: 'description', label: 'Describe the issue', type: 'textarea' },
  { key: 'picture', label: 'Upload picture', type: 'file' },
]

function ComplaintRegister() {
  const [activeTab, setActiveTab] = useState('register')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [complaintId, setComplaintId] = useState('')
  const [trackingId, setTrackingId] = useState('')
  const [trackedComplaint, setTrackedComplaint] = useState(null)
  const [trackingError, setTrackingError] = useState('')
  const [isTracking, setIsTracking] = useState(false)
  const [isReadingComplaintId, setIsReadingComplaintId] = useState(false)
  const [complaintIdReadMessage, setComplaintIdReadMessage] = useState('')

  async function submitComplaint(event) {
    event.preventDefault()
    const form = event.currentTarget
    setIsSubmitting(true)
    setError('')

    try {
      const response = await fetch('/api/complaints', {
        method: 'POST',
        body: new FormData(form),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      form.reset()
      setComplaintId(data.complaintId)
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit your complaint.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function trackComplaint(event) {
    event.preventDefault()
    const form = event.currentTarget
    setIsTracking(true)
    setTrackingError('')
    setTrackedComplaint(null)

    try {
      const response = await fetch(`/api/complaints/track/${encodeURIComponent(trackingId.trim())}`, {
        method: 'POST',
        body: new FormData(form),
      })
      const data = response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : null
      if (!response.ok) throw new Error(data?.error || 'Complaint tracking service is unavailable. Please try again shortly.')
      setTrackedComplaint(data)
    } catch (requestError) {
      setTrackingError(requestError.message || 'Unable to find the complaint.')
    } finally {
      setIsTracking(false)
    }
  }

  async function readComplaintIdFromScreenshot(event) {
    const image = event.target.files?.[0]
    if (!image) return

    setIsReadingComplaintId(true)
    setComplaintIdReadMessage('Reading complaint ID from screenshot...')
    setTrackingError('')

    let worker
    try {
      worker = await createWorker('eng')
      const { data } = await worker.recognize(image)
      const match = data.text.match(/CHS\s*[-_]?\s*(\d{1,6})/i)

      if (!match) {
        setComplaintIdReadMessage('No CHS complaint ID was found. Enter the ID manually.')
        return
      }

      const detectedId = `CHS-${match[1].padStart(6, '0')}`
      setTrackingId(detectedId)
      setComplaintIdReadMessage(`Complaint ID ${detectedId} was added.`)
    } catch {
      setComplaintIdReadMessage('Unable to read this image. Enter the ID manually.')
    } finally {
      if (worker) await worker.terminate()
      setIsReadingComplaintId(false)
    }
  }

  return (
    <main className="complaint-page">
      <section className="complaint-form-shell" aria-labelledby="complaint-title">
        <div className="complaint-brand">CHSS</div>
        <p className="complaint-eyebrow">COMMUNITY SUPPORT</p>
        <h1 id="complaint-title">Community complaints</h1>
        <p className="complaint-intro">Register an issue or check the latest progress on a previous request.</p>
        <div className="complaint-tabs" role="tablist" aria-label="Complaint actions">
          <button type="button" role="tab" aria-selected={activeTab === 'register'} className={activeTab === 'register' ? 'active' : ''} onClick={() => setActiveTab('register')}>Register complaint</button>
          <button type="button" role="tab" aria-selected={activeTab === 'track'} className={activeTab === 'track' ? 'active' : ''} onClick={() => setActiveTab('track')}>Track complaint</button>
        </div>
        {activeTab === 'register' ? (
          <>
            {error && <p className="complaint-message error" role="alert">{error}</p>}
            <form className="complaint-form" onSubmit={submitComplaint}>
          {complaintFields.map((field) => (
            <label className={`complaint-field ${field.type === 'textarea' || field.type === 'file' ? 'wide' : ''}`} key={field.key}>
              <span>{field.label}{['name', 'contactNumber', 'houseNumber', 'category', 'subject', 'description'].includes(field.key) && ' *'}</span>
              {field.type === 'select' ? (
                <select name={field.key} defaultValue="" required={field.key === 'category'}>
                  <option value="" disabled>Select {field.label.toLowerCase()}</option>
                  {field.options.map((option) => <option key={option}>{option}</option>)}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea name={field.key} rows="5" required />
              ) : (
                <input
                  name={field.key}
                  type={field.type}
                  accept={field.type === 'file' ? 'image/*' : undefined}
                  required={['name', 'contactNumber', 'houseNumber', 'subject'].includes(field.key)}
                />
              )}
            </label>
          ))}
          <button className="complaint-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit complaint'}
          </button>
        </form>
          </>
        ) : (
          <section className="complaint-track-panel" aria-labelledby="tracking-title">
            <h2 id="tracking-title">Track a complaint</h2>
            <p>Enter the complaint ID shared after you submitted your request.</p>
            <form className="complaint-track-form" onSubmit={trackComplaint}>
              <input value={trackingId} onChange={(event) => setTrackingId(event.target.value)} placeholder="CHS-000004" required />
              <label className="complaint-track-upload">
                <span>Complaint ID screenshot</span>
                <input
                  name="complaintIdScreenshot"
                  type="file"
                  accept="image/*"
                  onChange={readComplaintIdFromScreenshot}
                />
                {complaintIdReadMessage && (
                  <small className="complaint-id-read-status" role="status">
                    {isReadingComplaintId ? 'Reading screenshot...' : complaintIdReadMessage}
                  </small>
                )}
              </label>
              <button className="complaint-submit" type="submit" disabled={isTracking}>{isTracking ? 'Checking...' : 'Track complaint'}</button>
            </form>
            {trackingError && <p className="complaint-message error" role="alert">{trackingError}</p>}
            {trackedComplaint && (
              <div className="complaint-details" role="status">
                <p className="complaint-details-id">{trackedComplaint.complaintId}</p>
                <dl>
                  <div><dt>Status</dt><dd>{trackedComplaint.status}</dd></div>
                  <div><dt>Category</dt><dd>{trackedComplaint.category || '-'}</dd></div>
                  <div><dt>House</dt><dd>{trackedComplaint.houseNumber || '-'}</dd></div>
                  <div><dt>Subject</dt><dd>{trackedComplaint.subject || '-'}</dd></div>
                  {trackedComplaint.picture && (
                    <div className="wide">
                      <dt>Uploaded complaint picture</dt>
                      <dd>
                        <a
                          className="complaint-uploaded-image-link"
                          href={trackedComplaint.picture}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img
                            className="complaint-uploaded-image"
                            src={trackedComplaint.picture}
                            alt={`Uploaded picture for ${trackedComplaint.complaintId}`}
                          />
                        </a>
                      </dd>
                    </div>
                  )}
                  {trackedComplaint.complaintIdScreenshot && (
                    <div><dt>ID screenshot</dt><dd><a href={trackedComplaint.complaintIdScreenshot} target="_blank" rel="noreferrer">View screenshot</a></dd></div>
                  )}
                  <div className="wide"><dt>Latest remark</dt><dd>{trackedComplaint.remark || 'No remarks have been added yet.'}</dd></div>
                </dl>
              </div>
            )}
            <p className="complaint-regards">Thank you for helping us keep the community well maintained.<br />Regards,<br />CHSS Management</p>
          </section>
        )}
      </section>
      {complaintId && (
        <div className="complaint-success-backdrop" role="presentation" onMouseDown={() => setComplaintId('')}>
          <section className="complaint-success-modal" role="dialog" aria-modal="true" aria-labelledby="complaint-success-title" onMouseDown={(event) => event.stopPropagation()}>
            <p className="complaint-eyebrow">COMPLAINT RECEIVED</p>
            <h2 id="complaint-success-title">Your complaint ID</h2>
            <strong>{complaintId}</strong>
            <p>Please keep this ID to track your complaint status and remarks.</p>
            <button className="complaint-submit" type="button" onClick={() => setComplaintId('')}>Done</button>
          </section>
        </div>
      )}
    </main>
  )
}

export default ComplaintRegister