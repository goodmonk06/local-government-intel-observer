import { z } from 'zod'
import { SiteType, IntelType } from '@prisma/client'

// SourceSite validation schemas
export const createSourceSiteSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  url: z.string().url('Invalid URL'),
  type: z.nativeEnum(SiteType),
  prefecture: z.string().min(1, 'Prefecture is required'),
  isActive: z.boolean().optional().default(true),
})

export const updateSourceSiteSchema = z.object({
  name: z.string().min(1).optional(),
  url: z.string().url().optional(),
  type: z.nativeEnum(SiteType).optional(),
  prefecture: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
})

// IntelItem validation schemas
export const createIntelItemSchema = z.object({
  rawPageId: z.string().cuid(),
  type: z.nativeEnum(IntelType),
  title: z.string().min(1, 'Title is required'),
  body: z.string(),
  publishedAt: z.string().datetime().optional().nullable(),
  url: z.string().url('Invalid URL'),
  tags: z.array(z.string()).optional().default([]),
  score: z.number().min(0).max(100).optional().nullable(),
})

export const intelQuerySchema = z.object({
  type: z.nativeEnum(IntelType).optional(),
  prefecture: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
})

// RawPage validation schemas
export const createRawPageSchema = z.object({
  sourceId: z.string().cuid(),
  url: z.string().url(),
  html: z.string(),
  hash: z.string(),
})

export type CreateSourceSiteInput = z.infer<typeof createSourceSiteSchema>
export type UpdateSourceSiteInput = z.infer<typeof updateSourceSiteSchema>
export type CreateIntelItemInput = z.infer<typeof createIntelItemSchema>
export type IntelQuery = z.infer<typeof intelQuerySchema>
export type CreateRawPageInput = z.infer<typeof createRawPageSchema>
