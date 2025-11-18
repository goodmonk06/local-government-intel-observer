import { describe, it, expect, beforeEach } from 'vitest'
import {
  StubNotificationAdapter,
  EmailNotificationAdapter,
  SlackNotificationAdapter,
  MultiChannelNotificationAdapter,
} from '@/lib/adapters/notification'
import {
  RuleBasedScoringAdapter,
  StubScoringAdapter,
} from '@/lib/adapters/scoring'
import {
  InMemoryStorageAdapter,
  LocalFileStorageAdapter,
} from '@/lib/adapters/storage'
import { IntelType } from '@prisma/client'

describe('Notification Adapters', () => {
  describe('StubNotificationAdapter', () => {
    let adapter: StubNotificationAdapter

    beforeEach(() => {
      adapter = new StubNotificationAdapter()
    })

    it('should store sent notifications', async () => {
      await adapter.send({
        title: 'Test Notification',
        message: 'This is a test',
        priority: 'high',
      })

      const sent = adapter.getSentNotifications()
      expect(sent).toHaveLength(1)
      expect(sent[0].title).toBe('Test Notification')
      expect(sent[0].priority).toBe('high')
    })

    it('should reset sent notifications', async () => {
      await adapter.send({ title: 'Test 1', message: 'Message 1' })
      await adapter.send({ title: 'Test 2', message: 'Message 2' })

      expect(adapter.getSentNotifications()).toHaveLength(2)

      adapter.reset()
      expect(adapter.getSentNotifications()).toHaveLength(0)
    })

    it('should always report as configured', () => {
      expect(adapter.isConfigured()).toBe(true)
    })
  })

  describe('EmailNotificationAdapter', () => {
    it('should not be configured without credentials', () => {
      const adapter = new EmailNotificationAdapter({})
      expect(adapter.isConfigured()).toBe(false)
    })

    it('should be configured with credentials', () => {
      const adapter = new EmailNotificationAdapter({
        smtpHost: 'smtp.example.com',
        smtpPort: 587,
        smtpUser: 'user@example.com',
        smtpPass: 'password',
        from: 'noreply@example.com',
        to: 'admin@example.com',
      })
      expect(adapter.isConfigured()).toBe(true)
    })
  })

  describe('SlackNotificationAdapter', () => {
    it('should not be configured without webhook URL', () => {
      const adapter = new SlackNotificationAdapter('')
      expect(adapter.isConfigured()).toBe(false)
    })

    it('should be configured with webhook URL', () => {
      const adapter = new SlackNotificationAdapter('https://hooks.slack.com/services/XXX/YYY/ZZZ')
      expect(adapter.isConfigured()).toBe(true)
    })
  })

  describe('MultiChannelNotificationAdapter', () => {
    it('should send to all configured adapters', async () => {
      const stub1 = new StubNotificationAdapter()
      const stub2 = new StubNotificationAdapter()
      const stub3 = new StubNotificationAdapter()

      const multiAdapter = new MultiChannelNotificationAdapter([stub1, stub2, stub3])

      await multiAdapter.send({
        title: 'Multi-channel Test',
        message: 'This should go to all channels',
        priority: 'normal',
      })

      expect(stub1.getSentNotifications()).toHaveLength(1)
      expect(stub2.getSentNotifications()).toHaveLength(1)
      expect(stub3.getSentNotifications()).toHaveLength(1)
    })

    it('should be configured if at least one adapter is configured', () => {
      const unconfiguredEmail = new EmailNotificationAdapter({})
      const unconfiguredSlack = new SlackNotificationAdapter('')
      const stub = new StubNotificationAdapter() // Always configured

      const multiAdapter = new MultiChannelNotificationAdapter([
        unconfiguredEmail,
        unconfiguredSlack,
        stub,
      ])

      expect(multiAdapter.isConfigured()).toBe(true)
    })

    it('should not be configured if all adapters are unconfigured', () => {
      const unconfiguredEmail = new EmailNotificationAdapter({})
      const unconfiguredSlack = new SlackNotificationAdapter('')

      const multiAdapter = new MultiChannelNotificationAdapter([
        unconfiguredEmail,
        unconfiguredSlack,
      ])

      expect(multiAdapter.isConfigured()).toBe(false)
    })
  })
})

describe('Scoring Adapters', () => {
  describe('RuleBasedScoringAdapter', () => {
    let adapter: RuleBasedScoringAdapter

    beforeEach(() => {
      adapter = new RuleBasedScoringAdapter({
        keywordWeights: {
          AI: 20,
          'システム': 15,
          'DX': 18,
          '開発': 12,
        },
        typeScores: {
          [IntelType.tender]: 30,
          [IntelType.subsidy]: 25,
          [IntelType.project]: 20,
          [IntelType.announcement]: 10,
        },
        metadataBonus: {
          hasBudget: 10,
          hasDeadline: 5,
          highPriority: 15,
        },
      })
    })

    it('should score based on keywords', async () => {
      const score = await adapter.score({
        title: 'AI活用システム開発委託',
        body: 'AIを活用した新しいシステムの開発',
        type: IntelType.tender,
        tags: ['AI', 'システム', '開発'],
        metadata: {},
      })

      // AI(20) + システム(15) + 開発(12) + tender(30) = 77
      expect(score).toBeGreaterThanOrEqual(70)
      expect(score).toBeLessThanOrEqual(100)
    })

    it('should apply type scores', async () => {
      const tenderScore = await adapter.score({
        title: 'Test Tender',
        body: 'Body',
        type: IntelType.tender,
        tags: [],
        metadata: {},
      })

      const subsidyScore = await adapter.score({
        title: 'Test Subsidy',
        body: 'Body',
        type: IntelType.subsidy,
        tags: [],
        metadata: {},
      })

      // Tender should score higher than subsidy (30 vs 25 base)
      expect(tenderScore).toBeGreaterThan(subsidyScore)
    })

    it('should apply metadata bonuses', async () => {
      const withoutMetadata = await adapter.score({
        title: 'Test',
        body: 'Body',
        type: IntelType.tender,
        tags: [],
        metadata: {},
      })

      const withMetadata = await adapter.score({
        title: 'Test',
        body: 'Body',
        type: IntelType.tender,
        tags: [],
        metadata: {
          budget: 50000000,
          deadline: '2024-12-31',
          priority: 'high',
        },
      })

      // With metadata should score higher
      expect(withMetadata).toBeGreaterThan(withoutMetadata)
    })

    it('should cap score at 100', async () => {
      const score = await adapter.score({
        title: 'AI DX システム 開発',
        body: 'AI DX システム 開発を繰り返し AI DX システム 開発',
        type: IntelType.tender,
        tags: ['AI', 'DX', 'システム', '開発'],
        metadata: {
          budget: 100000000,
          deadline: '2024-12-31',
          priority: 'high',
        },
      })

      expect(score).toBeLessThanOrEqual(100)
    })

    it('should always be configured', () => {
      expect(adapter.isConfigured()).toBe(true)
    })
  })

  describe('StubScoringAdapter', () => {
    it('should return fixed score', async () => {
      const adapter = new StubScoringAdapter(75)

      const score = await adapter.score({
        title: 'Any Title',
        body: 'Any Body',
        type: IntelType.tender,
        tags: [],
        metadata: {},
      })

      expect(score).toBe(75)
    })

    it('should default to score 50', async () => {
      const adapter = new StubScoringAdapter()

      const score = await adapter.score({
        title: 'Test',
        body: 'Test',
        type: IntelType.tender,
        tags: [],
        metadata: {},
      })

      expect(score).toBe(50)
    })

    it('should always be configured', () => {
      const adapter = new StubScoringAdapter()
      expect(adapter.isConfigured()).toBe(true)
    })
  })
})

describe('Storage Adapters', () => {
  describe('InMemoryStorageAdapter', () => {
    let adapter: InMemoryStorageAdapter

    beforeEach(() => {
      adapter = new InMemoryStorageAdapter()
    })

    it('should upload and download files', async () => {
      const data = 'Test file content'
      const key = 'test/file.txt'

      const url = await adapter.upload(key, data)
      expect(url).toBe(`memory://${key}`)

      const downloaded = await adapter.download(key)
      expect(downloaded.toString()).toBe(data)
    })

    it('should handle binary data', async () => {
      const buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47]) // PNG header
      const key = 'images/test.png'

      await adapter.upload(key, buffer)
      const downloaded = await adapter.download(key)

      expect(downloaded).toEqual(buffer)
    })

    it('should check file existence', async () => {
      const key = 'test/file.txt'

      expect(await adapter.exists(key)).toBe(false)

      await adapter.upload(key, 'content')

      expect(await adapter.exists(key)).toBe(true)
    })

    it('should delete files', async () => {
      const key = 'test/file.txt'

      await adapter.upload(key, 'content')
      expect(await adapter.exists(key)).toBe(true)

      await adapter.delete(key)
      expect(await adapter.exists(key)).toBe(false)
    })

    it('should throw error when downloading non-existent file', async () => {
      await expect(adapter.download('nonexistent.txt')).rejects.toThrow('File not found')
    })

    it('should generate signed URLs', async () => {
      const key = 'test/file.txt'
      await adapter.upload(key, 'content')

      const url = await adapter.getSignedUrl(key)
      expect(url).toBe(`memory://${key}`)
    })

    it('should reset all stored files', async () => {
      await adapter.upload('file1.txt', 'content1')
      await adapter.upload('file2.txt', 'content2')
      await adapter.upload('file3.txt', 'content3')

      expect(await adapter.exists('file1.txt')).toBe(true)
      expect(await adapter.exists('file2.txt')).toBe(true)

      adapter.reset()

      expect(await adapter.exists('file1.txt')).toBe(false)
      expect(await adapter.exists('file2.txt')).toBe(false)
      expect(await adapter.exists('file3.txt')).toBe(false)
    })

    it('should return all stored files', async () => {
      await adapter.upload('file1.txt', 'content1')
      await adapter.upload('file2.txt', 'content2')

      const allFiles = adapter.getAll()

      expect(allFiles.size).toBe(2)
      expect(allFiles.get('file1.txt')?.toString()).toBe('content1')
      expect(allFiles.get('file2.txt')?.toString()).toBe('content2')
    })

    it('should always be configured', () => {
      expect(adapter.isConfigured()).toBe(true)
    })
  })

  describe('LocalFileStorageAdapter', () => {
    it('should be configured with base path', () => {
      const adapter = new LocalFileStorageAdapter('/tmp/test-storage')
      expect(adapter.isConfigured()).toBe(true)
    })

    it('should not be configured without base path', () => {
      const adapter = new LocalFileStorageAdapter('')
      expect(adapter.isConfigured()).toBe(false)
    })
  })
})
