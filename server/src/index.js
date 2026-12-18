import bcrypt from 'bcryptjs'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import multer from 'multer'
import { mkdirSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes, randomUUID } from 'node:crypto'
import { sendPaidReceipt } from './whatsappReceipts.js'

dotenv.config({
  path: join(dirname(fileURLToPath(import.meta.url)), '../.env'),
})

const app = express()
const port = Number(process.env.PORT || 4000)
const databaseName = process.env.MONGODB_DB_NAME || 'CHS'
const uploadsDirectory = join(dirname(fileURLToPath(import.meta.url)), '../uploads')
const sessionSecret = randomBytes(32)

mkdirSync(uploadsDirectory, { recursive: true })

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDirectory,
    filename: (request, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname)}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (request, file, callback) => callback(null, file.mimetype.startsWith('image/')),
})

// CLIENT_ORIGIN accepts a comma-separated list so the portal (web) and CHS (native/web) can share this server
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

// Vite/Expo pick a fallback port when their default is busy, so allow any localhost/127.0.0.1 origin in dev
const isLoopbackDevOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)

app.use(cors({
  origin: (origin, callback) => {
    // Requests with no origin (native apps, curl, server-to-server) aren't subject to CORS
    if (!origin || allowedOrigins.includes(origin) || isLoopbackDevOrigin(origin)) return callback(null, true)
    callback(new Error(`Origin ${origin} is not allowed by CORS`))
  },
}))
app.use(express.json())
app.use('/uploads', express.static(uploadsDirectory))

function requireAuthenticatedUser(request, response, next) {
  const authorization = request.get('Authorization') || ''
  const match = /^Bearer (.+)$/.exec(authorization)
  if (!match) return response.status(401).json({ error: 'Sign in to manage WhatsApp consent or issue a paid receipt.' })
  try {
    jwt.verify(match[1], sessionSecret, { algorithms: ['HS256'] })
    return next()
  } catch {
    return response.status(401).json({ error: 'Your session has expired. Sign in again.' })
  }
}

function findCollection(collections, patterns) {
  // Match by pattern priority first, so more specific patterns win over generic ones
  for (const pattern of patterns) {
    const match = collections.find((name) => pattern.test(name))
    if (match) return match
  }
  return undefined
}

async function findUsersCollection(database) {
  const configuredName = process.env.MONGODB_USERS_COLLECTION
  if (configuredName) return database.collection(configuredName)

  const collections = (await database.listCollections().toArray()).map(
    (collection) => collection.name,
  )
  const collectionName = findCollection(collections, [/login[_ -]?users?/i, /^users?$/i, /users?/i])
  return database.collection(collectionName || 'users')
}

async function findVisitorsCollection(database) {
  const configuredName = process.env.MONGODB_VISITORS_COLLECTION
  if (configuredName) return database.collection(configuredName)

  const collections = (await database.listCollections().toArray()).map(
    (collection) => collection.name,
  )
  const collectionName = findCollection(collections, [/visitor/i, /guest/i, /entry/i])
  return collectionName ? database.collection(collectionName) : null
}

function getVisitorMonthQuery(year, monthIndex) {
  const monthAbbr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][monthIndex]
  const month = String(monthIndex + 1).padStart(2, '0')

  return {
    $or: [
      { entryDate: { $regex: `^\\d{1,2} ${monthAbbr} ${year}$`, $options: 'i' } },
      { entryDate: { $regex: `^${year}-${month}` } },
      { entryDate: { $exists: false }, date: { $gte: new Date(year, monthIndex, 1), $lt: new Date(year, monthIndex + 1, 1) } },
      { entryDate: { $exists: false }, date: { $regex: `^\\d{1,2} ${monthAbbr} ${year}$`, $options: 'i' } },
      { entryDate: { $exists: false }, date: { $regex: `^${year}-${month}` } },
      { entryDate: { $exists: false }, date: { $exists: false }, checkIn: { $gte: new Date(year, monthIndex, 1), $lt: new Date(year, monthIndex + 1, 1) } },
      { entryDate: { $exists: false }, date: { $exists: false }, checkIn: { $regex: `^\\d{1,2} ${monthAbbr} ${year}$`, $options: 'i' } },
      { entryDate: { $exists: false }, date: { $exists: false }, checkIn: { $regex: `^${year}-${month}` } },
      {
        entryDate: { $exists: false },
        date: { $exists: false },
        checkIn: { $exists: false },
        createdAt: { $gte: new Date(year, monthIndex, 1), $lt: new Date(year, monthIndex + 1, 1) },
      },
    ],
  }
}

function getVisitorRecordDate(visitor) {
  for (const value of [visitor.entryDate, visitor.date, visitor.checkIn, visitor.createdAt]) {
    if (!value) continue
    const date = value instanceof Date ? value : new Date(value)
    if (!Number.isNaN(date.getTime())) return date
  }
  return null
}

async function findOwnersCollection(database) {
  const configuredName = process.env.MONGODB_OWNERS_COLLECTION
  if (configuredName) return database.collection(configuredName)
  return database.collection('owners')
}

async function findStaffCollection(database) {
  const configuredName = process.env.MONGODB_STAFF_COLLECTION
  if (configuredName) return database.collection(configuredName)
  return database.collection('staff')
}

function getCredentialQuery(email) {
  return {
    $or: [
      { email },
      { emailAddress: email },
      { userEmail: email },
      { username: email },
      { userName: email },
      { loginId: email },
      { userId: email },
      { memberId: email },
    ],
  }
}

async function passwordsMatch(inputPassword, storedPassword) {
  if (!storedPassword) return false
  if (/^\$2[aby]?\$/.test(storedPassword)) {
    return bcrypt.compare(inputPassword, storedPassword)
  }
  return inputPassword === storedPassword
}

async function getDashboardData() {
  const database = mongoose.connection.useDb(databaseName).db
  const collectionNames = (await database.listCollections().toArray()).map(
    (collection) => collection.name,
  )

  const collectionCounts = await Promise.all(
    collectionNames.map(async (name) => [name, await database.collection(name).countDocuments()]),
  )
  const counts = Object.fromEntries(collectionCounts)

  const visitorCollection = findCollection(collectionNames, [/visitor/i, /guest/i, /entry/i])
  const complaintCollection = findCollection(collectionNames, [/complaint/i, /issue/i])
  const ownerCollection = findCollection(collectionNames, [/owner/i, /resident/i, /member/i])
  const idCardCollection = findCollection(collectionNames, [/card/i, /id/i])

  const currentDate = new Date()
  const currentYear = currentDate.getFullYear()
  const visitorCollectionRef = visitorCollection ? database.collection(visitorCollection) : null
  const visitorRecords = visitorCollectionRef
    ? await visitorCollectionRef
        .find({})
        .project({
          entryDate: 1,
          date: 1,
          checkIn: 1,
          createdAt: 1,
          gender: 1,
          englishName: 1,
          name: 1,
          fullName: 1,
          visitorName: 1,
          visitorType: 1,
          houseNumber: 1,
          flat: 1,
          unit: 1,
          purposeOfVisit: 1,
          purpose: 1,
          status: 1,
          visitorStatus: 1,
          gate: 1,
          gateName: 1,
          gateNumber: 1,
          entryGate: 1,
          checkInGate: 1,
          gateId: 1,
        })
        .toArray()
    : []
  const monthlyVisitorCounts = Array(12).fill(0)
  const monthlyGenderCounts = { male: 0, female: 0 }
  const visitorStatuses = { checkedIn: 0, checkedOut: 0, other: 0 }
  for (const visitor of visitorRecords) {
    const visitDate = getVisitorRecordDate(visitor)
    if (visitDate && visitDate.getFullYear() === currentYear) {
      const monthIndex = visitDate.getMonth()
      monthlyVisitorCounts[monthIndex] += 1
      if (monthIndex === currentDate.getMonth()) {
        const gender = `${visitor.gender ?? ''}`.trim().toLowerCase()
        if (gender === 'male' || gender === 'm') monthlyGenderCounts.male += 1
        if (gender === 'female' || gender === 'f') monthlyGenderCounts.female += 1
      }
    }

    const status = `${visitor.status || visitor.visitorStatus || ''}`.trim().toLowerCase()
    if (status === 'checked in' || status === 'in') visitorStatuses.checkedIn += 1
    else if (status === 'checked out' || status === 'out') visitorStatuses.checkedOut += 1
    else visitorStatuses.other += 1
  }
  const visitorsByGate = Object.entries(
    visitorRecords.reduce((gateCounts, visitor) => {
      const gateValue =
        visitor.gateName ||
        visitor.gate ||
        visitor.gateNumber ||
        visitor.entryGate ||
        visitor.checkInGate ||
        visitor.gateId
      if (!gateValue) return gateCounts
      const gateName = `${gateValue}`.trim()
      if (!gateName) return gateCounts
      gateCounts[gateName] = (gateCounts[gateName] || 0) + 1
      return gateCounts
    }, {}),
  )
    .map(([name, count]) => ({ name, count }))
    .sort((first, second) => second.count - first.count || first.name.localeCompare(second.name))

  const toMovementRecord = (visitor) => ({
    id: String(visitor._id),
    name: visitor.name || visitor.fullName || visitor.visitorName || visitor.englishName || 'Unnamed visitor',
    detail:
      visitor.visitorType ||
      visitor.purpose ||
      visitor.purposeOfVisit ||
      'Visitor record',
    houseNumber: visitor.houseNumber || visitor.flat || visitor.unit || '',
    date: visitor.entryDate || visitor.date || visitor.checkIn || visitor.createdAt || '',
    status: visitor.status || visitor.visitorStatus || (visitor.checkOut ? 'Checked Out' : 'Checked In'),
    visitorType: visitor.visitorType || '',
  })
  const toRegistryRecord = (record, kind) => ({
    id: String(record._id),
    name: record.name || record.fullName || 'Unnamed',
    fatherName: record.fatherName || '',
    detail:
      kind === 'staff'
        ? [record.workerType || record.designation, record.companyName].filter(Boolean).join(' · ')
        : record.streetBlock || '',
    houseNumber: record.houseNumber || '',
    contact: record.contactNumber || record.phoneNumber || '',
    cnic: record.cnicNumber || record.cnic || '',
    date: record.createdAt || record.joiningDate || '',
    isActive: record.isActive !== false,
  })
  const readRecentRegistry = async (collectionName, kind) => {
    if (!collectionNames.includes(collectionName)) return []
    const records = await database
      .collection(collectionName)
      .find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .toArray()
    return records.map((record) => toRegistryRecord(record, kind))
  }
  const [recentOwners, recentStaff] = await Promise.all([
    readRecentRegistry('owners', 'owner'),
    readRecentRegistry('staff', 'staff'),
  ])

  const complaintRecords = complaintCollection
    ? await database
        .collection(complaintCollection)
        .find({})
        .sort({ createdAt: -1, submittedAt: -1, _id: -1 })
        .toArray()
    : []
  const activeComplaints = complaintRecords.filter((complaint) => {
    const status = `${complaint.status ?? 'Open'}`.trim().toLowerCase()
    return !['resolved', 'closed', 'completed', 'cancelled', 'canceled', 'rejected'].includes(status)
  })
  const highPriorityComplaints = activeComplaints.filter((complaint) =>
    ['high', 'urgent', 'critical'].includes(
      `${complaint.priority ?? complaint.severity ?? ''}`.trim().toLowerCase(),
    ),
  ).length

  const idCardCount = idCardCollection
    ? idCardCollection.toLowerCase() === 'cardmaker'
      ? await database.collection(idCardCollection).countDocuments({
          $or: [{ documentType: 'id-card' }, { documentType: { $exists: false }, cardNumber: { $exists: true } }],
        })
      : counts[idCardCollection]
    : 0

  const recentVisitors = visitorCollection
    ? await database
        .collection(visitorCollection)
        .find({})
        .sort({ createdAt: -1, date: -1, _id: -1 })
        .limit(5)
        .toArray()
    : []

  return {
    database: databaseName,
    collections: collectionNames,
    counts,
    stats: {
      visitors: visitorCollection ? counts[visitorCollection] : 0,
      visitorsThisMonth: monthlyVisitorCounts[currentDate.getMonth()],
      maleVisitorsThisMonth: monthlyGenderCounts.male,
      femaleVisitorsThisMonth: monthlyGenderCounts.female,
      visitorStatuses,
      visitorsByGate,
      monthlyVisitors: monthlyVisitorCounts.map((count, monthIndex) => ({
        month: new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(currentYear, monthIndex, 1)),
        count,
      })),
      visitorChartYear: currentYear,
      owners: ownerCollection ? counts[ownerCollection] : 0,
      complaints: activeComplaints.length,
      highPriorityComplaints,
      idCards: idCardCount,
    },
    recentVisitors: recentVisitors.map(toMovementRecord),
    recentOwners,
    recentStaff,
    recentComplaints: activeComplaints.slice(0, 4).map((complaint) => ({
      id: String(complaint._id),
      title: complaint.subject || complaint.title || complaint.category || 'General complaint',
      flat: complaint.houseNumber || complaint.flat || complaint.unit || 'Location unavailable',
      priority: complaint.priority || complaint.severity || 'Normal',
      status: complaint.status || 'Open',
    })),
  }
}

function formatVisitorValue(value) {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toLocaleString()
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

app.get('/api/health', (request, response) => {
  response.json({ connected: mongoose.connection.readyState === 1, database: databaseName })
})

app.get('/api/visitors', async (request, response) => {
  try {
    const database = mongoose.connection.useDb(databaseName).db
    const visitors = await findVisitorsCollection(database)

    if (!visitors) {
      return response.json({ collection: null, visitors: [] })
    }

    // Scope results to the requesting user (CHS sends x-user-email); requests without it (e.g. the portal) see everything.
    const requestingUserEmail = `${request.headers['x-user-email'] ?? ''}`.trim().toLowerCase()
    // Legacy records saved before ownership tracking have no createdByEmail and stay visible to every user.
    const query = requestingUserEmail
      ? {
          $or: [
            { createdByEmail: requestingUserEmail },
            { createdByEmail: { $exists: false } },
            { createdByEmail: null },
            { createdByEmail: '' },
          ],
        }
      : {}

    // Optional ?month=YYYY-MM filter, matched across supported visitor date fields.
    const monthMatch = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(`${request.query.month ?? ''}`)
    if (monthMatch) {
      const year = Number(monthMatch[1])
      const monthIndex = Number(monthMatch[2]) - 1
      query.$and = [getVisitorMonthQuery(year, monthIndex)]
    }

    const records = await visitors.find(query).sort({ createdAt: -1, date: -1, _id: -1 }).toArray()
    const fields = [...new Set(records.flatMap((visitor) => Object.keys(visitor)))]

    return response.json({
      collection: visitors.collectionName,
      fields,
      visitors: records.map((visitor) =>
        Object.fromEntries(
          Object.entries(visitor).map(([field, value]) => [field, formatVisitorValue(value)]),
        ),
      ),
    })
  } catch (error) {
    console.error('Visitor register error:', error)
    return response.status(503).json({ error: 'Unable to read visitor records from MongoDB.' })
  }
})

app.post('/api/visitors', async (request, response) => {
  const fields = request.body || {}
  const requiredFields = [
    'cnic',
    'englishName',
    'fatherName',
    'countryOfStay',
    'gender',
    'dateOfBirth',
    'dateOfIssue',
    'dateOfExpiry',
    'purposeOfVisit',
    'houseNumber',
    'phoneNumber',
    'visitorType',
    'visitorStatus',
  ]
  const missingField = requiredFields.find((field) => !`${fields[field] ?? ''}`.trim())

  if (missingField) {
    return response.status(400).json({ error: 'Complete all required visitor details.' })
  }

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const visitors = (await findVisitorsCollection(database)) || database.collection('visitors')
    const createdByEmail = `${request.headers['x-user-email'] ?? ''}`.trim().toLowerCase()
    const result = await visitors.insertOne({
      ...fields,
      createdByEmail: createdByEmail || undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    return response.status(201).json({ id: String(result.insertedId) })
  } catch (error) {
    console.error('Create visitor error:', error)
    return response.status(503).json({ error: 'Unable to save the visitor record.' })
  }
})

const ownerImageFields = [
  { name: 'passportPhoto', maxCount: 1 },
  { name: 'jamatCardPhoto', maxCount: 1 },
  { name: 'cnicFrontPhoto', maxCount: 1 },
  { name: 'cnicBackPhoto', maxCount: 1 },
]

app.get('/api/owners', async (request, response) => {
  try {
    const database = mongoose.connection.useDb(databaseName).db
    const owners = await findOwnersCollection(database)
    const records = await owners.find({}).sort({ createdAt: -1, _id: -1 }).toArray()

    return response.json(
      records.map((owner) => ({
        ...owner,
        _id: String(owner._id),
      })),
    )
  } catch (error) {
    console.error('Owners data error:', error)
    return response.status(503).json({ error: 'Unable to read owner records from MongoDB.' })
  }
})

app.get('/api/house-numbers', async (request, response) => {
  try {
    const database = mongoose.connection.useDb(databaseName).db
    const owners = await findOwnersCollection(database)
    const houseNumbers = await owners.distinct('houseNumber')

    return response.json(
      houseNumbers
        .map((houseNumber) => `${houseNumber ?? ''}`.trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    )
  } catch (error) {
    console.error('House numbers error:', error)
    return response.status(503).json({ error: 'Unable to read house numbers from MongoDB.' })
  }
})

app.post('/api/owners', upload.fields(ownerImageFields), (request, response, next) => {
  if (request.body?.whatsappOptIn !== undefined) return requireAuthenticatedUser(request, response, next)
  return next()
}, async (request, response) => {
  const fields = request.body || {}
  const requiredFields = ['name', 'fatherName', 'cnicNumber', 'dateOfBirth', 'contactNumber', 'houseNumber']
  const missingField = requiredFields.find((field) => !fields[field]?.trim())

  if (missingField) {
    return response.status(400).json({ error: 'Complete all required owner details.' })
  }
  if (fields.whatsappOptIn !== undefined && !['true', 'false'].includes(fields.whatsappOptIn)) {
    return response.status(400).json({ error: 'WhatsApp consent must be true or false.' })
  }

  try {
    const uploadedFiles = request.files || {}
    const imageUrls = Object.fromEntries(
      ownerImageFields.map(({ name }) => [name, uploadedFiles[name]?.[0] ? `/uploads/${uploadedFiles[name][0].filename}` : '']),
    )
    const database = mongoose.connection.useDb(databaseName).db
    const owners = await findOwnersCollection(database)
    const result = await owners.insertOne({
      ...fields,
      whatsappOptIn: fields.whatsappOptIn === 'true' ? 'true' : 'false',
      ...imageUrls,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    return response.status(201).json({ id: String(result.insertedId) })
  } catch (error) {
    console.error('Create owner error:', error)
    return response.status(503).json({ error: 'Unable to save the owner record.' })
  }
})

app.patch('/api/owners/:id', upload.fields(ownerImageFields), (request, response, next) => {
  if (request.body?.whatsappOptIn !== undefined) return requireAuthenticatedUser(request, response, next)
  return next()
}, async (request, response) => {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ error: 'Invalid owner record.' })
  }

  const editableFields = [
    'name',
    'fatherName',
    'cnicNumber',
    'dateOfBirth',
    'cnicExpiryDate',
    'contactNumber',
    'houseNumber',
    'streetBlock',
    'whatsappOptIn',
  ]
  const requiredFields = ['name', 'fatherName', 'cnicNumber', 'dateOfBirth', 'contactNumber', 'houseNumber']

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const owners = await findOwnersCollection(database)
    const ownerId = new mongoose.Types.ObjectId(request.params.id)
    const currentOwner = await owners.findOne({ _id: ownerId })

    if (!currentOwner) return response.status(404).json({ error: 'Owner not found.' })

    const fields = request.body || {}
    if (fields.whatsappOptIn !== undefined && !['true', 'false'].includes(fields.whatsappOptIn)) {
      return response.status(400).json({ error: 'WhatsApp consent must be true or false.' })
    }
    const missingField = requiredFields.find((field) => {
      const value = fields[field] ?? currentOwner[field]
      return typeof value !== 'string' || !value.trim()
    })

    if (missingField) {
      return response.status(400).json({ error: 'Complete all required owner details.' })
    }

    const updates = Object.fromEntries(
      editableFields
        .filter((field) => typeof fields[field] === 'string')
        .map((field) => [field, fields[field].trim()]),
    )
    if (typeof fields.contactNumber === 'string' &&
        fields.contactNumber.trim() !== String(currentOwner.contactNumber || '').trim() &&
        fields.whatsappOptIn !== 'true') {
      updates.whatsappOptIn = 'false'
    }
    const uploadedFiles = request.files || {}
    for (const { name } of ownerImageFields) {
      if (uploadedFiles[name]?.[0]) updates[name] = `/uploads/${uploadedFiles[name][0].filename}`
    }

    const result = await owners.updateOne(
      { _id: ownerId },
      { $set: { ...updates, updatedAt: new Date() } },
    )

    if (!result.matchedCount) return response.status(404).json({ error: 'Owner not found.' })
    return response.json({ success: true })
  } catch (error) {
    console.error('Update owner error:', error)
    return response.status(503).json({ error: 'Unable to update the owner record.' })
  }
})

app.patch('/api/owners/:id/status', async (request, response) => {
  const { isActive } = request.body || {}
  if (typeof isActive !== 'boolean') {
    return response.status(400).json({ error: 'Owner status must be active or inactive.' })
  }

  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ error: 'Invalid owner record.' })
  }

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const owners = await findOwnersCollection(database)
    const result = await owners.updateOne(
      { _id: new mongoose.Types.ObjectId(request.params.id) },
      { $set: { isActive, updatedAt: new Date() } },
    )

    if (!result.matchedCount) return response.status(404).json({ error: 'Owner not found.' })
    return response.json({ success: true })
  } catch (error) {
    console.error('Update owner status error:', error)
    return response.status(503).json({ error: 'Unable to update the owner status.' })
  }
})

const staffImageFields = [
  { name: 'passportPhoto', maxCount: 1 },
  { name: 'cnicFrontPhoto', maxCount: 1 },
  { name: 'cnicBackPhoto', maxCount: 1 },
]

app.get('/api/staff', async (request, response) => {
  try {
    const database = mongoose.connection.useDb(databaseName).db
    const staff = await findStaffCollection(database)
    const records = await staff.find({}).sort({ createdAt: -1, _id: -1 }).toArray()

    return response.json(
      records.map((member) => ({
        ...member,
        _id: String(member._id),
      })),
    )
  } catch (error) {
    console.error('Staff data error:', error)
    return response.status(503).json({ error: 'Unable to read staff records from MongoDB.' })
  }
})

app.post('/api/staff', upload.fields(staffImageFields), async (request, response) => {
  const fields = request.body || {}
  const requiredFields = ['name', 'fatherName', 'cnicNumber', 'dateOfBirth', 'contactNumber', 'houseNumber', 'workerType']
  const missingField = requiredFields.find((field) => !fields[field]?.trim())

  if (missingField) {
    return response.status(400).json({ error: 'Complete all required staff details.' })
  }

  try {
    const uploadedFiles = request.files || {}
    const imageUrls = Object.fromEntries(
      staffImageFields.map(({ name }) => [name, uploadedFiles[name]?.[0] ? `/uploads/${uploadedFiles[name][0].filename}` : '']),
    )
    const database = mongoose.connection.useDb(databaseName).db
    const staff = await findStaffCollection(database)
    const result = await staff.insertOne({
      ...fields,
      ...imageUrls,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    return response.status(201).json({ id: String(result.insertedId) })
  } catch (error) {
    console.error('Create staff error:', error)
    return response.status(503).json({ error: 'Unable to save the staff record.' })
  }
})

app.patch('/api/staff/:id', upload.fields(staffImageFields), async (request, response) => {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ error: 'Invalid staff record.' })
  }

  const editableFields = [
    'name',
    'fatherName',
    'cnicNumber',
    'dateOfBirth',
    'cnicExpiryDate',
    'contactNumber',
    'houseNumber',
    'streetBlock',
    'workerType',
    'companyName',
    'joiningDate',
  ]
  const requiredFields = ['name', 'fatherName', 'cnicNumber', 'dateOfBirth', 'contactNumber', 'houseNumber', 'workerType']

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const staff = await findStaffCollection(database)
    const staffId = new mongoose.Types.ObjectId(request.params.id)
    const currentMember = await staff.findOne({ _id: staffId })

    if (!currentMember) return response.status(404).json({ error: 'Staff member not found.' })

    const fields = request.body || {}
    const missingField = requiredFields.find((field) => {
      const value = fields[field] ?? currentMember[field]
      return typeof value !== 'string' || !value.trim()
    })

    if (missingField) {
      return response.status(400).json({ error: 'Complete all required staff details.' })
    }

    const updates = Object.fromEntries(
      editableFields
        .filter((field) => typeof fields[field] === 'string')
        .map((field) => [field, fields[field].trim()]),
    )
    const uploadedFiles = request.files || {}
    for (const { name } of staffImageFields) {
      if (uploadedFiles[name]?.[0]) updates[name] = `/uploads/${uploadedFiles[name][0].filename}`
    }

    await staff.updateOne({ _id: staffId }, { $set: { ...updates, updatedAt: new Date() } })
    return response.json({ success: true })
  } catch (error) {
    console.error('Update staff error:', error)
    return response.status(503).json({ error: 'Unable to update the staff record.' })
  }
})

app.patch('/api/staff/:id/status', async (request, response) => {
  const { isActive } = request.body || {}
  if (typeof isActive !== 'boolean') {
    return response.status(400).json({ error: 'Staff status must be active or inactive.' })
  }

  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ error: 'Invalid staff record.' })
  }

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const staff = await findStaffCollection(database)
    const result = await staff.updateOne(
      { _id: new mongoose.Types.ObjectId(request.params.id) },
      { $set: { isActive, updatedAt: new Date() } },
    )

    if (!result.matchedCount) return response.status(404).json({ error: 'Staff member not found.' })
    return response.json({ success: true })
  } catch (error) {
    console.error('Update staff status error:', error)
    return response.status(503).json({ error: 'Unable to update the staff status.' })
  }
})

const cardMakerFields = [
  'documentType',
  'cardType',
  'chsName',
  'staffId',
  'fullName',
  'role',
  'houseNumber',
  'cnicNumber',
  'phone',
  'issueDate',
  'validUntil',
  'cardNumber',
  'ownerName',
  'vehicleNumber',
  'vehicleType',
  'vehicleColor',
  'passNumber',
]

app.get('/api/card-maker', async (request, response) => {
  try {
    const database = mongoose.connection.useDb(databaseName).db
    const records = await database.collection('cardMaker').find({}).sort({ createdAt: -1, _id: -1 }).toArray()

    return response.json(
      records.map((record) => ({
        ...record,
        _id: String(record._id),
      })),
    )
  } catch (error) {
    console.error('Card maker data error:', error)
    return response.status(503).json({ error: 'Unable to read card maker records from MongoDB.' })
  }
})

app.post('/api/card-maker', async (request, response) => {
  const fields = request.body || {}
  const documentType = fields.documentType
  const requiredFields = documentType === 'id-card'
    ? ['fullName', 'cardNumber', 'issueDate', 'validUntil']
    : documentType === 'vehicle-pass'
      ? ['vehicleNumber', 'issueDate', 'validUntil', 'passNumber']
      : []

  if (!['id-card', 'vehicle-pass'].includes(documentType)) {
    return response.status(400).json({ error: 'Choose a valid card maker document type.' })
  }

  const missingField = requiredFields.find((field) => !String(fields[field] || '').trim())
  if (missingField) {
    return response.status(400).json({ error: 'Complete the required card details before issuing.' })
  }

  try {
    const record = Object.fromEntries(
      cardMakerFields
        .filter((field) => fields[field] !== undefined)
        .map((field) => [field, String(fields[field]).trim()]),
    )
    record.createdAt = new Date()
    record.updatedAt = new Date()

    const database = mongoose.connection.useDb(databaseName).db
    const result = await database.collection('cardMaker').insertOne(record)

    return response.status(201).json({ ...record, _id: String(result.insertedId) })
  } catch (error) {
    console.error('Create card maker record error:', error)
    return response.status(503).json({ error: 'Unable to save the card maker record.' })
  }
})

const maintenanceReceiptFields = [
  'ownerId',
  'receiptNumber',
  'ownerName',
  'houseNumber',
  'billingMonth',
  'issueDate',
  'dueDate',
  'amount',
  'description',
  'status',
]

function receiptMatchesOwner(record, owner) {
  const matches = (left, right) => String(left || '').trim().toLowerCase() === String(right || '').trim().toLowerCase()
  return owner && matches(owner.name, record.ownerName) && matches(owner.houseNumber, record.houseNumber)
}

app.get('/api/maintenance-receipts', async (request, response) => {
  try {
    const database = mongoose.connection.useDb(databaseName).db
    const receipts = await database.collection('receiptRecords').find({}).sort({ createdAt: -1, _id: -1 }).toArray()

    return response.json(receipts.map((receipt) => ({ ...receipt, _id: String(receipt._id) })))
  } catch (error) {
    console.error('Maintenance receipts data error:', error)
    return response.status(503).json({ error: 'Unable to read maintenance receipt records from MongoDB.' })
  }
})

app.post('/api/maintenance-receipts/bulk', (request, response, next) => {
  const records = Array.isArray(request.body?.records) ? request.body.records : []
  if (records.some((record) => String(record?.status || '').trim().toLowerCase() === 'paid')) {
    return requireAuthenticatedUser(request, response, next)
  }
  return next()
}, async (request, response) => {
  const records = Array.isArray(request.body?.records) ? request.body.records : []
  if (!records.length) return response.status(400).json({ error: 'At least one receipt is required.' })

  const missingField = records.some((record) => ['receiptNumber', 'ownerName', 'houseNumber', 'issueDate', 'dueDate'].some((field) => !String(record[field] || '').trim()))
  if (missingField) return response.status(400).json({ error: 'Complete the required receipt details.' })
  const paidRecords = records.filter((record) => String(record.status || '').trim().toLowerCase() === 'paid')
  if (paidRecords.some((record) => !mongoose.isObjectIdOrHexString(record.ownerId))) {
    return response.status(400).json({ error: 'Select the correct owner for each paid receipt.' })
  }

  try {
    const now = new Date()
    const database = mongoose.connection.useDb(databaseName).db
    const owners = await findOwnersCollection(database)
    for (const record of paidRecords) {
      const owner = await owners.findOne({ _id: new mongoose.Types.ObjectId(record.ownerId) })
      if (!receiptMatchesOwner(record, owner)) {
        return response.status(400).json({ error: 'The selected owner and house number must match the owner record for each paid receipt.' })
      }
    }
    const documents = records.map((record) => ({
      ...Object.fromEntries(
        maintenanceReceiptFields
          .filter((field) => record[field] !== undefined)
          .map((field) => [field, String(record[field]).trim()]),
      ),
      status: String(record.status || 'Unpaid').trim(),
      whatsappStatus: String(record.status || '').trim().toLowerCase() === 'paid' ? 'pending' : 'skipped',
      whatsappError: String(record.status || '').trim().toLowerCase() === 'paid' ? '' : 'Only paid receipts are sent.',
      createdAt: now,
      updatedAt: now,
    }))
    const receipts = database.collection('receiptRecords')
    const result = await receipts.insertMany(documents)
    for (const [index, document] of documents.entries()) {
      if (document.whatsappStatus !== 'pending') continue
      let outcome
      try {
        const owner = await owners.findOne({ _id: new mongoose.Types.ObjectId(document.ownerId) })
        outcome = receiptMatchesOwner(document, owner)
          ? await sendPaidReceipt({ receipt: document, owner })
          : { whatsappStatus: 'failed', whatsappError: 'The selected owner or house no longer matches the receipt.' }
      } catch (error) {
        console.error('WhatsApp receipt processing error:', error)
        outcome = { whatsappStatus: 'unknown', whatsappError: 'WhatsApp delivery could not be confirmed. Check before sending again.' }
      }
      Object.assign(document, outcome)
      try {
        await receipts.updateOne({ _id: result.insertedIds[index] }, { $set: { ...outcome, updatedAt: new Date() } })
      } catch (error) {
        console.error('Unable to save WhatsApp receipt status:', error)
        document.whatsappStatus = 'unknown'
        document.whatsappError = 'Receipt saved, but WhatsApp status could not be saved. Check before sending again.'
      }
    }

    return response.status(201).json(documents.map((record, index) => ({
      ...record,
      _id: String(result.insertedIds[index]),
    })))
  } catch (error) {
    console.error('Create maintenance receipts error:', error)
    return response.status(503).json({ error: 'Unable to save maintenance receipt records.' })
  }
})

async function createComplaintId(database) {
  const complaints = database.collection('complaints')
  const existingIds = await complaints
    .find({}, { projection: { complaintId: 1, ticketId: 1 } })
    .toArray()
  const highestSequence = existingIds.reduce((highest, complaint) => {
    const id = complaint.complaintId || complaint.ticketId || ''
    const match = /^CHS-(\d{6})$/.exec(id)
    return match ? Math.max(highest, Number(match[1])) : highest
  }, 0)

  const counters = database.collection('counters')
  await counters.updateOne(
    { _id: 'complaintId' },
    { $setOnInsert: { sequence: highestSequence } },
    { upsert: true },
  )
  const counter = await counters.findOneAndUpdate(
    { _id: 'complaintId' },
    { $inc: { sequence: 1 } },
    { returnDocument: 'after' },
  )
  const sequence = counter?.sequence ?? counter?.value?.sequence

  return `CHS-${String(sequence).padStart(6, '0')}`
}

app.get('/api/complaints', async (request, response) => {
  try {
    const database = mongoose.connection.useDb(databaseName).db
    const complaints = await database.collection('complaints').find({}).sort({ createdAt: -1, _id: -1 }).toArray()

    return response.json(
      complaints.map((complaint) => ({
        ...complaint,
        _id: String(complaint._id),
        complaintId: complaint.complaintId || complaint.ticketId || '',
        name: complaint.name || complaint.residentName || '',
        contactNumber: complaint.contactNumber || complaint.phoneNumber || '',
        picture: complaint.picture || complaint.photoUrl || '',
        remark: complaint.remark || complaint.remarks || '',
      })),
    )
  } catch (error) {
    console.error('Complaints data error:', error)
    return response.status(503).json({ error: 'Unable to read complaints from MongoDB.' })
  }
})

app.get('/api/complaints/track/:complaintId', async (request, response) => {
  try {
    const database = mongoose.connection.useDb(databaseName).db
    const complaint = await database.collection('complaints').findOne({
      $or: [{ complaintId: request.params.complaintId.trim() }, { ticketId: request.params.complaintId.trim() }],
    })

    if (!complaint) return response.status(404).json({ error: 'No complaint was found for this ID.' })

    return response.json({
      complaintId: complaint.complaintId || complaint.ticketId || '',
      name: complaint.name || complaint.residentName || '',
      houseNumber: complaint.houseNumber || '',
      category: complaint.category || '',
      subject: complaint.subject || '',
      description: complaint.description || '',
      status: complaint.status || 'Open',
      remark: complaint.remark || complaint.remarks || '',
      picture: complaint.picture || complaint.photoUrl || '',
      complaintIdScreenshot: complaint.complaintIdScreenshot || '',
      submittedAt: complaint.submittedAt || complaint.createdAt || '',
    })
  } catch (error) {
    console.error('Complaint tracking error:', error)
    return response.status(503).json({ error: 'Unable to retrieve the complaint right now.' })
  }
})

app.post('/api/complaints/track/:complaintId', upload.single('complaintIdScreenshot'), async (request, response) => {
  const complaintId = request.params.complaintId.trim()

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const complaints = database.collection('complaints')
    const complaint = await complaints.findOne({
      $or: [{ complaintId }, { ticketId: complaintId }],
    })

    if (!complaint) return response.status(404).json({ error: 'No complaint was found for this ID.' })

    const complaintIdScreenshot = request.file
      ? `/uploads/${request.file.filename}`
      : complaint.complaintIdScreenshot || ''

    if (request.file) {
      await complaints.updateOne(
        { _id: complaint._id },
        { $set: { complaintIdScreenshot, updatedAt: new Date() } },
      )
    }

    return response.json({
      complaintId: complaint.complaintId || complaint.ticketId || '',
      name: complaint.name || complaint.residentName || '',
      houseNumber: complaint.houseNumber || '',
      category: complaint.category || '',
      subject: complaint.subject || '',
      description: complaint.description || '',
      status: complaint.status || 'Open',
      remark: complaint.remark || complaint.remarks || '',
      picture: complaint.picture || complaint.photoUrl || '',
      complaintIdScreenshot,
      submittedAt: complaint.submittedAt || complaint.createdAt || '',
    })
  } catch (error) {
    console.error('Complaint tracking upload error:', error)
    return response.status(503).json({ error: 'Unable to retrieve the complaint right now.' })
  }
})

app.post('/api/complaints', upload.single('picture'), async (request, response) => {
  const fields = request.body || {}
  const requiredFields = ['name', 'contactNumber', 'houseNumber', 'category', 'subject', 'description']
  const missingField = requiredFields.find((field) => !fields[field]?.trim())

  if (missingField) {
    return response.status(400).json({ error: 'Complete all required complaint details.' })
  }

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const complaints = database.collection('complaints')
    const complaintId = await createComplaintId(database)
    const result = await complaints.insertOne({
      ...fields,
      complaintId,
      ticketId: complaintId,
      residentName: fields.name,
      phoneNumber: fields.contactNumber,
      picture: request.file ? `/uploads/${request.file.filename}` : '',
      photoUrl: request.file ? `/uploads/${request.file.filename}` : '',
      status: 'Open',
      remark: '',
      remarks: '',
      submittedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    return response.status(201).json({ id: String(result.insertedId), complaintId })
  } catch (error) {
    console.error('Create complaint error:', error)
    return response.status(503).json({ error: 'Unable to save the complaint.' })
  }
})

app.patch('/api/complaints/:id', async (request, response) => {
  const { status, remark } = request.body || {}
  if (typeof status !== 'string' || typeof remark !== 'string') {
    return response.status(400).json({ error: 'Status and remark are required.' })
  }

  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ error: 'Invalid complaint record.' })
  }

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const result = await database.collection('complaints').updateOne(
      { _id: new mongoose.Types.ObjectId(request.params.id) },
      {
        $set: {
          status: status.trim(),
          remark: remark.trim(),
          remarks: remark.trim(),
          updatedAt: new Date(),
        },
      },
    )

    if (!result.matchedCount) return response.status(404).json({ error: 'Complaint not found.' })
    return response.json({ success: true })
  } catch (error) {
    console.error('Update complaint error:', error)
    return response.status(503).json({ error: 'Unable to update the complaint.' })
  }
})

app.use((error, request, response, next) => {
  if (error instanceof multer.MulterError || error?.message === 'Unexpected field') {
    return response.status(400).json({ error: 'Upload image files up to 5 MB each.' })
  }
  return next(error)
})

app.post('/api/auth/login', async (request, response) => {
  const { email, password } = request.body || {}
  if (!email || !password) {
    return response.status(400).json({ error: 'Email and password are required.' })
  }

  try {
    const database = mongoose.connection.useDb(databaseName).db
    const users = await findUsersCollection(database)
    const user = await users.findOne(getCredentialQuery(email.trim()))
    const storedPassword =
      user?.password || user?.pass || user?.passwordHash || user?.userPassword || user?.passcode

    if (!user || !(await passwordsMatch(password, storedPassword))) {
      return response.status(401).json({ error: 'Invalid email or password.' })
    }

    return response.json({
      user: {
        id: String(user._id),
        name: user.name || user.fullName || user.username || email,
        role: user.role || 'Site manager',
      },
      token: jwt.sign({ sub: String(user._id) }, sessionSecret, { algorithm: 'HS256', expiresIn: '8h' }),
    })
  } catch (error) {
    console.error('Login error:', error)
    return response.status(503).json({ error: 'Unable to verify credentials right now.' })
  }
})

app.get('/api/dashboard', async (request, response) => {
  try {
    response.json(await getDashboardData())
  } catch (error) {
    console.error('Dashboard data error:', error)
    response.status(503).json({ error: 'Unable to read dashboard data from MongoDB.' })
  }
})

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required. Copy server/.env.example to server/.env.')
  }

  await mongoose.connect(process.env.MONGODB_URI, { dbName: databaseName })
  app.listen(port, () => {
    console.log(`CHSS API listening on http://localhost:${port} using database ${databaseName}`)
  })
}

export { app }

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  start().catch((error) => {
    console.error('Unable to start CHSS API:', error.message)
    process.exit(1)
  })
}