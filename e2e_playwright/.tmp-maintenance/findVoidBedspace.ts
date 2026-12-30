/* eslint-disable no-console */
import { chromium } from '@playwright/test'
import path from 'path'

const PROPERTY_ID = process.argv[2]
const TARGET_DATE_TEXT = process.argv[3] // e.g. "30 March 2027"
const CONCURRENCY = Number(process.env.ARCHIVE_CONCURRENCY) || 12
const BASE_URL = 'https://temporary-accommodation-dev.hmpps.service.justice.gov.uk'
const STORAGE_STATE = path.join(__dirname, '../.auth/dev-assessor.json')

type Entry = { id: string; status: string }

function parseBedspaceCards(html: string): Entry[] {
  const entries: Entry[] = []
  const blocks = html.split('<div class="govuk-summary-card">').slice(1)
  blocks.forEach(block => {
    const idMatch = block.match(/\/bedspaces\/([0-9a-f-]{36})"/)
    const statusMatch = block.match(/govuk-tag--\w+">\s*(Online|Archived|Upcoming)\s*<\/strong>/)
    if (idMatch && statusMatch) {
      entries.push({ id: idMatch[1], status: statusMatch[1] })
    }
  })
  return entries
}

async function processShard(shard: string[], workerIndex: number, counters: { processed: number }, total: number, matches: string[]) {
  const browser = await chromium.launch()
  const context = await browser.newContext({ storageState: STORAGE_STATE, baseURL: BASE_URL })
  const page = await context.newPage()

  for (let i = 0; i < shard.length; i += 1) {
    const id = shard[i]
    try {
      await page.goto(`/properties/${PROPERTY_ID}/bedspaces/${id}`)
      const html = await page.content()
      if (html.includes('lost-bed-listing') && html.includes(TARGET_DATE_TEXT)) {
        matches.push(id)
        console.log(`[worker ${workerIndex}] MATCH: bedspace ${id} has a void ending ${TARGET_DATE_TEXT}`)
      }
    } catch (error) {
      console.warn(`[worker ${workerIndex}] Error processing ${id}: ${error}`)
    }
    counters.processed += 1
    if (counters.processed % 50 === 0 || counters.processed === total) {
      console.log(`Progress: ${counters.processed}/${total} processed, ${matches.length} match(es) so far`)
    }
  }

  await browser.close()
}

async function main() {
  if (!PROPERTY_ID || !TARGET_DATE_TEXT) {
    throw new Error('Usage: findVoidBedspace.ts <propertyId> "<target date text e.g. 30 March 2027>"')
  }

  const browser = await chromium.launch()
  const context = await browser.newContext({ storageState: STORAGE_STATE, baseURL: BASE_URL })
  const page = await context.newPage()

  console.log(`Fetching bedspace list for property ${PROPERTY_ID}...`)
  await page.goto(`/properties/${PROPERTY_ID}/bedspaces`)
  await page.waitForLoadState('load')
  const html = await page.content()
  await browser.close()

  const entries = parseBedspaceCards(html)
  const unique = new Map<string, string>()
  entries.forEach(e => unique.set(e.id, e.status))

  const toCheck = [...unique.entries()].map(([id]) => id)

  console.log(`Found ${unique.size} bedspaces total, checking all ${toCheck.length} bedspaces (any status) for void ending "${TARGET_DATE_TEXT}"...`)

  const counters = { processed: 0 }
  const matches: string[] = []
  const shards: string[][] = Array.from({ length: CONCURRENCY }, () => [])
  toCheck.forEach((id, i) => shards[i % CONCURRENCY].push(id))

  await Promise.all(shards.map((shard, i) => processShard(shard, i, counters, toCheck.length, matches)))

  console.log('Done.')
  console.log(`Matches (${matches.length}): ${matches.join(', ')}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
