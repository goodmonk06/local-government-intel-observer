import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createAlertSchema } from '@/lib/validation'
import { successResponse, handleApiError } from '@/lib/api-response'
import { publishEvent } from '@/lib/events/emitter'
import { EventType } from '@/lib/events/types'
import { createLogger } from '@/lib/logger'
import { metrics } from '@/lib/metrics'

const logger = createLogger('AlertAPI')

// GET /api/alerts - List all alerts
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId') || 'system'
    const isActive = searchParams.get('isActive')
    const triggerType = searchParams.get('triggerType')

    const where: any = { userId }
    if (isActive !== null) {
      where.isActive = isActive === 'true'
    }
    if (triggerType) {
      where.triggerType = triggerType
    }

    const alerts = await prisma.alert.findMany({
      where,
      include: {
        watchList: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    metrics.incrementCounter('alerts_listed', { userId })

    return successResponse(alerts)
  } catch (error) {
    logger.error('Failed to list alerts', error as Error)
    return handleApiError(error)
  }
}

// POST /api/alerts - Create a new alert
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createAlertSchema.parse(body)

    const alert = await prisma.alert.create({
      data: validatedData,
      include: {
        watchList: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    logger.info('Alert created', { alertId: alert.id })
    metrics.incrementCounter('alerts_created')

    await publishEvent(EventType.ALERT_CREATED, {
      alertId: alert.id,
      name: alert.name,
      triggerType: alert.triggerType,
    })

    return successResponse(alert, 201)
  } catch (error) {
    logger.error('Failed to create alert', error as Error)
    return handleApiError(error)
  }
}
