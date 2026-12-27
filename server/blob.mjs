import { get, put, BlobPreconditionFailedError } from '@vercel/blob'
export function blobStore(path) {
  return {
    async read() {
      const file = await get(path, { access: 'private', useCache: false })
      if (!file) return { rows: [] }
      return { rows: await new Response(file.stream).json(), etag: file.blob.etag }
    },
    async write(rows, etag) {
      try {
        await put(path, JSON.stringify(rows), {
          access: 'private',
          contentType: 'application/json',
          addRandomSuffix: false,
          allowOverwrite: !!etag,
          ifMatch: etag,
        })
        return true
      } catch (error) {
        // Another rider may have created the board between the initial read and write.
        if (
          error instanceof BlobPreconditionFailedError ||
          (!etag && /already exists/i.test(error.message))
        )
          return false
        throw error
      }
    },
  }
}
