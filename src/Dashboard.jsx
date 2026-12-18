import { Fragment, useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { TableFilters, TablePagination, toDateKey, useTableControls } from './TableControls'
import './Dashboard.css'

const icons = {
  grid: 'M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z',
  user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.4 0-8 2.24-8 5v1h16v-1c0-2.76-3.6-5-8-5Z',
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10.5Z',
  users:
    'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-1a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3.3 3.1-6 7-6s7 2.7 7 6v1H2v-1Zm14.5-5c2.9.4 5.5 2.6 5.5 5v1h-4.2c.1-.3.2-.6.2-1 0-2-1.1-3.7-2.8-5H16.5Z',
  flag: 'M5 3v18h2v-7h9l-2-4 2-4H7V3H5Z',
  qr: 'M3 3h8v8H3V3Zm2 2v4h4V5H5Zm8-2h8v8h-8V3Zm2 2v4h4V5h-4ZM3 13h8v8H3v-8Zm2 2v4h4v-4H5Zm10-2h2v2h-2v-2Zm4 0h2v6h-6v-2h4v-4Zm-4 4h2v4h-2v-4Z',
  card: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1 3v2h4V8H4Zm0 4v2h9v-2H4Z',
  vehicle: 'M5 16h14l-1.3-5H6.3L5 16Zm2.1-7h9.8l-1.5-3H8.6l-1.5 3ZM4 16v-1.5L5.8 7A2 2 0 0 1 7.7 5h8.6a2 2 0 0 1 1.9 2l1.8 7.5V16h1v2h-2v1h-2v-1H8v1H6v-1H4v-2h1Zm2 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm12 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  receipt:
    'M6 2h12l1 20-3-2-3 2-3-2-3 2-1-20Zm2 5v2h8V7H8Zm0 4v2h8v-2H8Z',
  archive:
    'M3 4h18v4H3V4Zm1 6h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V10Zm5 3v2h6v-2H9Z',
  search: 'M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm8.7 15.3-4.1-4.1',
  bell: 'M12 2a6 6 0 0 0-6 6v3.5L4 15v1h16v-1l-2-3.5V8a6 6 0 0 0-6-6Zm0 20a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22Z',
  arrow: 'M13 5l7 7-7 7M5 12h14',
  logout:
    'M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5v-2H6V6h4V4Zm4.6 3.4 4.6 4.6-4.6 4.6-1.4-1.4 2.2-2.2H8v-2h7.4l-2.2-2.2 1.4-1.4Z',
  userPlus: 'M10 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.4 0-8 2.24-8 5v1h11.6A7 7 0 0 1 10 14Zm9 0v3h3v2h-3v3h-2v-3h-3v-2h3v-3h2Z',
}

function Icon({ name, className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  )
}

const navGroups = [
  {
    label: 'Overview',
    items: [{ key: 'dashboard', label: 'Dashboard', icon: 'grid' }],
  },
  {
    label: 'Site Operations',
    items: [
      { key: 'visitors', label: 'Visitor Register', icon: 'user' },
      { key: 'owners', label: 'Owners Detail', icon: 'home' },
      { key: 'staff', label: 'Staff & Workers Detail', icon: 'users' },
      { key: 'id-card', label: 'ID Card Maker', icon: 'card' },
    ],
  },
  {
    label: 'Complaint Operations',
    items: [
      { key: 'complaints', label: 'Complaint Tracking', icon: 'flag' },
      { key: 'complaint-qr', label: 'Complaint QR Code', icon: 'qr' },
    ],
  },
  {
    label: 'Maintenance Operations',
    items: [
      { key: 'maintenance', label: 'Maintenance Receipt', icon: 'receipt' },
      { key: 'receipts', label: 'Receipts Record', icon: 'archive' },
    ],
  },
]

const stats = [
  {
    label: 'Total visitors',
    value: '0',
    sub: 'All months combined',
    icon: 'users',
    tone: 'teal',
  },
  {
    label: 'Visitors this month',
    value: '0',
    sub: 'Total registered visitors',
    icon: 'user',
    tone: 'blue',
  },
  {
    label: 'Registered owners',
    value: '0',
    sub: 'All registered owners',
    icon: 'home',
    tone: 'purple',
  },
  {
    label: 'Pending complaints',
    value: '0',
    sub: '0 marked high priority',
    icon: 'flag',
    tone: 'warn',
  },
  {
    label: 'ID cards issued',
    value: '0',
    sub: 'All issued ID cards',
    icon: 'card',
    tone: 'green',
  },
]

const gateColors = ['#3478d4', '#8b5cc7', '#22a88a', '#e6a23c', '#d65b9c', '#3d9db3']

const quickActions = [
  { label: 'Register visitor', icon: 'userPlus' },
  { label: 'Generate ID card', icon: 'card' },
  { label: 'Log complaint', icon: 'flag' },
  { label: 'Record maintenance receipt', icon: 'receipt' },
]

const pageMeta = {
  dashboard: { title: 'Dashboard', section: 'Secure-Gate System' },
  visitors: { title: 'Visitor Register', section: 'Site Operations' },
  owners: { title: 'Owners Detail', section: 'Site Operations' },
  staff: { title: 'Staff & Workers Detail', section: 'Site Operations' },
  'id-card': { title: 'ID Card Maker', section: 'Site Operations' },
  complaints: { title: 'Complaint Tracking', section: 'Complaint Operations' },
  'complaint-qr': { title: 'Complaint QR Code', section: 'Complaint Operations' },
  maintenance: { title: 'Maintenance Receipt', section: 'Maintenance Operations' },
  receipts: { title: 'Receipts Record', section: 'Maintenance Operations' },
}

const visitorColumns = [
  { key: 'cnic', label: 'CNIC' },
  { key: 'englishName', label: 'English Name' },
  { key: 'fatherName', label: 'Father Name' },
  { key: 'countryOfStay', label: 'Country of Stay' },
  { key: 'gender', label: 'Gender' },
  { key: 'dateOfBirth', label: 'Date of Birth' },
  { key: 'dateOfIssue', label: 'Date of Issue' },
  { key: 'dateOfExpiry', label: 'Date of Expiry' },
  { key: 'purposeOfVisit', label: 'Purpose of Visit' },
  { key: 'houseNumber', label: 'House Number' },
  { key: 'phoneNumber', label: 'Phone Number' },
  { key: 'visitorType', label: 'Visitor Type' },
  { key: 'visitorStatus', label: 'Visitor Status' },
  { key: 'entryDate', label: 'Entry Date' },
  { key: 'entryTime', label: 'Entry Time' },
]

const hiddenVisitorFields = new Set(['_id', 'id', '__v', 'v', 'name', 'owneremail', 'createdat', 'updatedat', 'createdbyemail'])

const ownerFields = [
  { key: 'name', label: 'Name', type: 'text' },
  { key: 'fatherName', label: 'Father Name', type: 'text' },
  { key: 'cnicNumber', label: 'CNIC Number', type: 'text' },
  { key: 'dateOfBirth', label: 'Date of Birth', type: 'date' },
  { key: 'cnicExpiryDate', label: 'CNIC Expiry Date', type: 'date' },
  { key: 'contactNumber', label: 'Contact Number', type: 'tel' },
  { key: 'houseNumber', label: 'House Number', type: 'text' },
  { key: 'streetBlock', label: 'Street / Block', type: 'text' },
  { key: 'passportPhoto', label: 'Passport Size Picture', type: 'file' },
  { key: 'jamatCardPhoto', label: 'Jamat Card Picture', type: 'file' },
  { key: 'cnicFrontPhoto', label: 'CNIC Front Picture', type: 'file' },
  { key: 'cnicBackPhoto', label: 'CNIC Back Picture', type: 'file' },
]

const hiddenOwnerFields = new Set([
  '_id',
  'id',
  '__v',
  'v',
  'createdat',
  'updatedat',
  'owneremail',
  'cnic',
  'blocktower',
  'isactive',
  'cnicphotourl',
  'passportphotourl',
  'jamaatcardphotourl',
  'jamatcardphotourl',
])

const staffFields = [
  { key: 'name', label: 'Name', type: 'text' },
  { key: 'fatherName', label: 'Father Name', type: 'text' },
  { key: 'cnicNumber', label: 'CNIC Number', type: 'text' },
  { key: 'dateOfBirth', label: 'Date of Birth', type: 'date' },
  { key: 'cnicExpiryDate', label: 'CNIC Expiry Date', type: 'date' },
  { key: 'contactNumber', label: 'Contact Number', type: 'tel' },
  { key: 'houseNumber', label: 'House Number', type: 'text' },
  { key: 'streetBlock', label: 'Street / Block', type: 'text' },
  { key: 'workerType', label: 'Staff / Worker Type', type: 'text' },
  { key: 'companyName', label: 'Company Name', type: 'text' },
  { key: 'joiningDate', label: 'Joining Date', type: 'date' },
  { key: 'passportPhoto', label: 'Passport Size Picture', type: 'file' },
  { key: 'cnicFrontPhoto', label: 'CNIC Front Picture', type: 'file' },
  { key: 'cnicBackPhoto', label: 'CNIC Back Picture', type: 'file' },
]

const complaintColumns = [
  { key: 'complaintId', label: 'Complaint ID' },
  { key: 'name', label: 'Name' },
  { key: 'contactNumber', label: 'Contact Number' },
  { key: 'houseNumber', label: 'House Number' },
  { key: 'streetBlock', label: 'Street / Block' },
  { key: 'category', label: 'Category' },
  { key: 'priority', label: 'Priority' },
  { key: 'subject', label: 'Subject' },
  { key: 'description', label: 'Description' },
  { key: 'picture', label: 'Picture', type: 'file' },
  { key: 'status', label: 'Status' },
  { key: 'remark', label: 'Remark' },
]

function getVisitorFieldValue(visitor, field) {
  const matchingField = Object.keys(visitor).find((key) => key.toLowerCase() === field.toLowerCase())
  return matchingField ? visitor[matchingField] : ''
}

function formatFieldLabel(field) {
  return field
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function getVisitorDate(visitor) {
  const value =
    getVisitorFieldValue(visitor, 'entryDate') ||
    getVisitorFieldValue(visitor, 'date') ||
    getVisitorFieldValue(visitor, 'checkIn') ||
    getVisitorFieldValue(visitor, 'createdAt')

  return toDateKey(value)
}

function formatMovementDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  const dateLabel = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
  const hasTime = typeof value === 'string' && /T\d{2}:\d{2}| \d{1,2}:\d{2}/.test(value)

  return hasTime
    ? `${dateLabel} · ${new Intl.DateTimeFormat(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      }).format(date)}`
    : dateLabel
}

function VisitorMovementCard({ eyebrow, title, caption, visitors, onViewAll }) {
  return (
    <div className="dash-card dash-activity">
      <div className="dash-card-header">
        <div className="dash-activity-heading">
          <p className="dash-card-eyebrow">{eyebrow}</p>
          <h2 className="dash-card-title">{title}</h2>
          <p className="dash-panel-caption">{caption}</p>
        </div>
        <button type="button" className="dash-panel-action" onClick={onViewAll}>
          View register
          <Icon name="arrow" className="dash-panel-action-icon" />
        </button>
      </div>
      {visitors.length ? (
        <ul className="dash-activity-list">
          {visitors.map((visitor) => {
            const status = visitor.status || 'Status unavailable'
            const normalizedStatus = status.toLowerCase()
            const statusClass = normalizedStatus.includes('checked in')
              ? 'in'
              : normalizedStatus.includes('checked out')
                ? 'out'
                : 'other'

            return (
              <li className={`dash-activity-row status-${statusClass}`} key={visitor.id}>
                <span className="dash-activity-icon">
                  <Icon name="user" className="dash-btn-icon" />
                </span>
                <div className="dash-activity-info">
                  <p className="dash-activity-name">{visitor.name || 'Unnamed visitor'}</p>
                  <p className="dash-activity-detail">
                    {[visitor.visitorType || visitor.detail, visitor.houseNumber && `House ${visitor.houseNumber}`]
                      .filter(Boolean)
                      .join(' · ') || 'Visitor record'}
                  </p>
                </div>
                <time className="dash-activity-date" dateTime={visitor.date || undefined}>
                  {formatMovementDate(visitor.date)}
                </time>
                <span className={`dash-badge ${statusClass}`}>{status}</span>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="dash-panel-empty">
          <span className="dash-panel-empty-icon"><Icon name="user" className="dash-btn-icon" /></span>
          <p>No matching visitor activity yet.</p>
          <button type="button" className="dash-panel-action" onClick={onViewAll}>
            Open visitor register <Icon name="arrow" className="dash-panel-action-icon" />
          </button>
        </div>
      )}
    </div>
  )
}

function RegistryCard({ eyebrow, title, caption, records, emptyLabel, onViewAll }) {
  return (
    <div className="dash-card dash-activity">
      <div className="dash-card-header">
        <div className="dash-activity-heading">
          <p className="dash-card-eyebrow">{eyebrow}</p>
          <h2 className="dash-card-title">{title}</h2>
          <p className="dash-panel-caption">{caption}</p>
        </div>
        <button type="button" className="dash-panel-action" onClick={onViewAll}>
          View all
          <Icon name="arrow" className="dash-panel-action-icon" />
        </button>
      </div>
      {records.length ? (
        <ul className="dash-activity-list">
          {records.map((record) => (
            <li className={`dash-activity-row status-${record.isActive ? 'in' : 'other'}`} key={record.id}>
              <span className="dash-activity-icon">
                <Icon name="user" className="dash-btn-icon" />
              </span>
              <div className="dash-activity-info">
                <p className="dash-activity-name">{record.name}</p>
                <p className="dash-activity-detail">
                  {[
                    record.detail,
                    record.houseNumber && `House ${record.houseNumber}`,
                    record.contact,
                    record.cnic,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'No details'}
                </p>
              </div>
              <time className="dash-activity-date" dateTime={record.date || undefined}>
                {formatMovementDate(record.date)}
              </time>
              <span className={`dash-badge ${record.isActive ? 'in' : 'other'}`}>
                {record.isActive ? 'Active' : 'Inactive'}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="dash-panel-empty">
          <span className="dash-panel-empty-icon"><Icon name="user" className="dash-btn-icon" /></span>
          <p>{emptyLabel}</p>
        </div>
      )}
    </div>
  )
}

function getTodayDate() {
  const today = new Date()
  const offset = today.getTimezoneOffset()
  return new Date(today.getTime() - offset * 60000).toISOString().slice(0, 10)
}

function getOneYearLater(dateValue) {
  if (!dateValue) return ''

  const date = new Date(`${dateValue}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''

  date.setFullYear(date.getFullYear() + 1)
  return date.toISOString().slice(0, 10)
}

function getOwnerImageUrl(owner, field) {
  const legacyFields = {
    passportPhoto: ['passportPhotoUrl'],
    jamatCardPhoto: ['jamatCardPhotoUrl', 'jamaatCardPhotoUrl'],
    cnicFrontPhoto: ['cnicPhotoUrl'],
    cnicBackPhoto: ['cnicPhotoUrl'],
  }

  return owner[field] || legacyFields[field]?.find((legacyField) => owner[legacyField]) && owner[legacyFields[field].find((legacyField) => owner[legacyField])]
}

function getStaffImageUrl(staffMember) {
  return staffMember.passportPhoto || staffMember.passportPhotoUrl || ''
}

function groupReceiptsByOwner(records) {
  return Object.values(
    records.reduce((folders, record) => {
      const folderKey = `${record.ownerName || 'Unnamed owner'}-${record.houseNumber || 'No house number'}`
      const folder = folders[folderKey] || {
        key: folderKey,
        ownerName: record.ownerName || 'Unnamed owner',
        houseNumber: record.houseNumber || '—',
        records: [],
      }

      folder.records.push(record)
      folders[folderKey] = folder
      return folders
    }, {}),
  ).map((folder) => ({
    ...folder,
    records: [...folder.records].sort((first, second) =>
      (second.billingMonth || second.issueDate || '').localeCompare(first.billingMonth || first.issueDate || ''),
    ),
  }))
}

function Dashboard({ onLogout, authToken }) {
  const [active, setActive] = useState('dashboard')
  const [dashboardData, setDashboardData] = useState(null)
  const [dataError, setDataError] = useState('')
  const [visitorRegister, setVisitorRegister] = useState({ fields: [], visitors: [] })
  const [visitorError, setVisitorError] = useState('')
  const [visitorRefresh, setVisitorRefresh] = useState(0)
  const [cardMakerRefresh, setCardMakerRefresh] = useState(0)
  const [maintenanceRefresh, setMaintenanceRefresh] = useState(0)
  const [owners, setOwners] = useState([])
  const [ownersError, setOwnersError] = useState('')
  const [showOwnerForm, setShowOwnerForm] = useState(false)
  const [editingOwner, setEditingOwner] = useState(null)
  const [isSavingOwner, setIsSavingOwner] = useState(false)
  const [updatingOwnerId, setUpdatingOwnerId] = useState('')
  const [ownerSuccess, setOwnerSuccess] = useState('')
  const [ownerRefresh, setOwnerRefresh] = useState(0)
  const [expandedOwnerId, setExpandedOwnerId] = useState(null)
  const [previewOwner, setPreviewOwner] = useState(null)
  const [previewStaff, setPreviewStaff] = useState(null)
  const [staff, setStaff] = useState([])
  const [staffError, setStaffError] = useState('')
  const [showStaffForm, setShowStaffForm] = useState(false)
  const [editingStaff, setEditingStaff] = useState(null)
  const [updatingStaffId, setUpdatingStaffId] = useState('')
  const [isSavingStaff, setIsSavingStaff] = useState(false)
  const [staffSuccess, setStaffSuccess] = useState('')
  const [staffRefresh, setStaffRefresh] = useState(0)
  const [complaintRecords, setComplaintRecords] = useState([])
  const [complaintError, setComplaintError] = useState('')
  const [complaintRefresh, setComplaintRefresh] = useState(0)
  const [complaintEdits, setComplaintEdits] = useState({})
  const [savingComplaintId, setSavingComplaintId] = useState('')
  const [complaintLinkCopied, setComplaintLinkCopied] = useState(false)
  const [idCardData, setIdCardData] = useState({
    cardType: 'Resident',
    chsName: 'CHSS',
    staffId: '',
    fullName: 'Ayesha Rahman',
    role: 'Resident member',
    houseNumber: 'B-204',
    cnicNumber: '35202-1234567-8',
    phone: '+92 300 1234567',
    issueDate: getTodayDate(),
    validUntil: getOneYearLater(getTodayDate()),
    cardNumber: 'CHSS-2026-00482',
  })
  const [idCardPhoto, setIdCardPhoto] = useState('')
  const [idCardTab, setIdCardTab] = useState('id-card')
  const [vehiclePassData, setVehiclePassData] = useState({
    chsName: 'CHSS',
    ownerName: 'Ayesha Rahman',
    vehicleNumber: 'ABC-204',
    vehicleType: 'Car',
    vehicleColor: 'White',
    phone: '+92 300 1234567',
    issueDate: getTodayDate(),
    validUntil: getOneYearLater(getTodayDate()),
    passNumber: 'VP-2026-00482',
  })
  const [vehiclePassPhoto, setVehiclePassPhoto] = useState('')
  const [maintenanceReceipt, setMaintenanceReceipt] = useState({
    receiptNumber: 'MR-2026-00001',
    ownerId: '',
    ownerName: '',
    houseNumber: '',
    billingMonth: new Date().toISOString().slice(0, 7),
    issueDate: getTodayDate(),
    dueDate: getOneYearLater(getTodayDate()),
    amount: '5000',
    description: 'Monthly maintenance charges',
    status: 'Unpaid',
  })
  const [maintenanceRecords, setMaintenanceRecords] = useState([])
  const [expandedReceiptFolder, setExpandedReceiptFolder] = useState(null)
  const [receiptStatusFilter, setReceiptStatusFilter] = useState('All')
  const [maintenanceError, setMaintenanceError] = useState('')
  const [maintenanceSuccess, setMaintenanceSuccess] = useState('')
  const [whatsappNotices, setWhatsappNotices] = useState([])
  const [isIssuingReceipt, setIsIssuingReceipt] = useState(false)
  const [isGeneratingReceipts, setIsGeneratingReceipts] = useState(false)
  const [cardMakerRecords, setCardMakerRecords] = useState([])
  const [cardMakerError, setCardMakerError] = useState('')
  const [isSavingCardMakerRecord, setIsSavingCardMakerRecord] = useState(false)
  const databaseEnabled = import.meta.env.VITE_ENABLE_MONGODB === 'true'
  const page = pageMeta[active]
  const complaintRegistrationUrl = `${window.location.origin}/complaint-register`

  useEffect(() => {
    if (!databaseEnabled) return undefined

    let cancelled = false
    let requestInProgress = false

    const refreshDashboard = () => {
      if (requestInProgress) return
      requestInProgress = true

      fetch('/api/dashboard')
        .then((response) => {
          if (!response.ok) throw new Error('Dashboard data request failed')
          return response.json()
        })
        .then((data) => {
          if (!cancelled) {
            setDashboardData(data)
            setDataError('')
          }
        })
        .catch(() => {
          if (!cancelled) setDataError('Live dashboard data is unavailable.')
        })
        .finally(() => {
          requestInProgress = false
        })
    }

    refreshDashboard()
    const refreshInterval = window.setInterval(refreshDashboard, 30000)
    window.addEventListener('focus', refreshDashboard)

    return () => {
      cancelled = true
      window.clearInterval(refreshInterval)
      window.removeEventListener('focus', refreshDashboard)
    }
  }, [databaseEnabled])

  useEffect(() => {
    if (!databaseEnabled || active !== 'visitors') return undefined

    let cancelled = false

    fetch('/api/visitors')
      .then((response) => {
        if (!response.ok) throw new Error('Visitor register request failed')
        return response.json()
      })
      .then((data) => {
        if (!cancelled) {
          setVisitorRegister({ fields: data.fields || [], visitors: data.visitors || [] })
          setVisitorError('')
        }
      })
      .catch(() => {
        if (!cancelled) setVisitorError('Visitor records are unavailable.')
      })

    return () => {
      cancelled = true
    }
  }, [active, databaseEnabled, visitorRefresh])

  async function loadOwners() {
    try {
      const response = await fetch('/api/owners')
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setOwners(data)
      setOwnersError('')
    } catch (error) {
      setOwnersError(error.message || 'Owner records are unavailable.')
    }
  }

  useEffect(() => {
    if (!databaseEnabled || !['owners', 'maintenance'].includes(active)) return undefined

    let cancelled = false

    fetch('/api/owners')
      .then((response) => response.json().then((data) => ({ response, data })))
      .then(({ response, data }) => {
        if (!response.ok) throw new Error(data.error)
        if (!cancelled) {
          setOwners(data)
          setOwnersError('')
        }
      })
      .catch((error) => {
        if (!cancelled) setOwnersError(error.message || 'Owner records are unavailable.')
      })

    return () => {
      cancelled = true
    }
  }, [active, databaseEnabled, ownerRefresh])

  async function loadStaff() {
    try {
      const response = await fetch('/api/staff')
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setStaff(data)
      setStaffError('')
    } catch (error) {
      setStaffError(error.message || 'Staff records are unavailable.')
    }
  }

  useEffect(() => {
    if (!databaseEnabled || !['staff', 'id-card', 'maintenance'].includes(active)) return undefined

    let cancelled = false

    fetch('/api/staff')
      .then((response) => response.json().then((data) => ({ response, data })))
      .then(({ response, data }) => {
        if (!response.ok) throw new Error(data.error)
        if (!cancelled) {
          setStaff(data)
          setStaffError('')
        }
      })
      .catch((error) => {
        if (!cancelled) setStaffError(error.message || 'Staff records are unavailable.')
      })

    return () => {
      cancelled = true
    }
  }, [active, databaseEnabled, staffRefresh])

  useEffect(() => {
    if (!databaseEnabled || !['maintenance', 'receipts'].includes(active)) return undefined

    let cancelled = false

    const loadReceipts = () =>
      fetch('/api/maintenance-receipts')
        .then((response) => response.json().then((data) => ({ response, data })))
        .then(({ response, data }) => {
          if (!response.ok) throw new Error(data.error)
          if (!cancelled) {
            setMaintenanceRecords(data)
            setMaintenanceError('')
          }
        })
        .catch((error) => {
          if (!cancelled) setMaintenanceError(error.message || 'Receipt records are unavailable.')
        })

    loadReceipts()
    const timer = window.setInterval(loadReceipts, 30000)
    window.addEventListener('focus', loadReceipts)

    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener('focus', loadReceipts)
    }
  }, [active, databaseEnabled, maintenanceRefresh])

  useEffect(() => {
    if (!databaseEnabled || active !== 'id-card') return undefined

    let cancelled = false

    fetch('/api/card-maker')
      .then((response) => response.json().then((data) => ({ response, data })))
      .then(({ response, data }) => {
        if (!response.ok) throw new Error(data.error)
        if (!cancelled) {
          setCardMakerRecords(data)
          setCardMakerError('')
        }
      })
      .catch((error) => {
        if (!cancelled) setCardMakerError(error.message || 'Card records are unavailable.')
      })

    return () => {
      cancelled = true
    }
  }, [active, databaseEnabled, cardMakerRefresh])

  async function loadComplaints() {
    try {
      const response = await fetch('/api/complaints')
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setComplaintRecords(data)
      setComplaintError('')
    } catch (error) {
      setComplaintError(error.message || 'Complaint records are unavailable.')
    }
  }

  useEffect(() => {
    if (!databaseEnabled || active !== 'complaints') return undefined

    let cancelled = false

    fetch('/api/complaints')
      .then((response) => response.json().then((data) => ({ response, data })))
      .then(({ response, data }) => {
        if (!response.ok) throw new Error(data.error)
        if (!cancelled) {
          setComplaintRecords(data)
          setComplaintError('')
        }
      })
      .catch((error) => {
        if (!cancelled) setComplaintError(error.message || 'Complaint records are unavailable.')
      })

    return () => {
      cancelled = true
    }
  }, [active, complaintRefresh, databaseEnabled])

  async function saveOwner(event) {
    event.preventDefault()
    const form = event.currentTarget
    const ownerBeingEdited = editingOwner
    setIsSavingOwner(true)
    setOwnersError('')
    setOwnerSuccess('')

    try {
      const ownerData = new FormData(form)
      ownerData.set('whatsappOptIn', form.elements.whatsappOptIn.checked ? 'true' : 'false')
      const response = await fetch(ownerBeingEdited ? `/api/owners/${ownerBeingEdited._id}` : '/api/owners', {
        method: ownerBeingEdited ? 'PATCH' : 'POST',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        body: ownerData,
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      form.reset()
      setEditingOwner(null)
      setOwnerSuccess(
        ownerBeingEdited
          ? 'Owner details updated successfully.'
          : 'Owner saved successfully. The form is ready for a new entry.',
      )
      if (ownerBeingEdited) setShowOwnerForm(false)
      await loadOwners()
    } catch (error) {
      setOwnersError(error.message || 'Unable to save the owner record.')
    } finally {
      setIsSavingOwner(false)
    }
  }

  async function toggleOwnerStatus(owner) {
    const isActive = owner.isActive === false
    setUpdatingOwnerId(owner._id)
    setOwnersError('')
    setOwnerSuccess('')

    try {
      const response = await fetch(`/api/owners/${owner._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setOwners((current) =>
        current.map((record) => (record._id === owner._id ? { ...record, isActive } : record)),
      )
      setOwnerSuccess(`Owner ${isActive ? 'activated' : 'deactivated'} successfully.`)
    } catch (error) {
      setOwnersError(error.message || 'Unable to update the owner status.')
    } finally {
      setUpdatingOwnerId('')
    }
  }

  async function saveStaff(event) {
    event.preventDefault()
    const form = event.currentTarget
    const memberBeingEdited = editingStaff
    setIsSavingStaff(true)
    setStaffError('')
    setStaffSuccess('')

    try {
      const response = await fetch(memberBeingEdited ? `/api/staff/${memberBeingEdited._id}` : '/api/staff', {
        method: memberBeingEdited ? 'PATCH' : 'POST',
        body: new FormData(form),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      form.reset()
      setEditingStaff(null)
      setStaffSuccess(
        memberBeingEdited
          ? 'Staff details updated successfully.'
          : 'Staff member saved successfully. The form is ready for a new entry.',
      )
      if (memberBeingEdited) setShowStaffForm(false)
      await loadStaff()
    } catch (error) {
      setStaffError(error.message || 'Unable to save the staff record.')
    } finally {
      setIsSavingStaff(false)
    }
  }

  async function toggleStaffStatus(member) {
    const isActive = member.isActive === false

    setUpdatingStaffId(member._id)
    setStaffError('')
    setStaffSuccess('')

    try {
      const response = await fetch(`/api/staff/${member._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setStaff((current) =>
        current.map((record) => (record._id === member._id ? { ...record, isActive } : record)),
      )
      setStaffSuccess(`Staff member ${isActive ? 'activated' : 'deactivated'} successfully.`)
    } catch (error) {
      setStaffError(error.message || 'Unable to update the staff status.')
    } finally {
      setUpdatingStaffId('')
    }
  }

  function updateComplaintEdit(id, field, value) {
    setComplaintEdits((edits) => ({
      ...edits,
      [id]: { ...edits[id], [field]: value },
    }))
  }

  async function saveComplaintUpdate(complaint) {
    const edit = complaintEdits[complaint._id] || {}
    setSavingComplaintId(complaint._id)
    setComplaintError('')

    try {
      const response = await fetch(`/api/complaints/${complaint._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: edit.status ?? complaint.status ?? 'Open',
          remark: edit.remark ?? complaint.remark ?? '',
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setComplaintEdits((edits) => {
        const nextEdits = { ...edits }
        delete nextEdits[complaint._id]
        return nextEdits
      })
      await loadComplaints()
    } catch (error) {
      setComplaintError(error.message || 'Unable to update the complaint.')
    } finally {
      setSavingComplaintId('')
    }
  }

  async function copyComplaintRegistrationUrl() {
    try {
      await navigator.clipboard.writeText(complaintRegistrationUrl)
      setComplaintLinkCopied(true)
    } catch {
      setComplaintLinkCopied(false)
    }
  }

  function updateIdCard(field, value) {
    setIdCardData((current) => ({
      ...current,
      [field]: value,
      ...(field === 'issueDate' ? { validUntil: getOneYearLater(value) } : {}),
    }))
  }

  function updateVehiclePass(field, value) {
    setVehiclePassData((current) => ({
      ...current,
      [field]: value,
      ...(field === 'issueDate' ? { validUntil: getOneYearLater(value) } : {}),
    }))
  }

  function handleVehiclePassPhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setVehiclePassPhoto(URL.createObjectURL(file))
  }

  function selectIdCardStaff(staffId) {
    const staffMember = staff.find((member) => member._id === staffId)
    if (!staffMember) {
      updateIdCard('fullName', '')
      setIdCardPhoto('')
      return
    }

    setIdCardData((current) => ({
      ...current,
      cardType: 'Staff',
      fullName: staffMember.name || '',
      role: staffMember.workerType || staffMember.companyName || 'Staff member',
      houseNumber: staffMember.houseNumber || '',
      cnicNumber: staffMember.cnicNumber || '',
      phone: staffMember.contactNumber || '',
      issueDate: getTodayDate(),
      validUntil: getOneYearLater(getTodayDate()),
    }))
    setIdCardPhoto(getStaffImageUrl(staffMember))
  }

  function handleIdCardPhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setIdCardPhoto(URL.createObjectURL(file))
  }

  function printIdCard() {
    window.print()
  }

  async function saveCardMakerRecord() {
    const documentType = idCardTab === 'id-card' ? 'id-card' : 'vehicle-pass'
    const record = documentType === 'id-card'
      ? { documentType, ...idCardData }
      : { documentType, ...vehiclePassData }

    setIsSavingCardMakerRecord(true)
    setCardMakerError('')

    try {
      const response = await fetch('/api/card-maker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setCardMakerRecords((records) => [data, ...records])
    } catch (error) {
      setCardMakerError(error.message || 'Unable to save the card record.')
    } finally {
      setIsSavingCardMakerRecord(false)
    }
  }

  function clearMakerForm() {
    const issueDate = getTodayDate()

    if (idCardTab === 'id-card') {
      setIdCardData((current) => ({
        ...current,
        staffId: '',
        chsName: '',
        fullName: '',
        role: '',
        houseNumber: '',
        cnicNumber: '',
        phone: '',
        issueDate,
        validUntil: getOneYearLater(issueDate),
        cardNumber: '',
      }))
      setIdCardPhoto('')
      return
    }

    setVehiclePassData((current) => ({
      ...current,
      chsName: '',
      ownerName: '',
      vehicleNumber: '',
      vehicleType: 'Car',
      vehicleColor: '',
      phone: '',
      issueDate,
      validUntil: getOneYearLater(issueDate),
      passNumber: '',
    }))
    setVehiclePassPhoto('')
  }

  function updateMaintenanceReceipt(field, value) {
    setMaintenanceReceipt((current) => ({ ...current, [field]: value }))
  }

  async function issueMaintenanceReceipts(generateForAll = false) {
    const selectedOwner = owners.find((owner) => owner._id === maintenanceReceipt.ownerId)
    if (!generateForAll && !selectedOwner) {
      setMaintenanceError('Select an owner before issuing a receipt.')
      return
    }
    if (generateForAll && owners.some((owner) => !owner._id)) {
      setMaintenanceError('An owner record has no ID. Refresh the owner records before generating receipts.')
      return
    }
    if (maintenanceReceipt.status === 'Paid' && !authToken) {
      setMaintenanceError('Sign in with a database account to issue a paid receipt.')
      return
    }

    const records = generateForAll
      ? owners.map((owner, index) => ({
        ...maintenanceReceipt,
        receiptNumber: `MR-${new Date().getFullYear()}-${String(index + 1).padStart(5, '0')}`,
        ownerId: owner._id,
        ownerName: owner.name || 'Unnamed owner',
        houseNumber: owner.houseNumber || '',
      }))
      : [maintenanceReceipt]

    if (generateForAll && records.length === 0) {
      setMaintenanceError('No owner records are available to generate receipts.')
      return
    }

    setMaintenanceError('')
    setIsIssuingReceipt(!generateForAll)
    setIsGeneratingReceipts(generateForAll)

    let responseStatus = 0
    try {
      const response = await fetch('/api/maintenance-receipts/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ records }),
      })
      responseStatus = response.status
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setMaintenanceRecords((current) => [...data, ...current])
      setMaintenanceSuccess(generateForAll ? `${data.length} receipts issued successfully` : 'Receipt issued successfully')
      const paidRecords = data.filter((record) => String(record.status || '').trim().toLowerCase() === 'paid')
      if (paidRecords.length) {
        setWhatsappNotices((current) => [...current, paidRecords])
      }
      window.setTimeout(() => setMaintenanceSuccess(''), 1800)
    } catch (error) {
      setMaintenanceError(responseStatus >= 400 && responseStatus < 500
        ? error.message || 'Unable to issue maintenance receipts.'
        : 'The receipt result could not be confirmed. Check receipt records before trying again to avoid duplicates.')
    } finally {
      setIsIssuingReceipt(false)
      setIsGeneratingReceipts(false)
    }
  }

  const displayedStats = stats.map((stat) => {
    const valueByLabel = {
      'Visitors this month': dashboardData?.stats.visitorsThisMonth,
      'Total visitors': dashboardData?.stats.visitors,
      'Registered owners': dashboardData?.stats.owners,
      'Pending complaints': dashboardData?.stats.complaints,
      'ID cards issued': dashboardData?.stats.idCards,
    }
    const value = valueByLabel[stat.label] ?? 0

    const sub = stat.label === 'Pending complaints'
      ? `${dashboardData?.stats.highPriorityComplaints ?? 0} marked high priority`
      : stat.sub
    return { ...stat, value: value.toLocaleString(), sub }
  })
  const visitorGenderStats = {
    male: dashboardData?.stats.maleVisitorsThisMonth ?? 0,
    female: dashboardData?.stats.femaleVisitorsThisMonth ?? 0,
  }
  const currentMonthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date())
  const monthlyVisitorHistory = dashboardData?.stats.monthlyVisitors ?? []
  const monthlyVisitorMaximum = Math.max(1, ...monthlyVisitorHistory.map((month) => month.count))
  const monthlyVisitorTotal = monthlyVisitorHistory.reduce((total, month) => total + month.count, 0)
  const visitorChartYear = dashboardData?.stats.visitorChartYear ?? new Date().getFullYear()
  const displayedVisitors = dashboardData?.recentVisitors ?? []
  const displayedComplaints = dashboardData?.recentComplaints ?? []
  const displayedGates = dashboardData?.stats.visitorsByGate ?? []
  const maxGateCount = Math.max(1, ...displayedGates.map((gate) => gate.count))
  const visitorStatusBreakdown = dashboardData?.stats.visitorStatuses ?? {
    checkedIn: 0,
    checkedOut: 0,
    other: 0,
  }
  const recentOwners = dashboardData?.recentOwners ?? []
  const recentStaff = dashboardData?.recentStaff ?? []
  const visitorStatusTotal =
    visitorStatusBreakdown.checkedIn + visitorStatusBreakdown.checkedOut + visitorStatusBreakdown.other
  let visitorStatusAngle = 0
  const visitorStatusGradient = visitorStatusTotal
    ? [
        { count: visitorStatusBreakdown.checkedIn, color: '#3182ce' },
        { count: visitorStatusBreakdown.checkedOut, color: '#22a88a' },
        { count: visitorStatusBreakdown.other, color: '#f0a43a' },
      ]
        .filter((segment) => segment.count > 0)
        .map((segment) => {
          const start = visitorStatusAngle
          visitorStatusAngle += (segment.count / visitorStatusTotal) * 360
          return `${segment.color} ${start}deg ${visitorStatusAngle}deg`
        })
        .join(', ')
    : '#e8eef3'
  const visitorRows = databaseEnabled ? visitorRegister.visitors : displayedVisitors
  const ownerColumns = [
    ...ownerFields,
    ...[...new Set(owners.flatMap((owner) => Object.keys(owner)))]
      .filter(
        (field) =>
          !hiddenOwnerFields.has(field.toLowerCase()) &&
          !ownerFields.some((ownerField) => ownerField.key.toLowerCase() === field.toLowerCase()),
      )
      .map((field) => ({ key: field, label: formatFieldLabel(field), type: 'text' })),
  ]
  const ownerControls = useTableControls(owners)
  const staffControls = useTableControls(staff)
  const complaintControls = useTableControls(complaintRecords)
  const complaintStatusCounts = complaintRecords.reduce(
    (counts, complaint) => {
      const status = `${complaint.status || 'Open'}`.trim().toLowerCase()
      if (status === 'in progress') counts.inProgress += 1
      else if (status === 'resolved') counts.resolved += 1
      else if (status === 'closed') counts.closed += 1
      else counts.open += 1
      return counts
    },
    { open: 0, inProgress: 0, resolved: 0, closed: 0 },
  )
  const complaintSummaryCards = [
    { label: 'Total complaints', value: complaintRecords.length, sub: 'All complaints in the table', tone: 'blue' },
    { label: 'Open', value: complaintStatusCounts.open, sub: 'Awaiting action', tone: 'warn' },
    { label: 'In progress', value: complaintStatusCounts.inProgress, sub: 'Being handled', tone: 'purple' },
    { label: 'Resolved', value: complaintStatusCounts.resolved, sub: 'Fixed and resolved', tone: 'green' },
    { label: 'Closed', value: complaintStatusCounts.closed, sub: 'Completed and closed', tone: 'teal' },
  ]
  const cardControls = useTableControls(cardMakerRecords.filter((record) => record.documentType === idCardTab))
  const maintenanceControls = useTableControls(maintenanceRecords)
  const receiptControls = useTableControls(maintenanceRecords, {
    filter: (record) =>
      receiptStatusFilter === 'All' || (record.status || 'Unpaid').toLowerCase() === receiptStatusFilter.toLowerCase(),
    group: groupReceiptsByOwner,
  })
  const receiptAmountTotals = receiptControls.filteredRows.reduce(
    (totals, record) => {
      const amount = Number(record.amount || 0)
      const isPaid = `${record.status || 'Unpaid'}`.trim().toLowerCase() === 'paid'
      const house = `${record.houseNumber || ''}`.trim().toLowerCase() || `owner:${record.ownerName || record._id}`
      totals.total += amount
      if (isPaid) totals.paid += amount
      totals.houses.set(house, (totals.houses.get(house) ?? true) && isPaid)
      return totals
    },
    { total: 0, paid: 0, houses: new Map() },
  )
  const paidHouseCount = [...receiptAmountTotals.houses.values()].filter(Boolean).length
  const unpaidHouseCount = receiptAmountTotals.houses.size - paidHouseCount
  const receiptSummaryCards = [
    { label: 'Total amount', value: `PKR ${receiptAmountTotals.total.toLocaleString()}`, sub: `${receiptControls.filteredRows.length.toLocaleString()} receipts issued`, icon: 'receipt', tone: 'blue' },
    { label: 'Paid amount', value: `PKR ${receiptAmountTotals.paid.toLocaleString()}`, sub: 'Collected so far', icon: 'card', tone: 'green' },
    { label: 'Unpaid amount', value: `PKR ${(receiptAmountTotals.total - receiptAmountTotals.paid).toLocaleString()}`, sub: 'Still to be collected', icon: 'flag', tone: 'warn' },
    { label: 'Houses paid', value: paidHouseCount.toLocaleString(), sub: 'All receipts paid', icon: 'home', tone: 'teal' },
    { label: 'Houses unpaid', value: unpaidHouseCount.toLocaleString(), sub: 'Has unpaid receipts', icon: 'home', tone: 'warn' },
  ]
  const visitorControls = useTableControls(visitorRows, { getDate: getVisitorDate })
  const visitorColumnsInTable = [
    ...visitorColumns,
    ...visitorRegister.fields
      .filter(
        (field) =>
          !hiddenVisitorFields.has(field.toLowerCase()) &&
          !visitorColumns.some((column) => column.key.toLowerCase() === field.toLowerCase()),
      )
      .map((field) => ({ key: field, label: formatFieldLabel(field) })),
  ]
  return (
    <div className="dash-page">
      <aside className="dash-sidebar">
        <div className="dash-brand">
          <div className="dash-logo-badge">CHSS</div>
          <span>CHSS</span>
        </div>

        <div className="dash-active-module">
          <p className="dash-active-module-label">Active module</p>
          <p className="dash-active-module-name">{page.title}</p>
        </div>

        <nav className="dash-nav">
          {navGroups.map((group) => (
            <div className="dash-nav-group" key={group.label}>
              <p className="dash-nav-label">{group.label}</p>
              {group.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={
                    'dash-nav-item' + (active === item.key ? ' active' : '')
                  }
                  onClick={() => setActive(item.key)}
                >
                  <Icon name={item.icon} className="dash-nav-icon" />
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          <div className="dash-user">
            <span className="dash-avatar">AR</span>
            <div>
              <p className="dash-user-name">Alex Rivera</p>
              <p className="dash-user-role">Site manager</p>
            </div>
          </div>
          <button type="button" className="dash-logout" onClick={onLogout}>
            <Icon name="logout" className="dash-btn-icon" />
            Log out
          </button>
        </div>
      </aside>

      <main className="dash-main">
        <header className="dash-topbar">
          <div className="dash-header-glass">
            <p className="dash-breadcrumb">
              {page.section.toUpperCase()} <span className="dash-breadcrumb-sep">/</span>{' '}
              {page.title.toUpperCase()}
            </p>
            <h1 className="dash-title">{page.title}</h1>
            {dashboardData && (
              <p className="dash-data-source">Live data: {dashboardData.database} · refreshes every 30 seconds</p>
            )}
            {dataError && <p className="dash-data-source dash-data-error">{dataError}</p>}
            {!databaseEnabled && (
              <p className="dash-data-source">Enable live database data to populate dashboard totals and charts.</p>
            )}
          </div>
          <div className="dash-topbar-actions">
            <button type="button" className="dash-icon-btn" aria-label="Search">
              <Icon name="search" className="dash-btn-icon" />
            </button>
            <button type="button" className="dash-scan-btn">
              <Icon name="qr" className="dash-btn-icon" />
              Scan pass
            </button>
            <button type="button" className="dash-icon-btn" aria-label="Notifications">
              <Icon name="bell" className="dash-btn-icon" />
            </button>
            <span className="dash-avatar dash-avatar-sm">AR</span>
          </div>
        </header>

        {whatsappNotices.map((records) => (
          <section className="whatsapp-notice" key={records[0]._id} aria-label="WhatsApp receipt results" role="status">
            <div className="whatsapp-notice-header">
              <div>
                <strong>Receipts issued · WhatsApp results</strong>
                <p>Receipt issuance succeeded independently of WhatsApp messaging.</p>
              </div>
              <button type="button" className="dash-filter-btn" onClick={() => setWhatsappNotices((current) => current.filter((notice) => notice !== records))}>
                Clear
              </button>
            </div>
            <ul>
              {records.map((record, index) => {
                const status = ['sent', 'failed', 'skipped', 'pending', 'unknown'].includes(record.whatsappStatus)
                  ? record.whatsappStatus : 'unknown'
                const statusLabel = {
                  sent: 'Sent (accepted by WhatsApp)',
                  failed: 'Failed',
                  skipped: 'Skipped',
                  pending: 'Pending',
                  unknown: 'Unknown — check before sending again',
                }[status]
                return (
                  <li key={record._id || `${record.receiptNumber}-${index}`}>
                    <strong>{record.receiptNumber || 'Receipt'} · {record.ownerName || 'Unnamed owner'}{record.houseNumber ? ` · House ${record.houseNumber}` : ''}</strong>
                    {' — '}<span className={`whatsapp-status ${status}`}>{statusLabel}</span>
                    {record.whatsappError && <span>: {record.whatsappError}</span>}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}

        {active === 'dashboard' ? (
          <>
            <section className="dash-stats">
              {displayedStats.map((stat) => (
                <div className={`dash-stat-card tone-${stat.tone}`} key={stat.label}>
                  <span className={`dash-stat-icon tone-${stat.tone}`}>
                    <Icon name={stat.icon} className="dash-btn-icon" />
                  </span>
                  <p className="dash-stat-label">{stat.label}</p>
                  <p className="dash-stat-value">{stat.value}</p>
                  <p className="dash-stat-sub">{stat.sub}</p>
                  {stat.label === 'Visitors this month' && (
                    <div className="dash-stat-gender-breakdown" aria-label={`For ${currentMonthLabel}: ${visitorGenderStats.male} male and ${visitorGenderStats.female} female visitors`}>
                      <span><i className="dash-gender-dot male" />Male <strong>{visitorGenderStats.male.toLocaleString()}</strong></span>
                      <span><i className="dash-gender-dot female" />Female <strong>{visitorGenderStats.female.toLocaleString()}</strong></span>
                      <span className="dash-stat-month">{currentMonthLabel}</span>
                    </div>
                  )}
                </div>
              ))}
            </section>

            <section className="dash-chart-grid" aria-label="Dashboard charts">
              <div className="dash-card dash-chart-card">
                <p className="dash-card-eyebrow">VISITOR OVERVIEW</p>
                <h2 className="dash-card-title">Visitor status</h2>
                <p className="dash-chart-caption">Status across all visitor records</p>
                <div className="dash-donut-layout">
                  <div
                    className="dash-donut-chart"
                    role="img"
                    aria-label={`${visitorStatusBreakdown.checkedIn} checked in, ${visitorStatusBreakdown.checkedOut} checked out, ${visitorStatusBreakdown.other} other`}
                    style={{ background: `conic-gradient(${visitorStatusGradient})` }}
                  >
                    <span className="dash-donut-center">
                      <strong>{visitorStatusTotal}</strong>
                      <span>Records</span>
                    </span>
                  </div>
                  <ul className="dash-chart-legend">
                    <li>
                      <span className="dash-legend-label"><i className="dash-legend-dot checked-in" />Checked in</span>
                      <strong>{visitorStatusBreakdown.checkedIn}</strong>
                    </li>
                    <li>
                      <span className="dash-legend-label"><i className="dash-legend-dot checked-out" />Checked out</span>
                      <strong>{visitorStatusBreakdown.checkedOut}</strong>
                    </li>
                    <li>
                      <span className="dash-legend-label"><i className="dash-legend-dot other" />Other</span>
                      <strong>{visitorStatusBreakdown.other}</strong>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="dash-card dash-chart-card">
                <p className="dash-card-eyebrow">GATE VISIBILITY</p>
                <h2 className="dash-card-title">Visitors by gate</h2>
                <p className="dash-chart-caption">Visitor counts across active gates</p>
                {displayedGates.length ? (
                  <ul className="dash-bar-list">
                    {displayedGates.map((gate, index) => (
                      <li className="dash-bar-row" key={gate.name}>
                        <span className="dash-bar-name">{gate.name}</span>
                        <div className="dash-bar-track">
                          <div
                            className="dash-bar-fill"
                            style={{
                              width: `${(gate.count / maxGateCount) * 100}%`,
                              background: gateColors[index % gateColors.length],
                            }}
                          />
                        </div>
                        <span className="dash-bar-count">{gate.count.toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="dash-monthly-chart-empty">No visitor gate data is available yet.</div>
                )}
              </div>

              <div className="dash-card dash-chart-card dash-monthly-chart-card">
                <div className="dash-monthly-chart-heading">
                  <div>
                    <p className="dash-card-eyebrow">YEARLY OVERVIEW</p>
                    <h2 className="dash-card-title">Monthly visitor totals</h2>
                    <p className="dash-chart-caption">
                      Visitor entries by month in {visitorChartYear}
                    </p>
                  </div>
                  <div className="dash-monthly-chart-total">
                    <span>Year total</span>
                    <strong>{monthlyVisitorTotal.toLocaleString()}</strong>
                  </div>
                </div>
                {monthlyVisitorHistory.length ? (
                  <div
                    className="dash-monthly-chart"
                    role="img"
                    aria-label={`Monthly visitor totals for ${visitorChartYear}: ${monthlyVisitorHistory.map((month) => `${month.month} ${month.count}`).join(', ')}`}
                  >
                    {monthlyVisitorHistory.map((month, index) => (
                      <div className="dash-month-column" key={`${visitorChartYear}-${month.month}`}>
                        <span className="dash-month-value">{month.count.toLocaleString()}</span>
                        <div className="dash-month-bar-track">
                          <div
                            className={`dash-month-bar tone-${index % 6}`}
                            style={{ height: `${(month.count / monthlyVisitorMaximum) * 100}%` }}
                            title={`${month.month}: ${month.count} visitors`}
                          />
                        </div>
                        <span className="dash-month-label">{month.month}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="dash-monthly-chart-empty">
                    Monthly totals will appear when live visitor data is connected.
                  </div>
                )}
              </div>
            </section>

        <section className="dash-columns">
          <VisitorMovementCard
            eyebrow="LIVE ACTIVITY"
            title="Recent visitor movement"
            caption="Latest visitor activity"
            visitors={displayedVisitors}
            onViewAll={() => setActive('visitors')}
          />

          <div className="dash-card dash-alerts">
            <div className="dash-alerts-header">
              <div>
                <p className="dash-card-eyebrow">COMPLAINT ALERTS</p>
                <h2 className="dash-card-title">Action required</h2>
                <p className="dash-panel-caption">
                  {displayedComplaints.length
                    ? `${dashboardData?.stats.complaints ?? displayedComplaints.length} complaints need follow-up`
                    : 'You’re all caught up'}
                </p>
              </div>
              {displayedComplaints.length > 0 && (
                <span className="dash-alert-count" aria-label={`${dashboardData?.stats.complaints ?? displayedComplaints.length} complaints`}>
                  {dashboardData?.stats.complaints ?? displayedComplaints.length}
                </span>
              )}
            </div>
            {displayedComplaints.length === 0 ? (
              <div className="dash-panel-empty dash-alerts-empty">
                <span className="dash-panel-empty-icon"><Icon name="flag" className="dash-btn-icon" /></span>
                <p>No complaints need attention right now.</p>
              </div>
            ) : (
              <ul className="dash-alert-list">
                {displayedComplaints.map((complaint) => {
                  const priority = complaint.priority || 'Normal'
                  const priorityClass = priority.toLowerCase()
                  return (
                    <li className="dash-alert-row" key={complaint.id || complaint.title}>
                      <span className={`dash-alert-marker ${priorityClass}`} aria-hidden="true">
                        <Icon name="flag" className="dash-btn-icon" />
                      </span>
                      <div className="dash-alert-content">
                        <p className="dash-alert-title">{complaint.title}</p>
                        <p className="dash-alert-flat">
                          Location <strong>{complaint.flat}</strong> · {complaint.status || 'Open'}
                        </p>
                      </div>
                      <span
                        className={`dash-priority ${priorityClass}`}
                        aria-label={`${priority} priority`}
                      >
                        {priority}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
            {displayedComplaints.length > 0 && (
              <button type="button" className="dash-panel-action dash-alerts-action" onClick={() => setActive('complaints')}>
                Review complaints <Icon name="arrow" className="dash-panel-action-icon" />
              </button>
            )}
          </div>
        </section>

        <section className="dash-columns dash-movement-type-columns" aria-label="Resident and staff visitor movement">
          <RegistryCard
            eyebrow="OWNER REGISTER"
            title="Owner details"
            caption="Most recently registered owners"
            records={recentOwners}
            emptyLabel="No owner records yet."
            onViewAll={() => setActive('owners')}
          />
          <RegistryCard
            eyebrow="STAFF REGISTER"
            title="Staff & worker details"
            caption="Most recently registered staff and workers"
            records={recentStaff}
            emptyLabel="No staff or worker records yet."
            onViewAll={() => setActive('staff')}
          />
        </section>

        <section className="dash-columns dash-actions-row">
          <div className="dash-card dash-actions-card">
            <p className="dash-card-eyebrow">SITE ACTIONS</p>
            <h2 className="dash-card-title">Quick actions</h2>
            <ul className="dash-quick-list">
              {quickActions.map((qa) => (
                <li key={qa.label}>
                  <button
                    type="button"
                    className="dash-quick-item"
                    onClick={qa.label === 'Record maintenance receipt' ? () => setActive('maintenance') : undefined}
                  >
                    <Icon name={qa.icon} className="dash-btn-icon" />
                    {qa.label}
                    <Icon name="arrow" className="dash-quick-arrow" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
          </>
        ) : active === 'owners' ? (
          <section className="dash-card">
            <div className="dash-card-header">
              <div>
                <p className="dash-card-eyebrow">SITE OPERATIONS</p>
                <h2 className="dash-card-title">Owners Detail</h2>
              </div>
              <button
                type="button"
                className="dash-scan-btn"
                onClick={() => {
                  setEditingOwner(null)
                  setOwnerSuccess('')
                  setShowOwnerForm(true)
                }}
              >
                <Icon name="userPlus" className="dash-btn-icon" />
                Add new owner
              </button>
            </div>
            {!showOwnerForm && ownerSuccess && <p className="dash-owner-success" role="status">{ownerSuccess}</p>}
            <TableFilters
              controls={ownerControls}
              noun="owners"
              searchPlaceholder="Search owner records"
              onRefresh={() => setOwnerRefresh((refresh) => refresh + 1)}
            />
            <div className="dash-table-wrap">
              <table className="dash-table owner-table owner-directory-table">
                <thead>
                  <tr>
                    <th>Owner folder</th>
                    <th>Owner details</th>
                    <th>Documents</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {ownerControls.pagedItems.map((owner) => (
                    <Fragment key={owner._id}>
                    <tr>
                      <td>
                        <div
                          className="dash-owner-folder"
                          title="Double-click to open A4 preview"
                          onDoubleClick={() => setPreviewOwner(owner)}
                        >
                          <span className="dash-owner-folder-icon">
                            <Icon name="archive" className="dash-btn-icon" />
                          </span>
                          <div>
                            <button
                              type="button"
                              className="dash-owner-name-button"
                              aria-expanded={expandedOwnerId === owner._id}
                              onClick={() => setExpandedOwnerId(owner._id)}
                            >
                              {owner.name || 'Unnamed owner'}
                              {owner.houseNumber ? ` · House ${owner.houseNumber}` : ''}
                            </button>
                            <span>{owner.isActive === false ? 'Inactive owner' : 'Active owner'}</span>
                          </div>
                        </div>
                      </td>
                      <td colSpan="2" className="dash-owner-detail-collapsed">Select the owner name to view details</td>
                      <td>
                        <div className="dash-owner-actions">
                          <span className={`dash-owner-status${owner.isActive === false ? ' inactive' : ''}`}>
                            {owner.isActive === false ? 'Inactive' : 'Active'}
                          </span>
                          <button
                            type="button"
                            className="dash-filter-btn"
                            onClick={() => {
                              setEditingOwner(owner)
                              setOwnerSuccess('')
                              setOwnersError('')
                              setShowOwnerForm(true)
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className={`dash-filter-btn${owner.isActive === false ? ' primary' : ''}`}
                            disabled={updatingOwnerId === owner._id}
                            onClick={() => toggleOwnerStatus(owner)}
                          >
                            {updatingOwnerId === owner._id
                              ? 'Updating...'
                              : owner.isActive === false
                                ? 'Activate'
                                : 'Deactivate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedOwnerId === owner._id && (
                      <tr className="dash-owner-expanded-row">
                        <td colSpan="4">
                          <div className="dash-owner-detail-line">
                            {ownerColumns
                              .filter((field) => field.key !== 'name' && field.type !== 'file')
                              .map((field) => (
                                <span className="dash-owner-detail-item" key={field.key}>
                                  <b>{field.label}:</b> {owner[field.key] || '-'}
                                </span>
                              ))}
                          </div>
                          <div className="dash-owner-documents">
                            {ownerColumns
                              .filter((field) => field.type === 'file')
                              .map((field) => {
                                const imageUrl = getOwnerImageUrl(owner, field.key)

                                return imageUrl ? (
                                  <a
                                    className="dash-owner-image-link"
                                    href={imageUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    title={field.label}
                                    key={field.key}
                                  >
                                    <img
                                      className="dash-owner-image"
                                      src={imageUrl}
                                      alt={`${owner.name || 'Owner'} ${field.label}`}
                                    />
                                  </a>
                                ) : null
                              })}
                          </div>
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
              {ownersError && <p className="dash-empty">{ownersError}</p>}
              {!ownersError && ownerControls.filteredRows.length === 0 && <p className="dash-empty">No owner records found.</p>}
            </div>
            <TablePagination controls={ownerControls} />
            {previewOwner && (
              <div
                className="owner-a4-backdrop"
                role="presentation"
                onMouseDown={() => setPreviewOwner(null)}
              >
                <div
                  className="owner-a4-dialog"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${previewOwner.name || 'Owner'} details`}
                  onMouseDown={(event) => event.stopPropagation()}
                >
                  <div className="owner-a4-toolbar">
                    <span>A4 preview · {previewOwner.name || 'Owner'}</span>
                    <div>
                      <button type="button" className="dash-filter-btn primary" onClick={() => window.print()}>
                        Print
                      </button>
                      <button type="button" className="dash-filter-btn" onClick={() => setPreviewOwner(null)}>
                        Close
                      </button>
                    </div>
                  </div>
                  <div className="owner-a4-scroll">
                    <article className="owner-a4-sheet">
                      <header className="owner-a4-header">
                        <div>
                          <p className="owner-a4-eyebrow">CHSS · SECURE-GATE SYSTEM</p>
                          <h2>Owner Details</h2>
                        </div>
                        <span className={`owner-a4-status${previewOwner.isActive === false ? ' inactive' : ''}`}>
                          {previewOwner.isActive === false ? 'Inactive' : 'Active'}
                        </span>
                      </header>
                      <section className="owner-a4-profile">
                        {getOwnerImageUrl(previewOwner, 'passportPhoto') ? (
                          <img
                            className="owner-a4-passport"
                            src={getOwnerImageUrl(previewOwner, 'passportPhoto')}
                            alt={`${previewOwner.name || 'Owner'} passport size`}
                          />
                        ) : (
                          <div className="owner-a4-passport empty">No photo</div>
                        )}
                        <div>
                          <h3>{previewOwner.name || 'Unnamed owner'}</h3>
                          <p>{previewOwner.houseNumber ? `House ${previewOwner.houseNumber}` : 'House not set'}</p>
                        </div>
                      </section>
                      <dl className="owner-a4-details">
                        {ownerColumns
                          .filter((field) => field.key !== 'name' && field.type !== 'file')
                          .map((field) => (
                            <div key={field.key}>
                              <dt>{field.label}</dt>
                              <dd>{previewOwner[field.key] || '-'}</dd>
                            </div>
                          ))}
                      </dl>
                      <h4 className="owner-a4-section-title">Documents</h4>
                      <div className="owner-a4-documents">
                        {ownerColumns
                          .filter((field) => field.type === 'file' && field.key !== 'passportPhoto')
                          .map((field) => {
                            const imageUrl = getOwnerImageUrl(previewOwner, field.key)

                            return (
                              <figure key={field.key}>
                                {imageUrl ? <img src={imageUrl} alt={field.label} /> : <div className="empty">Not uploaded</div>}
                                <figcaption>{field.label}</figcaption>
                              </figure>
                            )
                          })}
                      </div>
                      <footer className="owner-a4-footer">
                        Printed on {new Date().toLocaleDateString()} · Powered by Fastym Technologies
                      </footer>
                    </article>
                  </div>
                </div>
              </div>
            )}
            {showOwnerForm && (
              <div
                className="dash-modal-backdrop"
                role="presentation"
                onMouseDown={() => {
                  setShowOwnerForm(false)
                  setEditingOwner(null)
                }}
              >
                <div className="dash-owner-modal" role="dialog" aria-modal="true" aria-labelledby="owner-form-title" onMouseDown={(event) => event.stopPropagation()}>
                  <div className="dash-card-header">
                    <div>
                      <p className="dash-card-eyebrow">OWNER RECORD</p>
                      <h2 id="owner-form-title" className="dash-card-title">
                        {editingOwner ? 'Edit owner details' : 'Add new owner'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="dash-filter-btn"
                      onClick={() => {
                        setOwnerSuccess('')
                        setShowOwnerForm(false)
                        setEditingOwner(null)
                      }}
                    >
                      Close
                    </button>
                  </div>
                  {ownerSuccess && <p className="dash-owner-success" role="status">{ownerSuccess}</p>}
                  {ownersError && <p className="dash-error" role="alert">{ownersError}</p>}
                  <form className="dash-owner-form" onSubmit={saveOwner}>
                    {ownerFields.map((field) => (
                      <label className="dash-owner-field" key={field.key}>
                        <span>{field.label}</span>
                        <input
                          name={field.key}
                          type={field.type}
                          accept={field.type === 'file' ? 'image/*' : undefined}
                          onChange={field.key === 'contactNumber' && editingOwner ? (event) => {
                            if (event.target.value.trim() !== String(editingOwner.contactNumber || '').trim()) {
                              event.target.form.elements.whatsappOptIn.checked = false
                            }
                          } : undefined}
                          defaultValue={
                            editingOwner && field.type !== 'file'
                              ? field.type === 'date'
                                ? `${editingOwner[field.key] || ''}`.slice(0, 10)
                                : editingOwner[field.key] || ''
                              : undefined
                          }
                          required={
                            editingOwner
                              ? ['name', 'fatherName', 'cnicNumber', 'dateOfBirth', 'contactNumber', 'houseNumber'].includes(
                                  field.key,
                                )
                              : true
                          }
                        />
                      </label>
                    ))}
                    <label className="dash-owner-consent">
                      <input type="checkbox" name="whatsappOptIn" defaultChecked={editingOwner?.whatsappOptIn === 'true' || editingOwner?.whatsappOptIn === true} />
                      <span>
                        Owner opts in to receive paid maintenance receipts on WhatsApp.
                        <small>Confirm consent for this contact number. Changing it clears the opt-in.</small>
                      </span>
                    </label>
                    <div className="dash-owner-form-actions">
                      <button
                        type="button"
                        className="dash-filter-btn"
                        onClick={() => {
                          setOwnerSuccess('')
                          setEditingOwner(null)
                          setShowOwnerForm(false)
                        }}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="dash-filter-btn primary" disabled={isSavingOwner}>
                        {isSavingOwner ? 'Saving...' : editingOwner ? 'Save changes' : 'Save owner'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </section>
        ) : active === 'staff' ? (
          <section className="dash-card">
            <div className="dash-card-header">
              <div>
                <p className="dash-card-eyebrow">SITE OPERATIONS</p>
                <h2 className="dash-card-title">Staff &amp; Workers Detail</h2>
              </div>
              <button
                type="button"
                className="dash-scan-btn"
                onClick={() => {
                  setEditingStaff(null)
                  setStaffSuccess('')
                  setShowStaffForm(true)
                }}
              >
                <Icon name="userPlus" className="dash-btn-icon" />
                Add staff / worker
              </button>
            </div>
            {!showStaffForm && staffSuccess && <p className="dash-owner-success" role="status">{staffSuccess}</p>}
            <TableFilters
              controls={staffControls}
              noun="staff members"
              searchPlaceholder="Search staff records"
              onRefresh={() => setStaffRefresh((refresh) => refresh + 1)}
            />
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    {staffFields.map((field) => <th key={field.key}>{field.label}</th>)}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staffControls.pagedItems.map((member) => (
                    <tr key={member._id}>
                      {staffFields.map((field) => (
                        <td
                          key={field.key}
                          className={field.key === 'name' ? 'dash-staff-name-cell' : undefined}
                          title={field.key === 'name' ? 'Double-click to open A4 preview' : undefined}
                          onDoubleClick={field.key === 'name' ? () => setPreviewStaff(member) : undefined}
                        >
                          {field.type === 'file' && member[field.key] ? (
                            <a className="dash-owner-image-link" href={member[field.key]} target="_blank" rel="noreferrer">
                              <img className="dash-owner-image" src={member[field.key]} alt={`${member.name || 'Staff member'} ${field.label}`} />
                            </a>
                          ) : (
                            member[field.key] || '-'
                          )}
                        </td>
                      ))}
                      <td>
                        <div className="dash-owner-actions">
                          <span className={`dash-owner-status${member.isActive === false ? ' inactive' : ''}`}>
                            {member.isActive === false ? 'Inactive' : 'Active'}
                          </span>
                          <button
                            type="button"
                            className="dash-filter-btn"
                            onClick={() => {
                              setEditingStaff(member)
                              setStaffSuccess('')
                              setStaffError('')
                              setShowStaffForm(true)
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className={`dash-filter-btn${member.isActive === false ? ' primary' : ''}`}
                            disabled={updatingStaffId === member._id}
                            onClick={() => toggleStaffStatus(member)}
                          >
                            {updatingStaffId === member._id
                              ? 'Updating...'
                              : member.isActive === false
                                ? 'Activate'
                                : 'Deactivate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {staffError && <p className="dash-empty">{staffError}</p>}
              {!staffError && staffControls.filteredRows.length === 0 && <p className="dash-empty">No staff records found.</p>}
            </div>
            <TablePagination controls={staffControls} />
            {previewStaff && (
              <div className="owner-a4-backdrop" role="presentation" onMouseDown={() => setPreviewStaff(null)}>
                <div
                  className="owner-a4-dialog"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${previewStaff.name || 'Staff member'} details`}
                  onMouseDown={(event) => event.stopPropagation()}
                >
                  <div className="owner-a4-toolbar">
                    <span>A4 preview · {previewStaff.name || 'Staff member'}</span>
                    <div>
                      <button type="button" className="dash-filter-btn primary" onClick={() => window.print()}>
                        Print
                      </button>
                      <button type="button" className="dash-filter-btn" onClick={() => setPreviewStaff(null)}>
                        Close
                      </button>
                    </div>
                  </div>
                  <div className="owner-a4-scroll">
                    <article className="owner-a4-sheet">
                      <header className="owner-a4-header">
                        <div>
                          <p className="owner-a4-eyebrow">CHSS · SECURE-GATE SYSTEM</p>
                          <h2>Staff / Worker Details</h2>
                        </div>
                        <span className={`owner-a4-status${previewStaff.isActive === false ? ' inactive' : ''}`}>
                          {previewStaff.isActive === false ? 'Inactive' : 'Active'}
                        </span>
                      </header>
                      <section className="owner-a4-profile">
                        {getStaffImageUrl(previewStaff) ? (
                          <img
                            className="owner-a4-passport"
                            src={getStaffImageUrl(previewStaff)}
                            alt={`${previewStaff.name || 'Staff member'} passport size`}
                          />
                        ) : (
                          <div className="owner-a4-passport empty">No photo</div>
                        )}
                        <div>
                          <h3>{previewStaff.name || 'Unnamed staff member'}</h3>
                          <p>{previewStaff.workerType || previewStaff.designation || 'Staff / worker'}</p>
                        </div>
                      </section>
                      <dl className="owner-a4-details">
                        {staffFields
                          .filter((field) => field.key !== 'name' && field.type !== 'file')
                          .map((field) => {
                            const fallbacks = { cnicNumber: 'cnic', contactNumber: 'phoneNumber', workerType: 'designation' }
                            return (
                              <div key={field.key}>
                                <dt>{field.label}</dt>
                                <dd>{previewStaff[field.key] || previewStaff[fallbacks[field.key]] || '-'}</dd>
                              </div>
                            )
                          })}
                      </dl>
                      <h4 className="owner-a4-section-title">Documents</h4>
                      <div className="owner-a4-documents">
                        {staffFields
                          .filter((field) => field.type === 'file' && field.key !== 'passportPhoto')
                          .map((field) => {
                            const imageUrl = previewStaff[field.key] || previewStaff.cnicPhotoUrl

                            return (
                              <figure key={field.key}>
                                {imageUrl ? <img src={imageUrl} alt={field.label} /> : <div className="empty">Not uploaded</div>}
                                <figcaption>{field.label}</figcaption>
                              </figure>
                            )
                          })}
                      </div>
                      <footer className="owner-a4-footer">
                        Printed on {new Date().toLocaleDateString()} · Powered by Fastym Technologies
                      </footer>
                    </article>
                  </div>
                </div>
              </div>
            )}
            {showStaffForm && (
              <div
                className="dash-modal-backdrop"
                role="presentation"
                onMouseDown={() => {
                  setShowStaffForm(false)
                  setEditingStaff(null)
                }}
              >
                <div className="dash-owner-modal" role="dialog" aria-modal="true" aria-labelledby="staff-form-title" onMouseDown={(event) => event.stopPropagation()}>
                  <div className="dash-card-header">
                    <div>
                      <p className="dash-card-eyebrow">STAFF REGISTRATION</p>
                      <h2 id="staff-form-title" className="dash-card-title">
                        {editingStaff ? 'Edit staff / worker details' : 'Add staff / worker'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="dash-filter-btn"
                      onClick={() => {
                        setShowStaffForm(false)
                        setEditingStaff(null)
                      }}
                    >
                      Close
                    </button>
                  </div>
                  {staffSuccess && <p className="dash-owner-success" role="status">{staffSuccess}</p>}
                  {staffError && <p className="dash-empty" role="alert">{staffError}</p>}
                  <form className="dash-owner-form" key={editingStaff?._id || 'new-staff'} onSubmit={saveStaff}>
                    {staffFields.map((field) => {
                      const legacyKeys = { cnicNumber: 'cnic', contactNumber: 'phoneNumber', workerType: 'designation' }
                      const currentValue = editingStaff
                        ? editingStaff[field.key] || editingStaff[legacyKeys[field.key]] || ''
                        : ''

                      return (
                        <label className="dash-owner-field" key={field.key}>
                          <span>{field.label}</span>
                          <input
                            name={field.key}
                            type={field.type}
                            accept={field.type === 'file' ? 'image/*' : undefined}
                            defaultValue={
                              editingStaff && field.type !== 'file'
                                ? field.type === 'date'
                                  ? `${currentValue}`.slice(0, 10)
                                  : currentValue
                                : undefined
                            }
                            required={
                              editingStaff
                                ? ['name', 'fatherName', 'cnicNumber', 'dateOfBirth', 'contactNumber', 'houseNumber', 'workerType'].includes(field.key)
                                : true
                            }
                          />
                        </label>
                      )
                    })}
                    <div className="dash-owner-form-actions">
                      <button
                        type="button"
                        className="dash-filter-btn"
                        onClick={() => {
                          setShowStaffForm(false)
                          setEditingStaff(null)
                        }}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="dash-filter-btn primary" disabled={isSavingStaff}>
                        {isSavingStaff ? 'Saving...' : editingStaff ? 'Save changes' : 'Save staff'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </section>
        ) : active === 'id-card' ? (
          <section className="id-card-maker-page">
            <div className="id-card-maker-heading">
              <div>
                <p className="dash-card-eyebrow">IDENTITY OPERATIONS</p>
                <h2 className="dash-card-title">Create an access card</h2>
                <p className="id-card-maker-subtitle">Build a polished CHSS identity card and print it when it is ready.</p>
              </div>
              <div className="id-card-maker-actions">
                <button type="button" className="dash-filter-btn" onClick={clearMakerForm}>
                  Clear form
                </button>
                <button type="button" className="dash-filter-btn primary" onClick={printIdCard}>
                  <Icon name="card" className="dash-btn-icon" />
                  Print card
                </button>
                <button type="button" className="dash-filter-btn primary" onClick={saveCardMakerRecord} disabled={isSavingCardMakerRecord}>
                  {isSavingCardMakerRecord ? 'Saving...' : `Issue ${idCardTab === 'id-card' ? 'ID card' : 'vehicle pass'}`}
                </button>
              </div>
            </div>

            <div className="id-card-maker-tabs" role="tablist" aria-label="Access document type">
              <button type="button" role="tab" aria-selected={idCardTab === 'id-card'} className={idCardTab === 'id-card' ? 'active' : ''} onClick={() => setIdCardTab('id-card')}>
                ID Card Maker
              </button>
              <button type="button" role="tab" aria-selected={idCardTab === 'vehicle-pass'} className={idCardTab === 'vehicle-pass' ? 'active' : ''} onClick={() => setIdCardTab('vehicle-pass')}>
                Vehicle Pass
              </button>
            </div>

            {idCardTab === 'id-card' ? <div className="id-card-maker-layout">
              <section className="dash-card id-card-form-card">
                <div className="dash-card-header">
                  <div>
                    <p className="dash-card-eyebrow">CARD DETAILS</p>
                    <h3 className="dash-card-title">Member information</h3>
                  </div>
                  <span className="id-card-form-step">01 / 01</span>
                </div>
                <div className="id-card-form-grid">
                  <label className="id-card-field id-card-field-wide">
                    <span>Card type</span>
                    <select value={idCardData.cardType} onChange={(event) => updateIdCard('cardType', event.target.value)}>
                      <option>Resident</option>
                      <option>Staff</option>
                      <option>Committee member</option>
                      <option>Family member</option>
                    </select>
                  </label>
                  <label className="id-card-field id-card-field-wide">
                    <span>CHS name</span>
                    <input value={idCardData.chsName} onChange={(event) => updateIdCard('chsName', event.target.value)} placeholder="e.g. CHSS" />
                  </label>
                  <label className="id-card-field id-card-field-wide">
                    <span>Full name</span>
                    <select
                      value={staff.some((member) => member._id === idCardData.staffId) ? idCardData.staffId : ''}
                      onChange={(event) => {
                        updateIdCard('staffId', event.target.value)
                        selectIdCardStaff(event.target.value)
                      }}
                    >
                      <option value="">Select a staff / worker</option>
                      {staff.map((member) => (
                        <option value={member._id} key={member._id}>
                          {member.name || 'Unnamed staff member'}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="id-card-field">
                    <span>Role / designation</span>
                    <input value={idCardData.role} onChange={(event) => updateIdCard('role', event.target.value)} placeholder="Resident member" />
                  </label>
                  <label className="id-card-field">
                    <span>House number</span>
                    <input value={idCardData.houseNumber} onChange={(event) => updateIdCard('houseNumber', event.target.value)} placeholder="B-204" />
                  </label>
                  <label className="id-card-field">
                    <span>CNIC / ID number</span>
                    <input value={idCardData.cnicNumber} onChange={(event) => updateIdCard('cnicNumber', event.target.value)} placeholder="35202-1234567-8" />
                  </label>
                  <label className="id-card-field">
                    <span>Contact number</span>
                    <input value={idCardData.phone} onChange={(event) => updateIdCard('phone', event.target.value)} placeholder="+92 300 1234567" />
                  </label>
                  <label className="id-card-field">
                    <span>Card issue date</span>
                    <input type="date" value={idCardData.issueDate} onChange={(event) => updateIdCard('issueDate', event.target.value)} />
                  </label>
                  <label className="id-card-field">
                    <span>Valid until</span>
                    <input type="date" value={idCardData.validUntil} readOnly aria-describedby="id-card-validity-note" />
                  </label>
                  <label className="id-card-field id-card-field-wide">
                    <span>Card number</span>
                    <input value={idCardData.cardNumber} onChange={(event) => updateIdCard('cardNumber', event.target.value)} placeholder="CHSS-2026-00001" />
                  </label>
                  <label className="id-card-upload id-card-field-wide">
                    <span>Profile photo</span>
                    <span className="id-card-upload-box">
                      <Icon name="user" className="dash-btn-icon" />
                      <span>{idCardPhoto ? 'Photo selected' : 'Upload a clear passport-size photo'}</span>
                      <input type="file" accept="image/*" onChange={handleIdCardPhoto} />
                    </span>
                  </label>
                </div>
                <div className="id-card-form-note">
                  <Icon name="card" className="dash-btn-icon" />
                  <span id="id-card-validity-note">Valid until is automatically set one year after the issue date.</span>
                </div>
              </section>

              <section className="id-card-preview-panel">
                <div className="id-card-preview-header">
                  <div>
                    <p className="dash-card-eyebrow">LIVE PREVIEW</p>
                    <h3 className="dash-card-title">Your card</h3>
                  </div>
                  <span className="id-card-ready"><span /> Ready to print</span>
                </div>
                <div className="id-card-preview-stack" id="id-card-print-area">
                  <article className="member-id-card member-id-card-front">
                    <div className="member-id-card-topline">
                      <div className="member-id-card-brand-mark">CHSS</div>
                      <div>
                        <strong className="member-id-card-society-name">{idCardData.chsName || 'CHS NAME'}</strong>
                        <span>CO-OPERATIVE HOUSING SOCIETY</span>
                      </div>
                      <span className="member-id-card-type">{idCardData.cardType}</span>
                    </div>
                    <div className="member-id-card-main">
                      <div className="member-id-card-photo">
                        {idCardPhoto ? <img src={idCardPhoto} alt="Member portrait" /> : <Icon name="user" className="dash-btn-icon" />}
                      </div>
                      <div className="member-id-card-identity">
                        <p className="member-id-card-kicker">AUTHORIZED MEMBER</p>
                        <h4>{idCardData.fullName || 'Member name'}</h4>
                        <p className="member-id-card-role">{idCardData.role || 'Role / designation'}</p>
                        <div className="member-id-card-details">
                          <span><b>HOUSE</b>{idCardData.houseNumber || '—'}</span>
                          <span><b>ID NUMBER</b>{idCardData.cnicNumber || '—'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="member-id-card-footer">
                      <span>Issued <b>{idCardData.issueDate || '—'}</b> · Valid until <b>{idCardData.validUntil || '—'}</b></span>
                      <span>{idCardData.cardNumber || 'CHSS-2026-00000'}</span>
                    </div>
                  </article>

                  <article className="member-id-card member-id-card-back">
                    <div className="member-id-card-back-brand">CHSS <span>SECURE-GATE ACCESS</span></div>
                    <div className="member-id-card-back-content">
                      <QRCodeSVG value={idCardData.cardNumber || 'CHSS-MEMBER'} size={76} bgColor="#ffffff" fgColor="#13243a" level="M" />
                      <div>
                        <p>PROPERTY OF CHSS MANAGEMENT</p>
                        <strong>{idCardData.phone || '+92 300 0000000'}</strong>
                        <span>Present this card at the gate for verified access.</span>
                      </div>
                    </div>
                    <div className="member-id-card-back-footer">If found, return to the CHSS Management Office.</div>
                  </article>
                </div>
              </section>
            </div> : (
              <div className="id-card-maker-layout">
                <section className="dash-card id-card-form-card">
                  <div className="dash-card-header">
                    <div>
                      <p className="dash-card-eyebrow">PASS DETAILS</p>
                      <h3 className="dash-card-title">Vehicle information</h3>
                    </div>
                    <span className="id-card-form-step">01 / 01</span>
                  </div>
                  <div className="id-card-form-grid">
                    <label className="id-card-field id-card-field-wide">
                      <span>CHS name</span>
                      <input value={vehiclePassData.chsName} onChange={(event) => updateVehiclePass('chsName', event.target.value)} placeholder="e.g. CHSS" />
                    </label>
                    <label className="id-card-field id-card-field-wide">
                      <span>Vehicle owner</span>
                      <input value={vehiclePassData.ownerName} onChange={(event) => updateVehiclePass('ownerName', event.target.value)} placeholder="Owner full name" />
                    </label>
                    <label className="id-card-field">
                      <span>Vehicle number</span>
                      <input value={vehiclePassData.vehicleNumber} onChange={(event) => updateVehiclePass('vehicleNumber', event.target.value)} placeholder="ABC-204" />
                    </label>
                    <label className="id-card-field">
                      <span>Vehicle type</span>
                      <select value={vehiclePassData.vehicleType} onChange={(event) => updateVehiclePass('vehicleType', event.target.value)}>
                        <option>Car</option>
                        <option>Motorcycle</option>
                        <option>Van</option>
                        <option>SUV</option>
                        <option>Truck</option>
                      </select>
                    </label>
                    <label className="id-card-field">
                      <span>Vehicle color</span>
                      <input value={vehiclePassData.vehicleColor} onChange={(event) => updateVehiclePass('vehicleColor', event.target.value)} placeholder="White" />
                    </label>
                    <label className="id-card-field">
                      <span>Contact number</span>
                      <input value={vehiclePassData.phone} onChange={(event) => updateVehiclePass('phone', event.target.value)} placeholder="+92 300 1234567" />
                    </label>
                    <label className="id-card-field">
                      <span>Issue date</span>
                      <input type="date" value={vehiclePassData.issueDate} onChange={(event) => updateVehiclePass('issueDate', event.target.value)} />
                    </label>
                    <label className="id-card-field">
                      <span>Valid until</span>
                      <input type="date" value={vehiclePassData.validUntil} readOnly />
                    </label>
                    <label className="id-card-field id-card-field-wide">
                      <span>Pass number</span>
                      <input value={vehiclePassData.passNumber} onChange={(event) => updateVehiclePass('passNumber', event.target.value)} placeholder="VP-2026-00001" />
                    </label>
                    <label className="id-card-upload id-card-field-wide">
                      <span>Vehicle photo</span>
                      <span className="id-card-upload-box">
                        <Icon name="card" className="dash-btn-icon" />
                        <span>{vehiclePassPhoto ? 'Vehicle photo selected' : 'Upload a clear vehicle photo'}</span>
                        <input type="file" accept="image/*" onChange={handleVehiclePassPhoto} />
                      </span>
                    </label>
                  </div>
                  <div className="id-card-form-note">
                    <Icon name="card" className="dash-btn-icon" />
                    <span>Vehicle passes are valid for one year from the issue date.</span>
                  </div>
                </section>

                <section className="id-card-preview-panel">
                  <div className="id-card-preview-header">
                    <div>
                      <p className="dash-card-eyebrow">LIVE PREVIEW</p>
                      <h3 className="dash-card-title">Vehicle pass</h3>
                    </div>
                    <span className="id-card-ready"><span /> Ready to print</span>
                  </div>
                  <div className="vehicle-pass-preview" id="vehicle-pass-print-area">
                    <div className="vehicle-pass-header">
                      <div className="vehicle-pass-header-copy">
                        <strong>{vehiclePassData.chsName || 'CHS NAME'}</strong>
                      </div>
                      <div className="vehicle-pass-brand-mark">CHSS</div>
                    </div>
                    <div className="vehicle-pass-photo">
                      {vehiclePassPhoto ? <img src={vehiclePassPhoto} alt="Vehicle" /> : <Icon name="vehicle" className="dash-btn-icon" />}
                    </div>
                    <div className="vehicle-pass-plate">{vehiclePassData.vehicleNumber || 'ABC-204'}</div>
                  </div>
                </section>
              </div>
            )}
            <section className="dash-card id-card-records-card">
              <div className="dash-card-header">
                <div>
                  <p className="dash-card-eyebrow">DOCUMENT RECORD</p>
                  <h3 className="dash-card-title">Current {idCardTab === 'id-card' ? 'ID card' : 'vehicle pass'}</h3>
                </div>
                <span className="id-card-record-status">Saved issuance records</span>
              </div>
              {cardMakerError && <p className="dash-error" role="alert">{cardMakerError}</p>}
              <TableFilters
                controls={cardControls}
                noun={idCardTab === 'id-card' ? 'ID cards' : 'vehicle passes'}
                searchPlaceholder={idCardTab === 'id-card' ? 'Search ID card records' : 'Search vehicle pass records'}
                onRefresh={() => setCardMakerRefresh((refresh) => refresh + 1)}
              />
              <div className="dash-table-wrap id-card-records-table-wrap">
                <table className="dash-table id-card-records-table">
                  <thead>
                    {idCardTab === 'id-card' ? (
                      <tr>
                        <th>Member name</th>
                        <th>Role</th>
                        <th>House</th>
                        <th>Card number</th>
                        <th>Issue date</th>
                        <th>Valid until</th>
                      </tr>
                    ) : (
                      <tr>
                        <th>Vehicle number</th>
                        <th>Owner</th>
                        <th>Vehicle type</th>
                        <th>Color</th>
                        <th>Issue date</th>
                        <th>Valid until</th>
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {cardControls.pagedItems.map((record) => idCardTab === 'id-card' ? (
                        <tr key={record._id}>
                          <td>{record.fullName || '—'}</td>
                          <td>{record.role || '—'}</td>
                          <td>{record.houseNumber || '—'}</td>
                          <td>{record.cardNumber || '—'}</td>
                          <td>{record.issueDate || '—'}</td>
                          <td>{record.validUntil || '—'}</td>
                        </tr>
                      ) : (
                        <tr key={record._id}>
                          <td><strong>{record.vehicleNumber || '—'}</strong></td>
                          <td>{record.ownerName || '—'}</td>
                          <td>{record.vehicleType || '—'}</td>
                          <td>{record.vehicleColor || '—'}</td>
                          <td>{record.issueDate || '—'}</td>
                          <td>{record.validUntil || '—'}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {cardControls.filteredRows.length === 0 && (
                  <p className="dash-empty">
                    {cardControls.totalCount === 0 ? 'No records have been issued yet.' : 'No records match the selected filters.'}
                  </p>
                )}
              </div>
              <TablePagination controls={cardControls} />
            </section>
          </section>
        ) : active === 'maintenance' ? (
          <section className="maintenance-page">
            <div className="maintenance-header">
              <div>
                <p className="dash-card-eyebrow">MAINTENANCE OPERATIONS</p>
                <h2 className="dash-card-title">Create maintenance receipt</h2>
              </div>
              <div className="maintenance-actions">
                <button type="button" className="dash-filter-btn" onClick={() => setMaintenanceReceipt((current) => ({
                  ...current,
                  receiptNumber: `MR-${new Date().getFullYear()}-${String((maintenanceRecords.length || 0) + 1).padStart(5, '0')}`,
                  status: 'Unpaid',
                }))}>
                  Reset receipt
                </button>
                <button type="button" className="dash-filter-btn primary" onClick={() => issueMaintenanceReceipts(true)} disabled={isGeneratingReceipts || isIssuingReceipt}>
                  {isGeneratingReceipts ? 'Generating...' : 'Generate for all owners'}
                </button>
                <button type="button" className="dash-filter-btn primary" onClick={() => issueMaintenanceReceipts(false)} disabled={isIssuingReceipt || isGeneratingReceipts}>
                  {isIssuingReceipt ? 'Issuing...' : 'Issue receipt'}
                </button>
              </div>
            </div>

            <div className="maintenance-layout">
              <section className="dash-card maintenance-form-card">
                <div className="dash-card-header">
                  <div>
                    <p className="dash-card-eyebrow">RECEIPT DETAIL</p>
                    <h3 className="dash-card-title">Maintenance slip</h3>
                  </div>
                </div>

                {maintenanceError && <p className="dash-error" role="alert">{maintenanceError}</p>}
                {ownersError && <p className="dash-error" role="alert">{ownersError}</p>}

                <div className="maintenance-form-grid">
                  <label className="maintenance-field">
                    <span>Receipt number</span>
                    <input value={maintenanceReceipt.receiptNumber} onChange={(event) => updateMaintenanceReceipt('receiptNumber', event.target.value)} />
                  </label>
                  <label className="maintenance-field">
                    <span>Owner</span>
                    <select
                      value={owners.some((owner) => owner._id === maintenanceReceipt.ownerId) ? maintenanceReceipt.ownerId : ''}
                      onChange={(event) => {
                        const selectedOwner = owners.find((owner) => owner._id === event.target.value)
                        setMaintenanceReceipt((current) => ({
                          ...current,
                          ownerId: selectedOwner?._id || '',
                          ownerName: selectedOwner?.name || '',
                          houseNumber: selectedOwner?.houseNumber || '',
                        }))
                      }}
                    >
                      <option value="">Select owner</option>
                      {owners.filter((owner) => owner._id).map((owner) => (
                        <option value={owner._id} key={owner._id}>
                          {owner.name || 'Unnamed owner'}{owner.houseNumber ? ` · House ${owner.houseNumber}` : ''} · ID {owner._id}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="maintenance-field">
                    <span>House number</span>
                    <input value={maintenanceReceipt.houseNumber} onChange={(event) => updateMaintenanceReceipt('houseNumber', event.target.value)} />
                  </label>
                  <label className="maintenance-field">
                    <span>Billing month</span>
                    <input type="month" value={maintenanceReceipt.billingMonth} onChange={(event) => updateMaintenanceReceipt('billingMonth', event.target.value)} />
                  </label>
                  <label className="maintenance-field">
                    <span>Issue date</span>
                    <input type="date" value={maintenanceReceipt.issueDate} onChange={(event) => updateMaintenanceReceipt('issueDate', event.target.value)} />
                  </label>
                  <label className="maintenance-field">
                    <span>Due date</span>
                    <input type="date" value={maintenanceReceipt.dueDate} onChange={(event) => updateMaintenanceReceipt('dueDate', event.target.value)} />
                  </label>
                  <label className="maintenance-field">
                    <span>Amount</span>
                    <input type="number" min="0" value={maintenanceReceipt.amount} onChange={(event) => updateMaintenanceReceipt('amount', event.target.value)} />
                  </label>
                  <label className="maintenance-field maintenance-field-wide">
                    <span>Description</span>
                    <input value={maintenanceReceipt.description} onChange={(event) => updateMaintenanceReceipt('description', event.target.value)} />
                  </label>
                  <label className="maintenance-field">
                    <span>Status</span>
                    <select value={maintenanceReceipt.status} onChange={(event) => updateMaintenanceReceipt('status', event.target.value)}>
                      <option value="Unpaid">Unpaid</option>
                      <option value="Paid">Paid</option>
                      <option value="Partial">Partial</option>
                    </select>
                  </label>
                </div>
              </section>

              <section className="dash-card maintenance-preview-card">
                <div className="dash-card-header">
                  <div>
                    <p className="dash-card-eyebrow">LIVE PREVIEW</p>
                    <h3 className="dash-card-title">Maintenance slip</h3>
                  </div>
                  <span className={`receipt-status-badge ${(maintenanceReceipt.status || 'Unpaid').toLowerCase()}`}>
                    {maintenanceReceipt.status || 'Unpaid'}
                  </span>
                </div>

                <div className="maintenance-slip-preview">
                  <div className="maintenance-slip-header">
                    <div>
                      <p className="maintenance-slip-brand">CHS SOCIETY</p>
                      <h4>Maintenance Receipt</h4>
                    </div>
                    <span className="maintenance-slip-number">{maintenanceReceipt.receiptNumber || 'MR-2026-00001'}</span>
                  </div>
                  <div className="maintenance-slip-body">
                    <div className="maintenance-slip-row">
                      <span>Owner</span>
                      <strong>{maintenanceReceipt.ownerName || 'Owner name'}</strong>
                    </div>
                    <div className="maintenance-slip-row">
                      <span>House</span>
                      <strong>{maintenanceReceipt.houseNumber || 'House number'}</strong>
                    </div>
                    <div className="maintenance-slip-row">
                      <span>Billing month</span>
                      <strong>{maintenanceReceipt.billingMonth || '2026-09'}</strong>
                    </div>
                    <div className="maintenance-slip-row">
                      <span>Issue date</span>
                      <strong>{maintenanceReceipt.issueDate || '—'}</strong>
                    </div>
                    <div className="maintenance-slip-row">
                      <span>Due date</span>
                      <strong>{maintenanceReceipt.dueDate || '—'}</strong>
                    </div>
                    <div className="maintenance-slip-row amount-row">
                      <span>Amount</span>
                      <strong>PKR {Number(maintenanceReceipt.amount || 0).toLocaleString()}</strong>
                    </div>
                    <div className="maintenance-slip-row description-row">
                      <span>Description</span>
                      <strong>{maintenanceReceipt.description || 'Monthly maintenance charges'}</strong>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            <section className="dash-card maintenance-records-card">
              <div className="dash-card-header">
                <div>
                  <p className="dash-card-eyebrow">RECORDS</p>
                  <h3 className="dash-card-title">Receipt issuance record</h3>
                </div>
              </div>
              <TableFilters
                controls={maintenanceControls}
                noun="receipts"
                searchPlaceholder="Search owner, house, receipt or month"
                onRefresh={() => setMaintenanceRefresh((refresh) => refresh + 1)}
              />
              <div className="dash-table-wrap">
                <table className="dash-table maintenance-records-table">
                  <thead>
                    <tr>
                      <th>Receipt folder</th>
                      <th>Owner</th>
                      <th>House</th>
                      <th>Billing month</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {maintenanceControls.pagedItems.map((record) => (
                      <tr key={record._id || `${record.receiptNumber}-${record.ownerName}`}>
                        <td>
                          <div className="dash-owner-folder">
                            <span className="dash-owner-folder-icon">
                              <Icon name="archive" className="dash-btn-icon" />
                            </span>
                            <div>
                              <strong>{record.receiptNumber || 'MR-00000'}</strong>
                              <span>Maintenance receipt</span>
                            </div>
                          </div>
                        </td>
                        <td>{record.ownerName || '—'}</td>
                        <td>{record.houseNumber || '—'}</td>
                        <td>{record.billingMonth || '—'}</td>
                        <td>PKR {Number(record.amount || 0).toLocaleString()}</td>
                        <td>
                          <span className={`receipt-status-badge ${(record.status || 'Unpaid').toLowerCase()}`}>
                            {record.status || 'Unpaid'}
                          </span>
                        </td>
                        <td>
                          {record.whatsappStatus ? (
                            <>
                              <span className={`whatsapp-status ${record.whatsappStatus}`}>
                                {record.whatsappStatus === 'sent' ? 'Accepted by WhatsApp' : record.whatsappStatus}
                              </span>
                              {record.whatsappError && <p>{record.whatsappError}</p>}
                              {['pending', 'unknown'].includes(record.whatsappStatus) && (
                                <p>Check WhatsApp before sending again.</p>
                              )}
                            </>
                          ) : 'Not tracked'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {maintenanceRecords.length === 0 && <p className="dash-empty">No maintenance receipts issued yet.</p>}
                {maintenanceRecords.length > 0 && maintenanceControls.filteredRows.length === 0 && (
                  <p className="dash-empty">No receipt records match the selected filters.</p>
                )}
              </div>
              <TablePagination controls={maintenanceControls} />
            </section>
          </section>
        ) : active === 'receipts' ? (
          <>
          <section className="dash-stats dash-receipt-stats" aria-label="Receipt summary">
            {receiptSummaryCards.map((card) => (
              <div className={`dash-stat-card tone-${card.tone}`} key={card.label}>
                <span className={`dash-stat-icon tone-${card.tone}`}>
                  <Icon name={card.icon} className="dash-btn-icon" />
                </span>
                <p className="dash-stat-label">{card.label}</p>
                <p className="dash-stat-value">{card.value}</p>
                <p className="dash-stat-sub">{card.sub}</p>
              </div>
            ))}
          </section>
          <section className="dash-card">
            <div className="dash-card-header">
              <div>
                <p className="dash-card-eyebrow">MAINTENANCE OPERATIONS</p>
                <h2 className="dash-card-title">Receipts record</h2>
              </div>
            </div>
            <TableFilters
              controls={receiptControls}
              noun="receipts"
              searchPlaceholder="Search owner, house, receipt or month"
              onRefresh={() => setMaintenanceRefresh((refresh) => refresh + 1)}
              onClear={() => setReceiptStatusFilter('All')}
            >
              <label className="dash-filter-field">
                <span>Payment status</span>
                <select value={receiptStatusFilter} onChange={(event) => setReceiptStatusFilter(event.target.value)}>
                  <option value="All">All statuses</option>
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                </select>
              </label>
            </TableFilters>
            <div className="dash-table-wrap">
              <table className="dash-table maintenance-records-table">
                <thead>
                  <tr>
                    <th>Receipt folder</th>
                    <th>Owner</th>
                    <th>House</th>
                    <th>Billing month</th>
                    <th>Issue date</th>
                    <th>Due date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {receiptControls.pagedItems.map((folder) => {
                    const isExpanded = expandedReceiptFolder === folder.key

                    return (
                      <Fragment key={folder.key}>
                        <tr className="receipt-folder-row">
                          <td>
                            <div className="receipt-folder-toggle">
                              <span className="dash-owner-folder-icon">
                                <Icon name="archive" className="dash-btn-icon" />
                              </span>
                              <span className="receipt-folder-label">
                                <strong>{folder.ownerName}</strong>
                                <span>{folder.records.length} monthly receipt{folder.records.length === 1 ? '' : 's'}</span>
                              </span>
                            </div>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="receipt-owner-toggle"
                              aria-expanded={isExpanded}
                              onClick={() => setExpandedReceiptFolder(isExpanded ? null : folder.key)}
                            >
                              {folder.ownerName}
                            </button>
                          </td>
                          <td>{folder.houseNumber}</td>
                          <td>{folder.records.length} month{folder.records.length === 1 ? '' : 's'}</td>
                          <td>—</td>
                          <td>—</td>
                          <td>—</td>
                          <td>—</td>
                        </tr>
                        {isExpanded && folder.records.map((record) => (
                          <tr className="receipt-month-row" key={record._id || `${record.receiptNumber}-${record.billingMonth}`}>
                            <td>
                              <span className="receipt-month-label">
                                <strong>{record.receiptNumber || 'MR-00000'}</strong>
                                <span>{record.billingMonth || 'Month not set'}</span>
                              </span>
                            </td>
                            <td>{record.ownerName || '—'}</td>
                            <td>{record.houseNumber || '—'}</td>
                            <td>{record.billingMonth || '—'}</td>
                            <td>{record.issueDate || '—'}</td>
                            <td>{record.dueDate || '—'}</td>
                            <td>PKR {Number(record.amount || 0).toLocaleString()}</td>
                            <td>
                              <span className={`receipt-status-badge ${(record.status || 'Unpaid').toLowerCase()}`}>
                                {record.status || 'Unpaid'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
              {maintenanceRecords.length === 0 && <p className="dash-empty">No receipt records have been issued yet.</p>}
              {maintenanceRecords.length > 0 && receiptControls.filteredRows.length === 0 && (
                <p className="dash-empty">No receipt records match the selected filters.</p>
              )}
            </div>
            <TablePagination controls={receiptControls} />
          </section>
          </>
        ) : active === 'complaints' ? (
          <>
          <section className="dash-stats dash-complaint-stats" aria-label="Complaint summary">
            {complaintSummaryCards.map((card) => (
              <div className={`dash-stat-card tone-${card.tone}`} key={card.label}>
                <span className={`dash-stat-icon tone-${card.tone}`}>
                  <Icon name="flag" className="dash-btn-icon" />
                </span>
                <p className="dash-stat-label">{card.label}</p>
                <p className="dash-stat-value">{card.value.toLocaleString()}</p>
                <p className="dash-stat-sub">{card.sub}</p>
              </div>
            ))}
          </section>
          <section className="dash-card">
            <div className="dash-card-header">
              <div>
                <p className="dash-card-eyebrow">COMPLAINT OPERATIONS</p>
                <h2 className="dash-card-title">Complaint Tracking</h2>
              </div>
            </div>
            <TableFilters
              controls={complaintControls}
              noun="complaints"
              searchPlaceholder="Search complaints or ID"
              onRefresh={() => setComplaintRefresh((refresh) => refresh + 1)}
            />
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>{complaintColumns.map((column) => <th key={column.key}>{column.label}</th>)}</tr>
                </thead>
                <tbody>
                  {complaintControls.pagedItems.map((complaint) => {
                    const edit = complaintEdits[complaint._id] || {}
                    const isSaving = savingComplaintId === complaint._id

                    return (
                      <tr key={complaint._id}>
                        {complaintColumns.map((column) => {
                          if (column.key === 'picture') {
                            return (
                              <td key={column.key}>
                                {complaint.picture ? (
                                  <a className="dash-owner-image-link" href={complaint.picture} target="_blank" rel="noreferrer">
                                    <img className="dash-owner-image" src={complaint.picture} alt={`Complaint ${complaint.complaintId || ''}`} />
                                  </a>
                                ) : '-'}
                              </td>
                            )
                          }

                          if (column.key === 'status') {
                            return (
                              <td key={column.key}>
                                <select
                                  className="dash-complaint-input dash-complaint-status"
                                  value={edit.status ?? complaint.status ?? 'Open'}
                                  onChange={(event) => updateComplaintEdit(complaint._id, 'status', event.target.value)}
                                >
                                  <option>Open</option>
                                  <option>In Progress</option>
                                  <option>Resolved</option>
                                  <option>Closed</option>
                                </select>
                              </td>
                            )
                          }

                          if (column.key === 'remark') {
                            return (
                              <td key={column.key}>
                                <div className="dash-complaint-remark">
                                  <input
                                    className="dash-complaint-input"
                                    value={edit.remark ?? complaint.remark ?? ''}
                                    placeholder="Add remark"
                                    onChange={(event) => updateComplaintEdit(complaint._id, 'remark', event.target.value)}
                                  />
                                  <button
                                    type="button"
                                    className="dash-filter-btn primary dash-complaint-save"
                                    disabled={isSaving}
                                    onClick={() => saveComplaintUpdate(complaint)}
                                  >
                                    {isSaving ? 'Saving...' : 'Save'}
                                  </button>
                                </div>
                              </td>
                            )
                          }

                          return <td key={column.key}>{complaint[column.key] || '-'}</td>
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {complaintError && <p className="dash-empty">{complaintError}</p>}
              {!complaintError && complaintControls.filteredRows.length === 0 && <p className="dash-empty">No complaints found.</p>}
            </div>
            <TablePagination controls={complaintControls} />
          </section>
          </>
        ) : active === 'complaint-qr' ? (
          <section className="dash-card dash-complaint-qr">
            <p className="dash-card-eyebrow">COMPLAINT OPERATIONS</p>
            <h2 className="dash-card-title">Complaint registration QR code</h2>
            <div className="dash-qr-panel">
              <div className="dash-qr-code">
                <QRCodeSVG value={complaintRegistrationUrl} size={224} level="M" includeMargin />
                <div className="dash-qr-url">
                  <span>{complaintRegistrationUrl}</span>
                  <button type="button" className="dash-filter-btn" onClick={copyComplaintRegistrationUrl}>
                    {complaintLinkCopied ? 'Copied' : 'Copy link'}
                  </button>
                </div>
              </div>
              <div className="dash-qr-copy">
                <p>Scan this code to open the complaint registration form on any device.</p>
                <a className="dash-filter-btn primary" href={complaintRegistrationUrl} target="_blank" rel="noreferrer">
                  Open registration form
                </a>
              </div>
            </div>
          </section>
        ) : active === 'visitors' ? (
          <section className="dash-card">
            <div className="dash-card-header">
              <div>
                <p className="dash-card-eyebrow">SITE OPERATIONS</p>
                <h2 className="dash-card-title">Visitor Register</h2>
              </div>
              <button type="button" className="dash-scan-btn">
                <Icon name="userPlus" className="dash-btn-icon" />
                Register visitor
              </button>
            </div>
            <TableFilters
              controls={visitorControls}
              noun="visitors"
              searchPlaceholder="Search visitor records"
              onRefresh={() => setVisitorRefresh((refresh) => refresh + 1)}
            />
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    {visitorColumnsInTable.map((column) => (
                      <th key={column.key}>{column.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visitorControls.pagedItems.map((visitor, index) => (
                    <tr key={visitor._id || visitor.id || index}>
                      {visitorColumnsInTable.map((column) => {
                        const value = getVisitorFieldValue(visitor, column.key)
                        const isStatus = column.key.toLowerCase() === 'visitorstatus'

                        return (
                          <td key={column.key}>
                            {isStatus && value ? (
                              <span className="dash-table-status">{value}</span>
                            ) : (
                              value || '-'
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {visitorError && <p className="dash-empty">{visitorError}</p>}
              {!visitorError && visitorControls.filteredRows.length === 0 && (
                <p className="dash-empty">No visitor records found.</p>
              )}
            </div>
            <TablePagination controls={visitorControls} />
          </section>
        ) : (
          <section className="dash-card dash-placeholder">
            <p className="dash-card-eyebrow">SITE OPERATIONS</p>
            <h2 className="dash-card-title">{page.title}</h2>
            <p className="dash-empty">
              The {page.title.toLowerCase()} module is coming soon.
            </p>
          </section>
        )}
      </main>
      {maintenanceSuccess && (
        <div className="dash-success-backdrop" role="presentation">
          <section
            className="dash-success-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="maintenance-success-title"
          >
            <div className="dash-success-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="m5 12 4 4L19 6" />
              </svg>
            </div>
            <h2 id="maintenance-success-title">Successfully issued</h2>
            <p>{maintenanceSuccess}</p>
          </section>
        </div>
      )}
    </div>
  )
}

export default Dashboard
