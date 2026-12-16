// Rehearse the on-device upgrade with production builds. See docs/darbuka-recovery.md.
const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright-core')

const [v12, release, recovery] = process.argv.slice(2)
for (const build of [v12, release, recovery]) {
  assert.ok(build, 'Pass the v12, v13 and recovery build directories')
}

const url = 'http://localhost:5422/syncopate-drums/'
const folder = { id: 'page', name: 'Book 1' }
const note = { kind: 'note', duration: 'quarter', dotted: false, triplet: false, tiedToNext: false }
const rest = { kind: 'rest', duration: 'quarter', dotted: false, triplet: false }
const kit = {
  id: 'kit-1', schemaVersion: 12, name: 'Page 42', folderId: folder.id, lastOpened: 1700000000000,
  bars: [{ snare: [{ ...note, dynamic: 'accent' }, rest, note, rest], kick: [rest, note, rest, note] }],
  timeSignature: '4/4', sticking: 'alternate', leadHand: 'L',
  practice: { bpm: 117, loopRange: null, pattern: 'ride', bassDrum: 'feathered', hihatFoot: 'quarters', swing: 0.6 },
  cleanRuns: [{ bpm: 112, at: 1700000000000 }],
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const radio = (page, name) => page.getByRole('radio', { name })

// Each page gets its own assets, but all tabs in the profile share the same origin.
async function open(profile, build, failOn) {
  const page = await profile.newPage()
  page.setDefaultTimeout(7000)
  await page.route('**/*', async route => {
    const request = route.request().url()
    if (!request.startsWith(url)) return route.abort()
    const file = new URL(request).pathname.slice('/syncopate-drums/'.length) || 'index.html'
    await route.fulfill({ path: path.join(build, file) })
  })
  if (failOn) await page.addInitScript(failWrite, failOn)
  await page.goto(url)
  return page
}

async function importFile(page, file) {
  await page.getByLabel('Exercise file to import').setInputFiles({
    name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)),
  })
}

async function backup(page) {
  await page.getByRole('tab', { name: /Library/ }).click()
  await button(page, 'More library actions').click()
  const downloaded = page.waitForEvent('download')
  await page.getByText('Export all', { exact: true }).click()
  const file = await downloaded
  return JSON.parse(await readFile(await file.path(), 'utf8'))
}

// Opening an exercise refreshes lastOpened. Imports match folders by name and assign local IDs.
function contents(file) {
  assert.equal(file.folders.length, 1)
  const [saved] = file.folders
  assert.equal(saved.name, folder.name)
  return file.exercises.map(({ lastOpened, folderId, ...data }) => {
    assert.ok(Number.isFinite(lastOpened))
    assert.ok(folderId === null || folderId === saved.id)
    return { ...data, folder: folderId === null ? null : saved.name }
  }).sort((a, b) => a.id.localeCompare(b.id))
}

async function rename(page, name) {
  await page.getByRole('main').getByTitle('Rename', { exact: true }).click()
  const input = page.getByLabel('Exercise name', { exact: true })
  await input.fill(name)
  await input.press('Enter')
}

// Inject a single quota error at the browser's IndexedDB boundary.
function failWrite(n) {
  const put = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = function (...args) {
    if (this.name === 'exercises' && --n === 0) throw new DOMException('Out of room', 'QuotaExceededError')
    return put.apply(this, args)
  }
}

// Inspect the persisted v12 data before a successful launch can migrate it.
async function snapshot(page) {
  return page.evaluate(async () => {
    const request = req => new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const db = await request(indexedDB.open('syncopate'))
    const tx = db.transaction([...db.objectStoreNames])
    const entries = await Promise.all([...db.objectStoreNames].map(async name => [name, await request(tx.objectStore(name).getAll())]))
    db.close()
    return Object.fromEntries(entries)
  })
}

async function rollback(browser) {
  const profile = await browser.newContext()
  const old = await open(profile, v12)
  const exercises = [kit, { ...kit, id: 'kit-2', name: 'Page 43' }]
  await importFile(old, { format: 'drum-app-exercises', version: 12, folders: [folder], exercises })
  await old.getByText(kit.name, { exact: true }).click()
  const before = await snapshot(old)
  assert.deepEqual(before.exercises.map(e => e.schemaVersion), [12, 12])
  const failed = await open(profile, release, 2)
  await failed.getByText(/Not saving: changes will be lost/).waitFor()
  assert.deepEqual(await snapshot(old), before)
  const healthy = await open(profile, release)
  const after = await backup(healthy)
  assert.deepEqual(after.exercises.map(e => e.schemaVersion), [13, 13])
  console.log('Second migration write failed, all stores unchanged, retry upgraded both.')
  await profile.close()
}

async function failedSave(page) {
  await page.evaluate(failWrite, 1)
  await rename(page, 'Retry me')
  const retry = button(page, 'Try again')
  await retry.waitFor()
  assert.equal((await snapshot(page)).exercises.find(e => e.id === kit.id).name, kit.name)
  await retry.click()
  await retry.waitFor({ state: 'hidden' })
  await page.reload()
  await button(page.getByRole('main'), 'Retry me').waitFor()
  console.log('Failed write warned, kept prior version and retried successfully.')
}

async function conflict(page, both, copy) {
  const changed = { ...both.exercises.find(e => e.id === kit.id), name: 'Revision' }
  await importFile(page, { ...both, exercises: [changed, { ...changed, id: copy.id, name: 'Other kit' }] })
  await page.getByText(/Replace keeps it as a copy/).waitFor()
  await button(page, 'Replace').click()
  await button(page.getByRole('main'), 'Revision').waitFor()
  await page.reload()
  const read = contents(await backup(page))
  assert.equal(read.length, 3)
  assert.deepEqual(read.find(e => e.id === copy.id), copy)
  assert.equal(read.find(e => e.id === kit.id).name, 'Revision')
  assert.equal(read.find(e => e.id !== kit.id && e.id !== copy.id).name, 'Other kit')
  console.log('Replace changed only the matching kit, with a new ID for the other kit.')
}

async function missingLastOpen(page, copy) {
  await radio(page, 'Darbuka').click()
  await page.getByRole('tab', { name: /Library/ }).click()
  await page.getByRole('list', { name: 'Library' }).getByText('Maqsum').click()
  await button(page.getByRole('main'), 'Maqsum').waitFor()
  assert.equal((await snapshot(page)).settings[0].lastOpenedId, copy.id)
  // Remove just the copy without updating this device's last-open pointer.
  await page.evaluate(id => new Promise((resolve, reject) => {
    const request = indexedDB.open('syncopate')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('exercises', 'readwrite')
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => reject(tx.error)
      tx.objectStore('exercises').delete(id)
    }
  }), copy.id)
  await page.reload()
  await page.getByRole('radio', { name: 'Darbuka', checked: true }).waitFor()
  await button(page, 'Copy to Library').waitFor()
  const saved = (await backup(page)).exercises
  assert.deepEqual(saved.map(e => e.instrument), ['drum-kit', 'drum-kit'])
  console.log('Missing copy reopened a built-in rhythm and preserved both kit exercises.')
}

async function layout(browser) {
  const profile = await browser.newContext()
  const page = await open(profile, release)
  const practice = page.getByRole('tab', { name: 'Practice', exact: true })
  const header = page.locator('header').first()
  await practice.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const bounds = () => header.evaluate(el => {
    const shared = el.querySelectorAll('h1, [role=tab], [aria-label="Help"], [aria-label="Settings"]')
    return [el, ...shared].map(item => item.getBoundingClientRect().toJSON())
  })
  for (const width of [640, 759, 760, 899, 900, 1025, 1199, 1200, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await practice.focus()
    const before = await bounds()
    await practice.press('ArrowRight')
    const metronome = page.getByRole('tab', { name: 'Metronome', selected: true })
    await metronome.waitFor()
    assert.deepEqual(await bounds(), before, `Header moved at ${width}px`)
    await metronome.press('Home')
    await page.getByRole('tab', { name: 'Practice', selected: true }).waitFor()
    assert.deepEqual(await bounds(), before, `Header moved on return at ${width}px`)
  }

  await radio(page, 'Darbuka').click()
  await button(page, 'Copy to Library').click()
  const sheet = page.locator('main [data-sheet]').first()
  const tools = page.getByRole('toolbar', { name: 'Bar tools' })
  for (const width of [1025, 1026, 1027, 1028, 1029, 1030, 1031, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await button(page, 'Ka').waitFor()
    const before = await sheet.boundingBox()
    await radio(page, 'Drum kit').click()
    await tools.waitFor()
    assert.deepEqual(await sheet.boundingBox(), before, `Kit moved the sheet at ${width}px`)
    await radio(page, 'Darbuka').click()
    await button(page, 'Ka').waitFor()
    assert.deepEqual(await sheet.boundingBox(), before, `Darbuka moved the sheet at ${width}px`)
  }
  console.log('Keyboard screen changes kept the header still. Editing kept the sheet still across instruments.')
  await profile.close()
}

async function run(browser) {
  const first = await browser.newContext()
  const old = await open(first, v12)
  await importFile(old, { format: 'drum-app-exercises', version: 12, folders: [folder], exercises: [kit] })
  await old.getByText(kit.name, { exact: true }).click()
  const original = await backup(old)
  assert.equal(original.version, 12)
  assert.equal(original.exercises.length, 1)
  assert.deepEqual(original.exercises[0].cleanRuns, kit.cleanRuns)
  assert.deepEqual(original.exercises[0].practice, kit.practice)

  const app = await open(first, release)
  await radio(app, 'Darbuka').click()
  await app.getByRole('tab', { name: /Rhythms/ }).click()
  await app.getByRole('list', { name: 'Rhythms' }).getByText('Maqsum').click()
  await button(app, 'Copy to Library').click()
  const beat = app.getByRole('group', { name: 'Beat 2', exact: true }).getByRole('button')
  await button(app, 'Ka').click()
  await beat.nth(0).click()
  await button(app, 'Hold').click()
  await beat.nth(1).click()
  await button(app, 'Done editing').click()
  await radio(app, 'Drum kit').click()
  await button(app.getByRole('main'), kit.name).waitFor()
  await app.reload()
  await button(app.getByRole('main'), kit.name).waitFor()
  await button(app, 'Play').click()
  await button(app, 'Stop').click()
  await radio(app, 'Darbuka').click()
  await button(app.getByRole('main'), 'Maqsum').waitFor()
  await app.reload()
  await app.getByRole('radio', { name: 'Darbuka', checked: true }).waitFor()
  await button(app.getByRole('main'), 'Maqsum').waitFor()
  const both = await backup(app)
  assert.equal(both.version, 13)
  const rows = contents(both)
  assert.equal(rows.length, 2)
  assert.deepEqual(rows.find(e => e.instrument === 'drum-kit'), { ...contents(original)[0], schemaVersion: 13, instrument: 'drum-kit' })
  const copy = rows.find(e => e.instrument === 'darbuka')
  assert.equal(copy.timeSignature, '4/4')
  assert.equal(copy.practice.bpm, 90)
  assert.deepEqual(copy.bars[0].attacks.slice(2, 4), [
    { position: 4, stroke: 'K', length: 2 },
    { position: 6, stroke: 'T', length: 2 },
  ])
  console.log('Upgraded v12, played kit, reopened edited Maqsum and exported both.')

  const second = await browser.newContext()
  const restored = await open(second, release)
  await restored.getByRole('radio', { name: 'Drum kit', checked: true }).waitFor()
  await importFile(restored, both)
  await restored.getByText(kit.name, { exact: true }).click()
  await restored.reload()
  assert.deepEqual(contents(await backup(restored)), rows)
  console.log('Second profile restored complete backup.')

  await failedSave(restored)
  await conflict(restored, both, copy)
  await missingLastOpen(restored, copy)
  await second.close()

  const updated = 'Page 42 revision'
  await rename(old, updated)
  const stale = (await snapshot(old)).exercises
  assert.equal(stale.find(e => e.id === kit.id).schemaVersion, 12)
  assert.deepEqual(stale.find(e => e.id === copy.id), both.exercises.find(e => e.id === copy.id))
  await old.reload()
  await button(old.getByRole('main'), updated).waitFor()
  const legacy = await backup(old)
  assert.deepEqual(contents(legacy), [{ ...contents(original)[0], name: updated }])
  assert.equal(await old.getByText('Maqsum').count(), 0)
  await app.reload()
  const revised = rows.map(e => e.id === kit.id ? { ...e, name: updated } : e)
  assert.deepEqual(contents(await backup(app)), revised)
  console.log('Unmodified v12 tab edited only the kit, v13 upgraded it again.')

  await radio(app, 'Darbuka').click()
  await app.getByRole('tab', { name: /Library/ }).click()
  await app.getByRole('list', { name: 'Library' }).getByText('Maqsum').click()
  await button(app.getByRole('main'), 'Maqsum').waitFor()
  const safe = await open(first, recovery)
  await button(safe.getByRole('main'), updated).waitFor()
  assert.equal(await radio(safe, 'Darbuka').count(), 0)
  assert.equal(await safe.getByText('Maqsum').count(), 0)
  assert.deepEqual(contents(await backup(safe)), revised)
  console.log('Recovery opened kit and still exported both instruments.')
}

chromium.launch().then(async browser => {
  try {
    await Promise.all([rollback(browser), run(browser), layout(browser)])
  } finally {
    await browser.close()
  }
}).catch(error => {
  console.error(error)
  process.exitCode = 1
})
