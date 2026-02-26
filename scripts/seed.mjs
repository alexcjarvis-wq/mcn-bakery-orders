import fs from 'node:fs'
import path from 'node:path'
import admin from 'firebase-admin'

const here = process.cwd()
const svcPath = process.env.SERVICE_ACCOUNT_JSON || path.join(here, 'serviceAccountKey.json')
const seedPath = path.join(here, 'seedData.json')

if (!fs.existsSync(svcPath)) {
  console.error('Missing serviceAccountKey.json. Put it in the project root or set SERVICE_ACCOUNT_JSON.')
  process.exit(1)
}
if (!fs.existsSync(seedPath)) {
  console.error('Missing seedData.json.')
  process.exit(1)
}

const serviceAccount = JSON.parse(fs.readFileSync(svcPath, 'utf8'))
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })
const db = admin.firestore()

const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'))

async function upsert(col, id, data) {
  await db.collection(col).doc(id).set(data, { merge: true })
}

async function run() {
  console.log('Seeding venues')
  for (const v of seed.venues) {
    const { id, ...data } = v
    await upsert('venues', id, data)
  }

  console.log('Seeding products')
  for (const p of seed.products) {
    const { id, ...data } = p
    await upsert('products', id, data)
  }

  console.log('Done')
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
