import PDFDocument from 'pdfkit'
import { parsePhoneNumberFromString } from 'libphonenumber-js'

export function normalizeWhatsAppNumber(value, defaultCountry) {
  const phone = parsePhoneNumberFromString(String(value || '').trim(), defaultCountry || undefined)
  if (!phone?.isValid()) throw new Error('The owner has no valid WhatsApp contact number.')
  return phone.number.slice(1)
}

export async function createReceiptPdf(receipt) {
  const document = new PDFDocument({ size: 'A4', margin: 55 })
  const chunks = []
  const output = new Promise((resolve, reject) => {
    document.on('data', (chunk) => chunks.push(chunk))
    document.on('end', () => resolve(Buffer.concat(chunks)))
    document.on('error', reject)
  })

  document.fontSize(20).text('CHS SOCIETY', { align: 'center' })
  document.moveDown(0.3).fontSize(16).text('Paid Maintenance Receipt', { align: 'center' })
  document.moveDown(1.5)
  const fields = [
    ['Receipt number', receipt.receiptNumber],
    ['Owner', receipt.ownerName],
    ['House number', receipt.houseNumber],
    ['Billing month', receipt.billingMonth],
    ['Issue date', receipt.issueDate],
    ['Due date', receipt.dueDate],
    ['Amount', `PKR ${receipt.amount || '0'}`],
    ['Description', receipt.description],
    ['Status', 'Paid'],
  ]
  for (const [label, value] of fields) {
    document.font('Helvetica-Bold').fontSize(11).text(`${label}:`, { continued: true })
    document.font('Helvetica').text(`  ${value || '-'}`)
    document.moveDown(0.65)
  }
  document.end()
  return output
}

function getWhatsAppConfig(env) {
  const { WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_NAME, WHATSAPP_TEMPLATE_LANGUAGE, WHATSAPP_GRAPH_API_VERSION } = env
  if (!WHATSAPP_ACCESS_TOKEN || !/^\d+$/.test(WHATSAPP_PHONE_NUMBER_ID || '') ||
      !WHATSAPP_TEMPLATE_NAME || !WHATSAPP_TEMPLATE_LANGUAGE ||
      !/^v\d+\.\d+$/.test(WHATSAPP_GRAPH_API_VERSION || '')) {
    throw new Error('WhatsApp Business API is not fully configured.')
  }
  return {
    token: WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: WHATSAPP_PHONE_NUMBER_ID,
    template: WHATSAPP_TEMPLATE_NAME,
    language: WHATSAPP_TEMPLATE_LANGUAGE,
    version: WHATSAPP_GRAPH_API_VERSION,
  }
}

async function graphRequest(url, options, fetchImpl) {
  const response = await fetchImpl(url, { ...options, signal: AbortSignal.timeout(20000) })
  let data
  try {
    data = await response.json()
  } catch {
    throw new Error(`WhatsApp API returned an invalid response (HTTP ${response.status}).`)
  }
  if (!response.ok) {
    const error = new Error(`WhatsApp API rejected the request (HTTP ${response.status}${data.error?.code ? `, code ${data.error.code}` : ''}).`)
    error.status = response.status
    throw error
  }
  return data
}

export async function sendPaidReceipt({ receipt, owner, env = process.env, fetchImpl = fetch }) {
  if (String(receipt.status).trim().toLowerCase() !== 'paid') {
    return { whatsappStatus: 'skipped', whatsappError: 'Only paid receipts are sent.' }
  }
  if (owner?.whatsappOptIn !== true && owner?.whatsappOptIn !== 'true') {
    return { whatsappStatus: 'skipped', whatsappError: 'Owner has not opted in to WhatsApp receipts.' }
  }

  let config
  let phone
  let media
  try {
    config = getWhatsAppConfig(env)
    phone = normalizeWhatsAppNumber(owner.contactNumber, env.WHATSAPP_DEFAULT_COUNTRY)
    const pdf = await createReceiptPdf(receipt)
    const form = new FormData()
    form.append('messaging_product', 'whatsapp')
    form.append('type', 'application/pdf')
    form.append('file', new Blob([pdf], { type: 'application/pdf' }), 'maintenance-receipt.pdf')
    media = await graphRequest(`https://graph.facebook.com/${config.version}/${config.phoneNumberId}/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}` },
      body: form,
    }, fetchImpl)
    if (!media.id) throw new Error('WhatsApp did not return an uploaded media ID.')
  } catch (error) {
    return { whatsappStatus: 'failed', whatsappError: error.message }
  }

  try {
    const result = await graphRequest(`https://graph.facebook.com/${config.version}/${config.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phone,
        type: 'template',
        template: {
          name: config.template,
          language: { code: config.language },
          components: [{
            type: 'header',
            parameters: [{ type: 'document', document: { id: media.id, filename: 'maintenance-receipt.pdf' } }],
          }],
        },
      }),
    }, fetchImpl)
    if (!result.messages?.[0]?.id) {
      return { whatsappStatus: 'unknown', whatsappError: 'WhatsApp did not confirm message acceptance. Check before sending again.' }
    }
    return { whatsappStatus: 'sent', whatsappMessageId: result.messages[0].id }
  } catch (error) {
    if (error.status && error.status < 500) {
      return { whatsappStatus: 'failed', whatsappError: error.message }
    }
    return { whatsappStatus: 'unknown', whatsappError: 'WhatsApp delivery could not be confirmed. Check before sending again.' }
  }
}
