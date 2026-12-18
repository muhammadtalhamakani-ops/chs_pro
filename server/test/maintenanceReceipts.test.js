import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { app } from '../src/index.js'

const ownerId = new mongoose.Types.ObjectId()
const owner = {
  _id: ownerId,
  name: 'Test Owner',
  houseNumber: 'A-1',
  contactNumber: '+92 300 1234567',
  whatsappOptIn: 'false',
}
const user = { _id: new mongoose.Types.ObjectId(), email: 'test@example.test', password: 'test-password' }
const saved = []
const collections = {
  owners: {
    findOne: async (query) => String(query._id) === String(ownerId) ? { ...owner } : null,
    updateOne: async (query, update) => {
      if (String(query._id) !== String(ownerId)) return { matchedCount: 0 }
      Object.assign(owner, update.$set)
      return { matchedCount: 1 }
    },
  },
  receiptRecords: {
    insertMany: async (documents) => {
      const insertedIds = {}
      documents.forEach((document, index) => {
        const id = new mongoose.Types.ObjectId()
        insertedIds[index] = id
        saved.push({ ...document, _id: id })
      })
      return { insertedIds }
    },
    updateOne: async (query, update) => {
      const document = saved.find((record) => String(record._id) === String(query._id))
      if (!document) return { matchedCount: 0 }
      Object.assign(document, update.$set)
      return { matchedCount: 1 }
    },
  },
}
const users = { findOne: async () => user }
const database = {
  listCollections: () => ({ toArray: async () => [{ name: 'users' }] }),
  collection: (name) => {
    if (name === (process.env.MONGODB_USERS_COLLECTION || 'users')) return users
    if (name === (process.env.MONGODB_OWNERS_COLLECTION || 'owners')) return collections.owners
    return collections[name]
  },
}
let server
let url
let token
const originalUseDb = mongoose.connection.useDb

before(async () => {
  mongoose.connection.useDb = () => ({ db: database })
  server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener))
  })
  url = `http://127.0.0.1:${server.address().port}`
  const response = await fetch(`${url}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: user.password }),
  })
  assert.equal(response.status, 200)
  token = (await response.json()).token
})

after(async () => {
  mongoose.connection.useDb = originalUseDb
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
})

function issue(records, authenticated = true) {
  return fetch(`${url}/api/maintenance-receipts/bulk`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(authenticated ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ records }),
  })
}

function makeReceipt(overrides = {}) {
  return {
    ownerId: String(ownerId),
    ownerName: owner.name,
    houseNumber: owner.houseNumber,
    receiptNumber: 'MR-1',
    issueDate: '2026-12-01',
    dueDate: '2026-12-31',
    amount: '1000',
    status: 'Paid',
    ...overrides,
  }
}

test('requires authentication before accepting paid receipts', async () => {
  const response = await issue([makeReceipt()], false)
  assert.equal(response.status, 401)
  assert.equal(saved.length, 0)
})

test('rejects a paid receipt when its owner or house does not match', async () => {
  const response = await issue([makeReceipt({ houseNumber: 'Wrong house' })])
  assert.equal(response.status, 400)
  assert.equal(saved.length, 0)
})

test('saves paid receipt but skips messaging without explicit consent', async () => {
  const response = await issue([makeReceipt()])
  assert.equal(response.status, 201)
  const [record] = await response.json()
  assert.equal(record.whatsappStatus, 'skipped')
  assert.match(record.whatsappError, /opted in/)
  assert.equal(saved[0].whatsappStatus, 'skipped')
})

test('never sends or requires an owner reference for an unpaid receipt', async () => {
  const response = await issue([makeReceipt({ status: 'Unpaid', ownerId: '' })], false)
  assert.equal(response.status, 201)
  const [record] = await response.json()
  assert.equal(record.whatsappStatus, 'skipped')
})

test('requires authentication to change consent and clears consent when the phone changes', async () => {
  const patch = (data, authenticated) => fetch(`${url}/api/owners/${ownerId}`, {
    method: 'PATCH',
    headers: authenticated ? { Authorization: `Bearer ${token}` } : {},
    body: data,
  })
  const optIn = new FormData()
  optIn.set('whatsappOptIn', 'true')
  assert.equal((await patch(optIn, false)).status, 401)
  assert.equal((await patch(optIn, true)).status, 400) // Incomplete legacy owner fields are not accepted.
  Object.assign(owner, { fatherName: 'Father', cnicNumber: '123', dateOfBirth: '2000-01-01' })
  assert.equal((await patch(optIn, true)).status, 200)
  assert.equal(owner.whatsappOptIn, 'true')
  const phone = new FormData()
  phone.set('contactNumber', '+92 311 1234567')
  assert.equal((await patch(phone, false)).status, 200)
  assert.equal(owner.whatsappOptIn, 'false')
})
