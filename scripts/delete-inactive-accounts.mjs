// Deletes accounts that have not been used for a year, as promised in the privacy agreement:
// "미접속 기간이 1년이 되는 달의 다음 달의 1일에 자동으로 탈퇴 처리".
//
// Run on the 1st of each month (KST). An account is deleted when its last activity happened
// before the 1st of this month one year ago. Activity is the latest of the Auth account's
// creation, last sign-in and last token refresh (the app refreshes its token whenever it is open,
// so staying signed in still counts as using the site).
//
// Deleting an account removes the same data as withdrawing from the 내 정보 page: 학번 claims,
// songs still waiting in a queue, a ban entry, the profile and the sign-in account. Played and
// censored history keeps only the uid. Site administrators and 학번 9999 accounts are kept.
//
// Usage:
//   GOOGLE_ACCESS_TOKEN=... node scripts/delete-inactive-accounts.mjs <projectId> [--apply] [--now=YYYY-MM-DD]
// Without --apply it only prints what it would delete. --uid=<uid> limits the run to one account
// (for testing on the dev project). Locally, with your own gcloud login:
//   GOOGLE_ACCESS_TOKEN=$(gcloud auth print-access-token) QUOTA_PROJECT=cbshub-76d52 node scripts/...
// Output never contains names or emails.

const args = process.argv.slice(2)
const project = args.find((a) => !a.startsWith('--'))
const apply = args.includes('--apply')
const nowArg = args.find((a) => a.startsWith('--now='))?.slice(6)
const onlyUid = args.find((a) => a.startsWith('--uid='))?.slice(6)
const token = process.env.GOOGLE_ACCESS_TOKEN
// Refuse to delete more than this share of all accounts in one run; a larger number means the
// activity data is probably wrong.
const maxShare = Number(process.env.MAX_DELETE_SHARE ?? 0.8)

if (!project || !token) {
  console.error('usage: GOOGLE_ACCESS_TOKEN=... node delete-inactive-accounts.mjs <projectId> [--apply]')
  process.exit(2)
}
// NaN would make the comparison below always false, i.e. switch the limit off.
if (!(maxShare >= 0 && maxShare <= 1)) {
  console.error(`MAX_DELETE_SHARE must be a number from 0 to 1, got "${process.env.MAX_DELETE_SHARE}"`)
  process.exit(2)
}

const headers = {
  Authorization: `Bearer ${token}`,
  'content-type': 'application/json',
  ...(process.env.QUOTA_PROJECT ? { 'x-goog-user-project': process.env.QUOTA_PROJECT } : {}),
}
const root = `projects/${project}/databases/(default)/documents`
const firestore = `https://firestore.googleapis.com/v1/${root}`
const identity = `https://identitytoolkit.googleapis.com/v1/projects/${project}`

async function call(url, init = {}) {
  const res = await fetch(url, { ...init, headers })
  const body = await res.text()
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${url} → ${res.status} ${body.slice(0, 300)}`)
  return body ? JSON.parse(body) : {}
}

// ---- cutoff: 00:00 KST on the 1st of this month, one year back -----------------------------------
const KST = 9 * 3600e3
const now = nowArg ? new Date(`${nowArg}T00:00:00+09:00`) : new Date()
const kstNow = new Date(now.getTime() + KST)
const cutoff = Date.UTC(kstNow.getUTCFullYear() - 1, kstNow.getUTCMonth(), 1) - KST

// ---- load accounts -------------------------------------------------------------------------------
const accounts = []
let pageToken = ''
do {
  const page = await call(`${identity}/accounts:batchGet?maxResults=1000${pageToken && `&nextPageToken=${encodeURIComponent(pageToken)}`}`)
  accounts.push(...(page.users ?? []))
  pageToken = page.nextPageToken ?? ''
} while (pageToken)

const profiles = new Map()
pageToken = ''
do {
  const mask = ['authority', 'grade', 'classNo', 'numberInClass', 'number']
    .map((f) => `mask.fieldPaths=${f}`)
    .join('&')
  const page = await call(`${firestore}/user?pageSize=300&${mask}${pageToken && `&pageToken=${encodeURIComponent(pageToken)}`}`)
  for (const d of page.documents ?? []) profiles.set(d.name.split('/').pop(), d.fields ?? {})
  pageToken = page.nextPageToken ?? ''
} while (pageToken)

const config = await call(`${firestore}/reveille/configuration?mask.fieldPaths=bannedUsers`)
const banned = new Set(Object.keys(config.fields?.bannedUsers?.mapValue?.fields ?? {}))

const int = (v) => (v ? Number(v.integerValue ?? v.doubleValue) : undefined)
const lastActive = (a) =>
  Math.max(Date.parse(a.lastRefreshAt ?? '') || 0, Number(a.lastLoginAt ?? 0), Number(a.createdAt ?? 0))
const isKept = (profile) => {
  if (!profile) return false
  const authority = profile.authority?.arrayValue?.values?.map((v) => v.stringValue) ?? []
  if (authority.includes('administrator')) return true
  // Older profiles keep the number in class in `number` (see src/utils/studentId.ts).
  const numbers = [int(profile.number), int(profile.numberInClass)]
  return int(profile.grade) === 9 && int(profile.classNo) === 9 && numbers.includes(99)
}

const inactive = accounts.filter((a) => lastActive(a) < cutoff)
const kept = inactive.filter((a) => isKept(profiles.get(a.localId)))
const targets = inactive.filter(
  (a) => !isKept(profiles.get(a.localId)) && (!onlyUid || a.localId === onlyUid),
)
const byMonth = {}
for (const a of targets) {
  const month = new Date(lastActive(a) + KST).toISOString().slice(0, 7)
  byMonth[month] = (byMonth[month] ?? 0) + 1
}

console.log(`project ${project}, ${apply ? 'APPLY' : 'dry run'}`)
console.log(`accounts ${accounts.length}, profiles ${profiles.size}`)
console.log(`deleting accounts last active before ${new Date(cutoff + KST).toISOString().slice(0, 10)} (KST)`)
console.log(`inactive ${inactive.length}, kept (administrator / 9999) ${kept.length}, to delete ${targets.length}`)
console.log('by last-active month:', Object.entries(byMonth).sort().map(([m, n]) => `${m}:${n}`).join(' ') || '-')

if (targets.length > accounts.length * maxShare) {
  console.error(`refusing: ${targets.length} of ${accounts.length} accounts exceeds MAX_DELETE_SHARE=${maxShare}`)
  process.exit(1)
}
if (!apply || targets.length === 0) process.exit(0)

// ---- delete --------------------------------------------------------------------------------------
const docIds = async (collection, field, uid, parent = root) => {
  const rows = await call(`https://firestore.googleapis.com/v1/${parent}:runQuery`, {
    method: 'POST',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collection }],
        where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: uid } } },
        select: { fields: [] },
      },
    }),
  })
  return rows.filter((r) => r.document).map((r) => r.document.name)
}

const MAX_WRITES = 500 // Firestore's limit per commit

async function deleteAccount(uid) {
  const names = [
    ...(await docIds('studentIds', 'uid', uid)),
    ...(await docIds('queue', 'user', uid, `${root}/reveille/sareum`)),
    ...(await docIds('queue', 'user', uid, `${root}/reveille/chungwoon`)),
  ]
  const writes = names.map((name) => ({ delete: name }))
  if (banned.has(uid))
    writes.push({
      update: { name: `${root}/reveille/configuration`, fields: {} },
      updateMask: { fieldPaths: [`bannedUsers.\`${uid}\``] },
    })
  if (profiles.has(uid)) writes.push({ delete: `${root}/user/${uid}` })
  // The profile and then the sign-in account go last: if anything fails before that, the account
  // is still there and the next run picks it up again.
  for (let i = 0; i < writes.length; i += MAX_WRITES)
    await call(`${firestore}:commit`, {
      method: 'POST',
      body: JSON.stringify({ writes: writes.slice(i, i + MAX_WRITES) }),
    })
  await call(`${identity}/accounts:delete`, { method: 'POST', body: JSON.stringify({ localId: uid }) })
}

let deleted = 0
let failed = 0
for (const { localId: uid } of targets) {
  try {
    await deleteAccount(uid)
    deleted++
  } catch (error) {
    failed++
    console.error(`failed to delete ${uid}: ${error.message}`)
  }
}
console.log(`deleted ${deleted} accounts, failed ${failed}`)
// Keep the workflow run red so failures are noticed.
if (failed) process.exitCode = 1
