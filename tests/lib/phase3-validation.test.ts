import { describe, it, expect } from 'vitest'
import {
  createWatchListSchema,
  updateWatchListSchema,
  createAlertSchema,
  updateAlertSchema,
  createUserPreferenceSchema,
  updateUserPreferenceSchema,
  createActivityLogSchema,
} from '@/lib/validation'
import { IntelType, AlertTrigger, ActivityAction } from '@prisma/client'

describe('Phase 3 Validation Schemas', () => {
  describe('WatchList Validation', () => {
    describe('createWatchListSchema', () => {
      it('should validate a valid watch list', () => {
        const validData = {
          name: 'AI案件ウォッチ',
          description: 'AI関連の入札案件を監視',
          userId: 'user_123',
          keywords: ['AI', '機械学習', 'ディープラーニング'],
          prefectures: ['東京都', '神奈川県'],
          types: [IntelType.tender, IntelType.project],
          minScore: 80,
          isActive: true,
        }

        const result = createWatchListSchema.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should require name and userId', () => {
        const invalidData = {
          keywords: ['test'],
        }

        const result = createWatchListSchema.safeParse(invalidData)
        expect(result.success).toBe(false)
      })

      it('should validate keywords as array', () => {
        const validData = {
          name: 'Test Watch',
          userId: 'user_123',
          keywords: ['keyword1', 'keyword2'],
        }

        const result = createWatchListSchema.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should validate minScore range', () => {
        const tooLow = {
          name: 'Test',
          userId: 'user_123',
          minScore: -1,
        }

        const tooHigh = {
          name: 'Test',
          userId: 'user_123',
          minScore: 101,
        }

        expect(createWatchListSchema.safeParse(tooLow).success).toBe(false)
        expect(createWatchListSchema.safeParse(tooHigh).success).toBe(false)
      })

      it('should default isActive to true', () => {
        const data = {
          name: 'Test',
          userId: 'user_123',
          keywords: [],
        }

        const result = createWatchListSchema.parse(data)
        expect(result.isActive).toBe(true)
      })

      it('should validate IntelType enum in types array', () => {
        const validData = {
          name: 'Test',
          userId: 'user_123',
          types: [IntelType.tender, IntelType.subsidy],
        }

        const result = createWatchListSchema.safeParse(validData)
        expect(result.success).toBe(true)
      })
    })

    describe('updateWatchListSchema', () => {
      it('should allow partial updates', () => {
        const partialData = {
          name: '新しい名前',
        }

        const result = updateWatchListSchema.safeParse(partialData)
        expect(result.success).toBe(true)
      })

      it('should validate minScore if provided', () => {
        const invalidData = {
          minScore: 150,
        }

        const result = updateWatchListSchema.safeParse(invalidData)
        expect(result.success).toBe(false)
      })

      it('should allow updating multiple fields', () => {
        const data = {
          name: 'Updated Name',
          keywords: ['new', 'keywords'],
          minScore: 85,
          isActive: false,
        }

        const result = updateWatchListSchema.safeParse(data)
        expect(result.success).toBe(true)
      })
    })
  })

  describe('Alert Validation', () => {
    describe('createAlertSchema', () => {
      it('should validate a valid alert', () => {
        const validData = {
          name: '高スコアアラート',
          description: 'スコア90以上の案件を通知',
          userId: 'user_123',
          watchListId: 'wl_456',
          triggerType: AlertTrigger.HIGH_SCORE,
          conditions: { minScore: 90 },
          notifyChannels: ['email', 'slack'],
          isActive: true,
        }

        const result = createAlertSchema.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should require name, userId, and triggerType', () => {
        const invalidData = {
          conditions: {},
        }

        const result = createAlertSchema.safeParse(invalidData)
        expect(result.success).toBe(false)
      })

      it('should validate AlertTrigger enum', () => {
        const validTriggers = [
          AlertTrigger.HIGH_SCORE,
          AlertTrigger.KEYWORD_MATCH,
          AlertTrigger.NEW_ITEM,
          AlertTrigger.DAILY_DIGEST,
        ]

        validTriggers.forEach((trigger) => {
          const data = {
            name: 'Test Alert',
            userId: 'user_123',
            triggerType: trigger,
            conditions: {},
            notifyChannels: ['email'],
          }

          const result = createAlertSchema.safeParse(data)
          expect(result.success).toBe(true)
        })
      })

      it('should validate notifyChannels array', () => {
        const data = {
          name: 'Test',
          userId: 'user_123',
          triggerType: AlertTrigger.NEW_ITEM,
          conditions: {},
          notifyChannels: ['email', 'slack', 'webhook'],
        }

        const result = createAlertSchema.safeParse(data)
        expect(result.success).toBe(true)
      })

      it('should default isActive to true', () => {
        const data = {
          name: 'Test',
          userId: 'user_123',
          triggerType: AlertTrigger.NEW_ITEM,
          conditions: {},
          notifyChannels: ['email'],
        }

        const result = createAlertSchema.parse(data)
        expect(result.isActive).toBe(true)
      })

      it('should allow watchListId to be null', () => {
        const data = {
          name: 'Global Alert',
          userId: 'user_123',
          watchListId: null,
          triggerType: AlertTrigger.DAILY_DIGEST,
          conditions: {},
          notifyChannels: ['email'],
        }

        const result = createAlertSchema.safeParse(data)
        expect(result.success).toBe(true)
      })
    })

    describe('updateAlertSchema', () => {
      it('should allow partial updates', () => {
        const data = {
          isActive: false,
        }

        const result = updateAlertSchema.safeParse(data)
        expect(result.success).toBe(true)
      })

      it('should validate triggerType if provided', () => {
        const data = {
          triggerType: AlertTrigger.KEYWORD_MATCH,
        }

        const result = updateAlertSchema.safeParse(data)
        expect(result.success).toBe(true)
      })
    })
  })

  describe('UserPreference Validation', () => {
    describe('createUserPreferenceSchema', () => {
      it('should validate a valid user preference', () => {
        const validData = {
          userId: 'user_123',
          notificationEmail: 'user@example.com',
          slackWebhookUrl: 'https://hooks.slack.com/services/XXX/YYY/ZZZ',
          scoringWeights: {
            keyword: 0.4,
            type: 0.3,
            metadata: 0.3,
          },
          defaultFilters: {
            minScore: 70,
            prefectures: ['東京都'],
          },
          uiPreferences: {
            theme: 'dark',
            itemsPerPage: 25,
          },
        }

        const result = createUserPreferenceSchema.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should require userId', () => {
        const invalidData = {
          notificationEmail: 'user@example.com',
        }

        const result = createUserPreferenceSchema.safeParse(invalidData)
        expect(result.success).toBe(false)
      })

      it('should validate email format', () => {
        const invalidData = {
          userId: 'user_123',
          notificationEmail: 'not-an-email',
        }

        const result = createUserPreferenceSchema.safeParse(invalidData)
        expect(result.success).toBe(false)
      })

      it('should validate Slack webhook URL', () => {
        const validData = {
          userId: 'user_123',
          slackWebhookUrl: 'https://hooks.slack.com/services/XXX/YYY/ZZZ',
        }

        const invalidData = {
          userId: 'user_123',
          slackWebhookUrl: 'not-a-url',
        }

        expect(createUserPreferenceSchema.safeParse(validData).success).toBe(true)
        expect(createUserPreferenceSchema.safeParse(invalidData).success).toBe(false)
      })

      it('should allow null for optional fields', () => {
        const data = {
          userId: 'user_123',
          notificationEmail: null,
          slackWebhookUrl: null,
        }

        const result = createUserPreferenceSchema.safeParse(data)
        expect(result.success).toBe(true)
      })
    })

    describe('updateUserPreferenceSchema', () => {
      it('should allow partial updates', () => {
        const data = {
          notificationEmail: 'newemail@example.com',
        }

        const result = updateUserPreferenceSchema.safeParse(data)
        expect(result.success).toBe(true)
      })

      it('should validate email if provided', () => {
        const invalidData = {
          notificationEmail: 'invalid-email',
        }

        const result = updateUserPreferenceSchema.safeParse(invalidData)
        expect(result.success).toBe(false)
      })
    })
  })

  describe('ActivityLog Validation', () => {
    describe('createActivityLogSchema', () => {
      it('should validate a valid activity log', () => {
        const validData = {
          userId: 'user_123',
          action: ActivityAction.CREATE,
          entityType: 'IntelItem',
          entityId: 'intel_456',
          metadata: {
            title: 'New Item',
            changes: ['title', 'score'],
          },
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0...',
        }

        const result = createActivityLogSchema.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should require userId, action, and entityType', () => {
        const invalidData = {
          metadata: {},
        }

        const result = createActivityLogSchema.safeParse(invalidData)
        expect(result.success).toBe(false)
      })

      it('should validate ActivityAction enum', () => {
        const validActions = [
          ActivityAction.CREATE,
          ActivityAction.UPDATE,
          ActivityAction.DELETE,
          ActivityAction.VIEW,
          ActivityAction.EXPORT,
        ]

        validActions.forEach((action) => {
          const data = {
            userId: 'user_123',
            action,
            entityType: 'IntelItem',
          }

          const result = createActivityLogSchema.safeParse(data)
          expect(result.success).toBe(true)
        })
      })

      it('should allow entityId to be null', () => {
        const data = {
          userId: 'user_123',
          action: ActivityAction.VIEW,
          entityType: 'Dashboard',
          entityId: null,
        }

        const result = createActivityLogSchema.safeParse(data)
        expect(result.success).toBe(true)
      })

      it('should allow optional fields to be omitted', () => {
        const minimalData = {
          userId: 'user_123',
          action: ActivityAction.VIEW,
          entityType: 'IntelItem',
        }

        const result = createActivityLogSchema.safeParse(minimalData)
        expect(result.success).toBe(true)
      })
    })
  })

  describe('Complex Validation Scenarios', () => {
    it('should validate a complete watch list with alerts', () => {
      const watchList = {
        name: 'AI案件総合監視',
        description: 'AI、機械学習、DX関連の全案件を監視',
        userId: 'user_123',
        keywords: ['AI', '機械学習', 'ディープラーニング', 'DX', 'データサイエンス'],
        prefectures: ['東京都', '神奈川県', '大阪府'],
        types: [IntelType.tender, IntelType.project, IntelType.subsidy],
        minScore: 75,
        isActive: true,
      }

      const alert = {
        name: '超高スコアアラート',
        description: 'スコア95以上の案件を即時通知',
        userId: 'user_123',
        watchListId: 'wl_123',
        triggerType: AlertTrigger.HIGH_SCORE,
        conditions: { minScore: 95 },
        notifyChannels: ['email', 'slack'],
        isActive: true,
      }

      const watchListResult = createWatchListSchema.safeParse(watchList)
      const alertResult = createAlertSchema.safeParse(alert)

      expect(watchListResult.success).toBe(true)
      expect(alertResult.success).toBe(true)
    })

    it('should validate a complete user setup', () => {
      const userPref = {
        userId: 'user_123',
        notificationEmail: 'user@example.com',
        slackWebhookUrl: 'https://hooks.slack.com/services/XXX/YYY/ZZZ',
        scoringWeights: {
          keyword: 0.5,
          type: 0.3,
          metadata: 0.2,
        },
        defaultFilters: {
          minScore: 80,
          prefectures: ['東京都', '神奈川県'],
          types: [IntelType.tender],
        },
        uiPreferences: {
          theme: 'dark',
          itemsPerPage: 50,
          notifications: true,
        },
      }

      const result = createUserPreferenceSchema.safeParse(userPref)
      expect(result.success).toBe(true)
    })

    it('should validate activity logs for different actions', () => {
      const createLog = {
        userId: 'user_123',
        action: ActivityAction.CREATE,
        entityType: 'WatchList',
        entityId: 'wl_456',
        metadata: { name: 'New WatchList' },
      }

      const updateLog = {
        userId: 'user_123',
        action: ActivityAction.UPDATE,
        entityType: 'Alert',
        entityId: 'alert_789',
        metadata: { changes: ['isActive'] },
      }

      const deleteLog = {
        userId: 'user_123',
        action: ActivityAction.DELETE,
        entityType: 'IntelItem',
        entityId: 'intel_012',
        metadata: { reason: 'duplicate' },
      }

      expect(createActivityLogSchema.safeParse(createLog).success).toBe(true)
      expect(createActivityLogSchema.safeParse(updateLog).success).toBe(true)
      expect(createActivityLogSchema.safeParse(deleteLog).success).toBe(true)
    })
  })
})
