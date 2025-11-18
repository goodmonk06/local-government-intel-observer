/**
 * Storage adapter interface
 *
 * Provides abstraction for file storage operations.
 * Can integrate with S3, local file system, Google Cloud Storage, etc.
 */

export interface IStorageAdapter {
  /**
   * Upload a file
   */
  upload(key: string, data: Buffer | string, contentType?: string): Promise<string>

  /**
   * Download a file
   */
  download(key: string): Promise<Buffer>

  /**
   * Delete a file
   */
  delete(key: string): Promise<void>

  /**
   * Check if file exists
   */
  exists(key: string): Promise<boolean>

  /**
   * Get a signed URL for temporary access
   */
  getSignedUrl(key: string, expiresIn?: number): Promise<string>

  /**
   * Validate adapter configuration
   */
  isConfigured(): boolean
}

/**
 * Local file system storage adapter
 */
export class LocalFileStorageAdapter implements IStorageAdapter {
  constructor(private basePath: string) {}

  async upload(key: string, data: Buffer | string, contentType?: string): Promise<string> {
    const fs = await import('fs/promises')
    const path = await import('path')

    const fullPath = path.join(this.basePath, key)
    const dir = path.dirname(fullPath)

    // Ensure directory exists
    await fs.mkdir(dir, { recursive: true })

    // Write file
    const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data)
    await fs.writeFile(fullPath, buffer)

    return fullPath
  }

  async download(key: string): Promise<Buffer> {
    const fs = await import('fs/promises')
    const path = await import('path')

    const fullPath = path.join(this.basePath, key)
    return await fs.readFile(fullPath)
  }

  async delete(key: string): Promise<void> {
    const fs = await import('fs/promises')
    const path = await import('path')

    const fullPath = path.join(this.basePath, key)
    await fs.unlink(fullPath)
  }

  async exists(key: string): Promise<boolean> {
    const fs = await import('fs/promises')
    const path = await import('path')

    const fullPath = path.join(this.basePath, key)
    try {
      await fs.access(fullPath)
      return true
    } catch {
      return false
    }
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    // For local file system, just return a file:// URL
    const path = await import('path')
    const fullPath = path.join(this.basePath, key)
    return `file://${fullPath}`
  }

  isConfigured(): boolean {
    return Boolean(this.basePath)
  }
}

/**
 * S3-compatible storage adapter
 */
export class S3StorageAdapter implements IStorageAdapter {
  constructor(
    private config: {
      bucket: string
      region: string
      accessKeyId?: string
      secretAccessKey?: string
      endpoint?: string
    }
  ) {}

  async upload(key: string, data: Buffer | string, contentType?: string): Promise<string> {
    // TODO: Implement actual S3 upload
    console.log('[S3] Upload:', { bucket: this.config.bucket, key, contentType })

    // Example implementation with AWS SDK:
    // const s3 = new S3Client({ region: this.config.region })
    // await s3.send(new PutObjectCommand({
    //   Bucket: this.config.bucket,
    //   Key: key,
    //   Body: Buffer.isBuffer(data) ? data : Buffer.from(data),
    //   ContentType: contentType,
    // }))

    return `s3://${this.config.bucket}/${key}`
  }

  async download(key: string): Promise<Buffer> {
    // TODO: Implement actual S3 download
    console.log('[S3] Download:', { bucket: this.config.bucket, key })
    return Buffer.from('')
  }

  async delete(key: string): Promise<void> {
    // TODO: Implement actual S3 delete
    console.log('[S3] Delete:', { bucket: this.config.bucket, key })
  }

  async exists(key: string): Promise<boolean> {
    // TODO: Implement actual S3 exists check
    console.log('[S3] Exists check:', { bucket: this.config.bucket, key })
    return false
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    // TODO: Implement actual S3 signed URL generation
    console.log('[S3] Get signed URL:', { bucket: this.config.bucket, key, expiresIn })
    return `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com/${key}`
  }

  isConfigured(): boolean {
    return Boolean(this.config.bucket && this.config.region)
  }
}

/**
 * In-memory storage adapter for testing
 */
export class InMemoryStorageAdapter implements IStorageAdapter {
  private store: Map<string, Buffer> = new Map()

  async upload(key: string, data: Buffer | string, contentType?: string): Promise<string> {
    const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data)
    this.store.set(key, buffer)
    return `memory://${key}`
  }

  async download(key: string): Promise<Buffer> {
    const data = this.store.get(key)
    if (!data) {
      throw new Error(`File not found: ${key}`)
    }
    return data
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key)
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key)
  }

  async getSignedUrl(key: string, expiresIn?: number): Promise<string> {
    return `memory://${key}`
  }

  isConfigured(): boolean {
    return true
  }

  reset(): void {
    this.store.clear()
  }

  getAll(): Map<string, Buffer> {
    return new Map(this.store)
  }
}
