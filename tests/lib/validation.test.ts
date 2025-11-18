import { describe, it, expect } from 'vitest'
import {
  createSourceSiteSchema,
  updateSourceSiteSchema,
  createIntelItemSchema,
  intelQuerySchema,
} from '@/lib/validation'
import { SiteType, IntelType } from '@prisma/client'

describe('Validation Schemas', () => {
  describe('createSourceSiteSchema', () => {
    it('should validate a valid source site', () => {
      const validData = {
        name: '岐阜市入札情報',
        url: 'https://www.city.gifu.lg.jp/tender',
        type: SiteType.tender,
        prefecture: '岐阜県',
        isActive: true,
      }

      const result = createSourceSiteSchema.safeParse(validData)
      expect(result.success).toBe(true)
    })

    it('should reject invalid URL', () => {
      const invalidData = {
        name: '岐阜市入札情報',
        url: 'not-a-url',
        type: SiteType.tender,
        prefecture: '岐阜県',
      }

      const result = createSourceSiteSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
    })

    it('should reject empty name', () => {
      const invalidData = {
        name: '',
        url: 'https://example.com',
        type: SiteType.tender,
        prefecture: '岐阜県',
      }

      const result = createSourceSiteSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
    })

    it('should default isActive to true', () => {
      const data = {
        name: '岐阜市',
        url: 'https://example.com',
        type: SiteType.tender,
        prefecture: '岐阜県',
      }

      const result = createSourceSiteSchema.parse(data)
      expect(result.isActive).toBe(true)
    })
  })

  describe('updateSourceSiteSchema', () => {
    it('should allow partial updates', () => {
      const validData = {
        name: '新しい名前',
      }

      const result = updateSourceSiteSchema.safeParse(validData)
      expect(result.success).toBe(true)
    })

    it('should validate URL if provided', () => {
      const invalidData = {
        url: 'not-a-url',
      }

      const result = updateSourceSiteSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
    })
  })

  describe('createIntelItemSchema', () => {
    it('should validate a valid intel item', () => {
      const validData = {
        rawPageId: 'cm1234567890',
        type: IntelType.tender,
        title: 'システム開発案件',
        body: '詳細な説明...',
        url: 'https://example.com/tender/1',
        publishedAt: new Date().toISOString(),
        tags: ['IT関連', '建設'],
        score: 75.5,
      }

      const result = createIntelItemSchema.safeParse(validData)
      expect(result.success).toBe(true)
    })

    it('should reject invalid score', () => {
      const invalidData = {
        rawPageId: 'cm1234567890',
        type: IntelType.tender,
        title: 'Test',
        body: 'Body',
        url: 'https://example.com',
        score: 150, // Invalid: > 100
      }

      const result = createIntelItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
    })
  })

  describe('intelQuerySchema', () => {
    it('should parse query parameters with defaults', () => {
      const query = {}
      const result = intelQuerySchema.parse(query)

      expect(result.limit).toBe(50)
      expect(result.offset).toBe(0)
    })

    it('should coerce string numbers to integers', () => {
      const query = {
        limit: '25',
        offset: '10',
      }

      const result = intelQuerySchema.parse(query)
      expect(result.limit).toBe(25)
      expect(result.offset).toBe(10)
    })

    it('should validate limit bounds', () => {
      const invalidQuery = {
        limit: '150', // > 100
      }

      const result = intelQuerySchema.safeParse(invalidQuery)
      expect(result.success).toBe(false)
    })
  })
})
