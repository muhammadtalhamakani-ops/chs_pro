import test from 'node:test'
import assert from 'node:assert/strict'
import { createReceiptPdf, normalizeWhatsAppNumber, sendPaidReceipt } from '../src/whatsappReceipts.js'

const receipt = {
  receiptNumber: 'MR-2026-001',
  ownerName: 'Test Owner',
  houseNumber: 'A-1',
  billingMonth: '2026-12',
  issueDate: '2026-12-01',
  dueDate: '2026-12-15',
  amount: '1000',
  description: 'Monthly charges',
  status: 'Paid',
}
const owner = { contactNumber: '+92 300 1234567', whatsappOptIn: 'true' }
const env = {
  WHATSAPP_ACCESS_TOKEN: 'test-token',
  WHATSAPP_PHONE_NUMBER_ID: '12345',
  WHATSAPP_GRAPH_API_VERSION: 'v24.0',
  WHATSAPP_TEMPLATE_NAME: 'paid_maintenance_receipt',
  WHATSAPP_TEMPLATE_LANGUAGE: 'en',
  WHATSAPP_DEFAULT_COUNTRY: 'PK',
}

test('normalizes international and configured local numbers', () => {
  assert.equal(normalizeWhatsAppNumber('+92 300 1234567'), '923001234567')
  assert.equal(normalizeWhatsAppNumber('0300 1234567', 'PK'), '923001234567')
  assert.throws(() => normalizeWhatsAppNumber('123', 'PK'), /valid WhatsApp/)
})

test('generates a PDF receipt', async () => {
  const pdf = await createReceiptPdf(receipt)
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
  assert.ok(pdf.length > 1000)
})

test('does not send unpaid or non-consenting receipts', async () => {
  const fetchImpl = () => { throw new Error('Unexpected request') }
  const unpaid = await sendPaidReceipt({ receipt: { ...receipt, status: 'Unpaid' }, owner, env, fetchImpl })
  const partial = await sendPaidReceipt({ receipt: { ...receipt, status: 'Partial' }, owner, env, fetchImpl })
  const noConsent = await sendPaidReceipt({ receipt, owner: { ...owner, whatsappOptIn: 'false' }, env, fetchImpl })
  assert.equal(unpaid.whatsappStatus, 'skipped')
  assert.equal(partial.whatsappStatus, 'skipped')
  assert.equal(noConsent.whatsappStatus, 'skipped')
})

test('uploads a PDF and sends an approved document template to the owner', async () => {
  const requests = []
  const fetchImpl = async (url, options) => {
    requests.push({ url, options })
    return {
      ok: true,
      status: 200,
      json: async () => requests.length === 1 ? { id: 'media-id' } : { messages: [{ id: 'message-id' }] },
    }
  }
  const outcome = await sendPaidReceipt({ receipt, owner, env, fetchImpl })
  assert.deepEqual(outcome, { whatsappStatus: 'sent', whatsappMessageId: 'message-id' })
  assert.match(requests[0].url, /\/12345\/media$/)
  assert.equal(requests[0].options.body.get('file').type, 'application/pdf')
  assert.match(requests[1].url, /\/12345\/messages$/)
  const message = JSON.parse(requests[1].options.body)
  assert.equal(message.to, '923001234567')
  assert.equal(message.template.name, env.WHATSAPP_TEMPLATE_NAME)
  assert.equal(message.template.components[0].parameters[0].document.id, 'media-id')
})

test('reports configuration, invalid phone and API rejection without claiming success', async () => {
  assert.equal((await sendPaidReceipt({ receipt, owner, env: {} })).whatsappStatus, 'failed')
  assert.equal((await sendPaidReceipt({ receipt, owner: { ...owner, contactNumber: '123' }, env })).whatsappStatus, 'failed')
  let count = 0
  const fetchImpl = async () => {
    count++
    return count === 1
      ? { ok: true, status: 200, json: async () => ({ id: 'media-id' }) }
      : { ok: false, status: 400, json: async () => ({ error: { code: 132000 } }) }
  }
  const result = await sendPaidReceipt({ receipt, owner, env, fetchImpl })
  assert.equal(result.whatsappStatus, 'failed')
  assert.match(result.whatsappError, /132000/)
})

test('marks an interrupted send as unknown, without retrying', async () => {
  let count = 0
  const fetchImpl = async () => {
    count++
    if (count === 1) return { ok: true, status: 200, json: async () => ({ id: 'media-id' }) }
    throw new Error('Connection interrupted')
  }
  const result = await sendPaidReceipt({ receipt, owner, env, fetchImpl })
  assert.equal(result.whatsappStatus, 'unknown')
  assert.equal(count, 2)
})
