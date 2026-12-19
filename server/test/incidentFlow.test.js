import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import mongoose from 'mongoose'
import app from '../src/app.js'
import User from '../src/models/User.js'
import Activity from '../src/models/Activity.js'
import Ticket from '../src/models/Ticket.js'
import { hashPassword } from '../src/utils/password.js'
import { getAuthCookieOptions, signAuthToken, verifyAuthToken } from '../src/utils/jwt.js'
import { calculateSlaDeadline, calculateSlaStatus } from '../src/utils/slaUtils.js'

const password = randomBytes(20).toString('hex')
const origin = 'http://localhost:5173'
let database, server, baseUrl, admin, developer, developerId

// Separate cookie jars keep authorization checks on the real HTTP path.
function session() {
  let cookie = ''
  return async (path, method = 'GET', body, expected = 200) => {
    const response = await fetch(baseUrl + path, {
      method,
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    const result = await response.json()
    assert.equal(response.status, expected, method + ' ' + path + ' — ' + result.message)
    assert.doesNotMatch(JSON.stringify(result), /passwordHash|tokenVersion/)
    const header = response.headers.get('set-cookie')
    if (header) {
      assert.match(header, /HttpOnly/i)
      cookie = header.split(';')[0]
    }
    return result
  }
}

const report = {
  title: 'Checkout receipt never loads',
  affectedModule: 'Payment Gateway',
  description: 'Payment succeeded but the receipt page is blank.',
}

before(async () => {
  process.env.NODE_ENV = 'test'
  process.env.CLIENT_URL = origin
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  process.env.JWT_EXPIRES_IN = '1d'
  // Never fall back to MONGODB_URI, even when a developer has a local .env.
  database = await MongoMemoryReplSet.create({
    replSet: {
      count: 1, ip: '127.0.0.1', storageEngine: 'wiredTiger',
      args: process.platform === 'linux' ? ['--nounixsocket', '--setParameter', 'diagnosticDataCollectionEnabled=false', '--wiredTigerCacheSizeGB', '0.26'] : [],
    },
  })
  await mongoose.connect(database.getUri('incidentflow_test'))
  await Promise.all(Object.values(mongoose.models).map(model => model.init()))
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  baseUrl = 'http://127.0.0.1:' + server.address().port + '/api'
  const email = 'admin@example.test'
  await User.create({ name: 'Test Admin', email, passwordHash: await hashPassword(password), role: 'admin' })
  admin = session()
  await admin('/auth/login', 'POST', { email, password })
  const data = { name: 'Priya Shah', email: 'priya@example.test', password, specialization: 'Database' }
  const created = await admin('/users', 'POST', data, 201)
  developerId = created.user.id
  developer = session()
  await developer('/auth/login', 'POST', { email: data.email, password })
})

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve))
  await mongoose.disconnect()
  await database?.stop()
})

test('public signup cannot grant staff access and logout clears the browser session', async () => {
  const guest = session()
  const input = { name: 'Test Reporter', email: 'reporter@example.test', password }
  assert.equal((await guest('/health')).database, 'connected')
  await guest('/auth/me', 'GET', undefined, 401)
  await guest('/auth/register', 'POST', { ...input, role: 'admin' }, 400)
  await guest('/auth/register', 'POST', input, 201)
  await guest('/auth/register', 'POST', input, 409)
  assert.equal((await guest('/auth/me')).user.role, 'user')
  await guest('/users', 'GET', undefined, 403)
  await guest('/auth/logout', 'POST', {})
  await guest('/auth/me', 'GET', undefined, 401)
})

test('creating an assigned ticket commits both history entries together', async () => {
  const { ticket } = await admin('/tickets', 'POST', { ...report, assignedDeveloper: developerId }, 201)
  assert.equal(ticket.assignedDeveloper.id, developerId)
  const events = await Activity.find({ ticket: ticket.id }).sort({ _id: 1 })
  assert.deepEqual(events.map(e => e.action), ['ticket_created', 'developer_assigned'])
})

test('only one writer can edit a version-zero report', async () => {
  const { ticket } = await admin('/tickets', 'POST', report, 201)
  assert.equal(ticket.version, 0)
  const path = '/tickets/' + ticket.id
  const change = { title: 'Checkout receipt is delayed', version: 0 }
  await admin(path, 'PATCH', change)
  await admin(path, 'PATCH', { title: 'Outdated edit', version: 0 }, 409)
  const saved = await Ticket.findById(ticket.id)
  assert.equal(saved.title, change.title)
  assert.equal(saved.version, 1)
  assert.equal(await Activity.countDocuments({ ticket: ticket.id, action: 'ticket_edited' }), 1)
})

test('a reporter can track work without seeing internal notes or unrelated reports', async () => {
  const reporter = session()
  await reporter('/auth/register', 'POST', { name: 'Leah Roy', email: 'leah@example.test', password }, 201)
  const { ticket } = await reporter('/tickets', 'POST', report, 201)
  const path = '/tickets/' + ticket.id
  await admin(path + '/assignment', 'PATCH', { assignedDeveloper: developerId, version: 0 })
  await developer(path + '/comments', 'POST', { visibility: 'internal', message: 'Index check' }, 201)
  await developer(path + '/comments', 'POST', { visibility: 'public', message: 'Investigating' }, 201)
  await reporter(path + '/comments', 'POST', { visibility: 'internal', message: 'Private' }, 403)
  assert.deepEqual((await reporter(path + '/comments')).comments.map(c => c.message), ['Investigating'])
  const history = await reporter(path + '/activities')
  assert.ok(!history.activities.some(event => event.action === 'internal_note_added'))
  const matches = await reporter('/tickets/similar?title=Checkout%20receipt')
  assert.deepEqual(matches.similarTickets.map(t => t.id), [ticket.id])
  assert.equal((await reporter('/dashboard')).dashboard.summary.totalReported, 1)
  await admin('/users/' + developerId, 'PATCH', { isActive: false }, 409)
  assert.equal((await developer('/auth/me')).user.isActive, true)
})

async function resolveIncident() {
  const { ticket } = await admin('/tickets', 'POST', { ...report, suspectedIssueCategory: 'Database' }, 201)
  const path = '/tickets/' + ticket.id
  await admin(path + '/assignment', 'PATCH', { assignedDeveloper: developerId, version: 0 })
  await developer(path + '/status', 'PATCH', { version: 1, status: 'In Progress' })
  const result = await developer(path + '/status', 'PATCH', {
    version: 2, status: 'Resolved', rootCause: 'Missing index', resolutionNotes: 'Restored index',
  })
  return { path, ticket: result.ticket }
}

test('both edit endpoints respect the category lock on a resolved ticket', async () => {
  const { path, ticket } = await resolveIncident()
  const edit = { version: ticket.version, suspectedIssueCategory: 'Backend' }
  await admin(path + '/category', 'PATCH', edit, 400)
  await admin(path, 'PATCH', edit, 400)
  assert.equal((await admin(path)).ticket.suspectedIssueCategory, 'Database')
})

test('a valid long reopening reason preserves history and the original deadline', async () => {
  const { path, ticket } = await resolveIncident()
  const reason = 'x'.repeat(1000)
  await admin(path + '/status', 'PATCH', { version: ticket.version, status: 'Closed' })
  const result = await admin(path + '/status', 'PATCH', {
    version: ticket.version + 1, status: 'Reopened', reason,
  })
  assert.equal(result.ticket.slaDeadline, ticket.slaDeadline)
  assert.equal(result.ticket.resolvedAt, null)
  const event = await Activity.findOne({ ticket: ticket.id, action: 'incident_reopened' })
  assert.equal(event.newValue.reason, reason)
})

test('the SLA threshold is inclusive and completion exactly on time meets the target', () => {
  const createdAt = new Date('2026-01-01T00:00:00Z')
  const slaDeadline = calculateSlaDeadline('Critical', createdAt)
  const ticket = { status: 'Open', createdAt, slaDeadline }
  assert.equal(calculateSlaStatus(ticket, '2026-01-01T01:30:00Z').state, 'At Risk')
  assert.equal(calculateSlaStatus(ticket, slaDeadline).state, 'Breached')
  assert.equal(calculateSlaStatus({ ...ticket, status: 'Resolved', resolvedAt: slaDeadline }).state, 'Met')
})

test('a numeric session lifetime uses seconds for both the JWT and the cookie', () => {
  const previous = process.env.JWT_EXPIRES_IN
  try {
    process.env.JWT_EXPIRES_IN = '3600'
    const token = verifyAuthToken(signAuthToken({ _id: developerId }))
    assert.equal(token.exp - token.iat, 3600)
    assert.equal(getAuthCookieOptions().maxAge, 3600000)
  } finally {
    process.env.JWT_EXPIRES_IN = previous
  }
})

test('reactivating an account never revives a previously issued session', async () => {
  const reporter = session()
  const account = { name: 'Jay Roy', email: 'jay@example.test', password }
  const { user } = await reporter('/auth/register', 'POST', account, 201)
  const path = '/users/' + user.id
  await admin(path, 'PATCH', { isActive: false })
  await reporter('/auth/me', 'GET', undefined, 403)
  await admin(path, 'PATCH', { isActive: true })
  await reporter('/auth/me', 'GET', undefined, 401)
  await reporter('/auth/login', 'POST', { email: account.email, password })
  assert.equal((await reporter('/auth/me')).user.id, user.id)
})

test('a failed activity write rolls back the ticket created in the same transaction', async t => {
  const title = 'Rollback check for activity storage'
  const errors = t.mock.method(console, 'error', () => {})
  t.mock.method(Activity, 'create', async () => { throw new Error('Simulated history write failure') })
  await admin('/tickets', 'POST', { ...report, title }, 500)
  assert.equal(await Ticket.countDocuments({ title }), 0)
  assert.deepEqual(errors.mock.calls.map(call => call.arguments.at(-1)), ['Simulated history write failure'])
})

test('reassignment removes note access while the developer can still follow their own report', async () => {
  const account = { name: 'Omar Roy', email: 'omar@example.test', password, specialization: 'Payment Integration' }
  const { user } = await admin('/users', 'POST', account, 201)
  const reporter = session()
  await reporter('/auth/login', 'POST', { email: account.email, password })
  await reporter('/tickets', 'POST', report, 400)
  const { ticket } = await reporter('/tickets', 'POST', { ...report, suspectedIssueCategory: 'Database' }, 201)
  const path = '/tickets/' + ticket.id
  const ranked = (await admin(path + '/recommendations')).recommendations
  assert.equal(ranked[0].specialization, 'Database')
  await admin(path + '/assignment', 'PATCH', { assignedDeveloper: user.id, version: 0 })
  const day = (await reporter('/dashboard?range=7')).dashboard.trends.series
  assert.equal(day.length, 7)
  assert.equal(day.reduce((sum, item) => sum + item.reported, 0), 1)
  await reporter(path + '/comments', 'POST', { visibility: 'internal', message: 'Database review requested' }, 201)
  await admin(path + '/assignment', 'PATCH', { assignedDeveloper: developerId, version: 1 })
  assert.equal((await reporter(path)).ticket.id, ticket.id)
  assert.equal((await reporter(path + '/comments')).comments.length, 0)
  assert.equal((await developer(path + '/comments')).comments.length, 1)
  assert.ok(!(await reporter(path + '/activities')).activities.some(a => a.action === 'internal_note_added'))
  await reporter(path + '/status', 'PATCH', { status: 'In Progress', version: 2 }, 403)
})

test('overlapping concurrent edits at version zero produce one winner and one 409', async () => {
  const { ticket } = await admin('/tickets', 'POST', { ...report, title: 'Concurrent race target' }, 201)
  const path = '/tickets/' + ticket.id
  const secondAdmin = session()
  await secondAdmin('/auth/login', 'POST', { email: 'admin@example.test', password })

  const results = await Promise.allSettled([
    admin(path, 'PATCH', { title: 'Concurrent winner one', version: 0 }),
    secondAdmin(path, 'PATCH', { title: 'Concurrent winner two', version: 0 }),
  ])
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  const rejected = results.find(r => r.status === 'rejected')
  assert.match(rejected.reason.message, /409/)
  assert.equal((await Ticket.findById(ticket.id)).version, 1)
  assert.equal(await Activity.countDocuments({ ticket: ticket.id, action: 'ticket_edited' }), 1)
})

test('a failed activity write rolls back the comment created in the same transaction', async t => {
  const { ticket } = await admin('/tickets', 'POST', { ...report, title: 'Comment rollback target' }, 201)
  const path = '/tickets/' + ticket.id + '/comments'
  t.mock.method(console, 'error', () => {})
  t.mock.method(Activity, 'create', async () => { throw new Error('Simulated comment history failure') })
  await admin(path, 'POST', { visibility: 'public', message: 'Should roll back' }, 500)
  assert.equal((await admin(path)).comments.length, 0)
})

test('reopen reason enforces bounds and hides the private reason from regular reporters', async () => {
  const reporter = session()
  await reporter('/auth/register', 'POST', { name: 'Mina Roy', email: 'mina@example.test', password }, 201)
  const { ticket } = await reporter('/tickets', 'POST', report, 201)
  const path = '/tickets/' + ticket.id
  await admin(path + '/assignment', 'PATCH', { assignedDeveloper: developerId, version: 0 })
  await developer(path + '/status', 'PATCH', { version: 1, status: 'In Progress' })
  await developer(path + '/status', 'PATCH', {
    version: 2, status: 'Resolved', rootCause: 'Timeout', resolutionNotes: 'Added retry',
  })
  await admin(path + '/status', 'PATCH', { version: 3, status: 'Reopened', reason: 'no' }, 400)
  await admin(path + '/status', 'PATCH', { version: 3, status: 'Reopened', reason: 'z'.repeat(1001) }, 400)
  const reopened = await admin(path + '/status', 'PATCH', { version: 3, status: 'Reopened', reason: 'fix' })
  assert.equal(reopened.ticket.reopenedCount, 1)
  const userActs = (await reporter(path + '/activities')).activities
  const userEvent = userActs.find(a => a.action === 'incident_reopened')
  assert.equal(userEvent.newValue.reason, undefined)
})

test('disallowed origins and invalid lifecycle transitions are rejected without changing stored data', async () => {
  const { ticket } = await admin('/tickets', 'POST', { ...report, title: 'Lifecycle guard target' }, 201)
  const path = '/tickets/' + ticket.id
  const badOriginRes = await fetch(baseUrl + '/tickets', {
    method: 'POST',
    headers: { origin: 'https://untrusted.example', 'content-type': 'application/json' },
    body: JSON.stringify(report),
  })
  assert.equal(badOriginRes.status, 403)
  await admin(path + '/status', 'PATCH', { version: 0, status: 'Resolved', rootCause: 'Skip', resolutionNotes: 'Skip' }, 400)
  assert.equal((await Ticket.findById(ticket.id)).status, 'Open')
  assert.equal((await Ticket.findById(ticket.id)).version, 0)
})

test('SLA durations cover all four priorities and priority changes recalculate from creation', () => {
  const createdAt = new Date('2026-01-01T00:00:00Z')
  assert.equal(calculateSlaDeadline('Critical', createdAt).getTime() - createdAt.getTime(), 2 * 3600000)
  assert.equal(calculateSlaDeadline('High', createdAt).getTime() - createdAt.getTime(), 8 * 3600000)
  assert.equal(calculateSlaDeadline('Medium', createdAt).getTime() - createdAt.getTime(), 24 * 3600000)
  assert.equal(calculateSlaDeadline('Low', createdAt).getTime() - createdAt.getTime(), 48 * 3600000)
  const highTicket = { status: 'Open', createdAt, slaDeadline: calculateSlaDeadline('High', createdAt) }
  assert.equal(calculateSlaStatus(highTicket, '2026-01-01T05:59:59Z').state, 'On Track')
  assert.equal(calculateSlaStatus(highTicket, '2026-01-01T06:00:00Z').state, 'At Risk')
  assert.equal(calculateSlaStatus({ ...highTicket, status: 'Resolved', resolvedAt: '2026-01-01T08:00:01Z' }).state, 'Breached')
})

test('activeOnly rejects conflicting status and active breached counts exclude late-resolved tickets', async () => {
  await admin('/dashboard?range=14', 'GET', undefined, 400)
  await admin('/tickets?activeOnly=true&status=Open', 'GET', undefined, 400)

  const lateTicket = (await admin('/tickets', 'POST', { ...report, title: 'Late completion check', priority: 'Critical', assignedDeveloper: developerId }, 201)).ticket
  const fiveHoursAgo = new Date(Date.now() - 5 * 3600000)
  const twoHoursAgo = new Date(Date.now() - 2 * 3600000)
  await Ticket.updateOne(
    { _id: lateTicket.id },
    {
      $set: {
        status: 'Resolved',
        createdAt: fiveHoursAgo,
        slaDeadline: new Date(fiveHoursAgo.getTime() + 2 * 3600000),
        resolvedAt: twoHoursAgo,
        rootCause: 'Late fix',
        resolutionNotes: 'Done late',
      },
    },
  )
  const activeBreached = (await admin('/tickets?activeOnly=true&slaState=Breached')).tickets
  assert.ok(!activeBreached.some(t => t.id === lateTicket.id))
})
