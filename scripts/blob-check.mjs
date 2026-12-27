import { del } from '@vercel/blob'
import assert from 'node:assert/strict'
import { blobStore } from '../server/blob.mjs'
import { randomUUID } from 'node:crypto'
const path = 'checks/' + randomUUID() + '.json'
const store = blobStore(path)
try {
  const data = [{ score: 33, name: 'CHECK' }]
  assert.deepEqual((await store.read()).rows, [])
  assert.equal(await store.write(data), true)
  const { rows, etag } = await store.read()
  assert.deepEqual(rows, data)
  assert.ok(etag)
  assert.equal(await store.write([], etag), true)
  assert.equal(await store.write(data, etag), false)
  assert.deepEqual((await store.read()).rows, [])
  console.log('Private storage passed create, read, update and stale write checks')
} finally {
  await del(path)
}
