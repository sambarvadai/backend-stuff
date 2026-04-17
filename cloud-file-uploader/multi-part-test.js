  import fs from 'fs'
  import path from 'path'
  import FormData from 'form-data'
  import fetch from 'node-fetch'

  const BASE_URL = 'http://localhost:3000'
  const CHUNK_SIZE = 10 * 1024 * 1024 // 5MB
  const MAX_PARALLEL = 3
  const FILE_PATH = process.argv[2] // pass file path as argument

  if (!FILE_PATH) {
    console.error('Usage: node test-multipart.js <path-to-file>')
    process.exit(1)
  }

  const filename = path.basename(FILE_PATH)
  const fileBuffer = fs.readFileSync(FILE_PATH)
  const mimetype = 'application/octet-stream'
  const size = fileBuffer.length

  console.log(`File: ${filename} (${(size / 1024 / 1024).toFixed(2)}MB)`)

  // Step 1 - Init
  console.log('\n1. Initiating multipart upload...')
  const initRes = await fetch(`${BASE_URL}/multiupload/init`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, mimetype })
  })
  const { uploadId, key } = await initRes.json()
  console.log(`uploadId: ${uploadId}`)
  console.log(`key: ${key}`)

  // Step 2 - Split into chunks and upload in parallel
  const chunks = []
  for (let i = 0; i < fileBuffer.length; i += CHUNK_SIZE) {
    chunks.push(fileBuffer.slice(i, i + CHUNK_SIZE))
  }
  console.log(`\n2. Uploading ${chunks.length} chunks (${MAX_PARALLEL} at a time)...`)

  const parts = []

  for (let i = 0; i < chunks.length; i += MAX_PARALLEL) {
    const batch = chunks.slice(i, i + MAX_PARALLEL)
    const batchResults = await Promise.all(
      batch.map(async (chunk, batchIndex) => {
        const partNumber = i + batchIndex + 1
        const form = new FormData()
        form.append('file', chunk, { filename: 'chunk', contentType: 'application/octet-stream' })

        const res = await fetch(
          `${BASE_URL}/upload/chunk?uploadId=${encodeURIComponent(uploadId)}&key=${encodeURIComponent(
  key)}&partNumber=${partNumber}`,
          { method: 'POST', body: form }
        )
        const data = await res.json()
        console.log(`  chunk ${partNumber}/${chunks.length} done`)
        return data
      })
    )
    parts.push(...batchResults)
  }

  // Step 3 - Complete
  console.log('\n3. Completing upload...')
  const completeRes = await fetch(`${BASE_URL}/upload/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uploadId, key, parts, originalName: filename, mimetype, size })
  })
  const result = await completeRes.json()
  console.log('\nDone!')
  console.log(`ID: ${result.id}`)
  console.log(`URL: ${result.url}`)
