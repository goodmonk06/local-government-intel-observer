import { z } from 'zod'
import { SiteType, IntelType, IntelItemStatus, AlertTrigger, ActivityAction } from '@prisma/client'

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

// WatchList validation schemas
export const createWatchListSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable(),
  userId: z.string().min(1, 'User ID is required'),
  keywords: z.array(z.string()).optional().default([]),
  prefectures: z.array(z.string()).optional().default([]),
  types: z.array(z.nativeEnum(IntelType)).optional().default([]),
  minScore: z.number().min(0).max(100).optional().nullable(),
  isActive: z.boolean().optional().default(true),
})

export const updateWatchListSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  keywords: z.array(z.string()).optional(),
  prefectures: z.array(z.string()).optional(),
  types: z.array(z.nativeEnum(IntelType)).optional(),
  minScore: z.number().min(0).max(100).optional().nullable(),
  isActive: z.boolean().optional(),
})

// Alert validation schemas
export const createAlertSchema = z.object({
  watchListId: z.string().optional().nullable(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable(),
  userId: z.string().min(1, 'User ID is required'),
  triggerType: z.nativeEnum(AlertTrigger),
  conditions: z.record(z.any()).optional().default({}),
  notifyChannels: z.array(z.enum(['email', 'slack', 'webhook'])).min(1, 'At least one notification channel is required'),
  isActive: z.boolean().optional().default(true),
})

export const updateAlertSchema = z.object({
  watchListId: z.string().optional().nullable(),
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  triggerType: z.nativeEnum(AlertTrigger).optional(),
  conditions: z.record(z.any()).optional(),
  notifyChannels: z.array(z.enum(['email', 'slack', 'webhook'])).optional(),
  isActive: z.boolean().optional(),
})

// UserPreference validation schemas
export const createUserPreferenceSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  notificationEmail: z.string().email().optional().nullable(),
  slackWebhookUrl: z.string().url().optional().nullable(),
  scoringWeights: z.record(z.number()).optional().default({}),
  defaultFilters: z.record(z.any()).optional().default({}),
  uiPreferences: z.record(z.any()).optional().default({}),
})

export const updateUserPreferenceSchema = z.object({
  notificationEmail: z.string().email().optional().nullable(),
  slackWebhookUrl: z.string().url().optional().nullable(),
  scoringWeights: z.record(z.number()).optional(),
  defaultFilters: z.record(z.any()).optional(),
  uiPreferences: z.record(z.any()).optional(),
})

// Updated IntelItem schemas with new fields
export const updateIntelItemSchema = z.object({
  status: z.nativeEnum(IntelItemStatus).optional(),
  score: z.number().min(0).max(100).optional().nullable(),
  tags: z.array(z.string()).optional(),
  metadata: z.record(z.any()).optional(),
})

// Activity Log schema
export const createActivityLogSchema = z.object({
  userId: z.string().optional().default('system'),
  action: z.nativeEnum(ActivityAction),
  entityType: z.string(),
  entityId: z.string().optional().nullable(),
  metadata: z.record(z.any()).optional().default({}),
  ipAddress: z.string().optional().nullable(),
  userAgent: z.string().optional().nullable(),
})

export type CreateSourceSiteInput = z.infer<typeof createSourceSiteSchema>
export type UpdateSourceSiteInput = z.infer<typeof updateSourceSiteSchema>
export type CreateIntelItemInput = z.infer<typeof createIntelItemSchema>
export type UpdateIntelItemInput = z.infer<typeof updateIntelItemSchema>
export type IntelQuery = z.infer<typeof intelQuerySchema>
export type CreateRawPageInput = z.infer<typeof createRawPageSchema>
export type CreateWatchListInput = z.infer<typeof createWatchListSchema>
export type UpdateWatchListInput = z.infer<typeof updateWatchListSchema>
export type CreateAlertInput = z.infer<typeof createAlertSchema>
export type UpdateAlertInput = z.infer<typeof updateAlertSchema>
export type CreateUserPreferenceInput = z.infer<typeof createUserPreferenceSchema>
export type UpdateUserPreferenceInput = z.infer<typeof updateUserPreferenceSchema>
export type CreateActivityLogInput = z.infer<typeof createActivityLogSchema>
