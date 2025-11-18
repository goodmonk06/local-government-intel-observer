import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { updateAlertSchema } from '@/lib/validation'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-response'
import { publishEvent } from '@/lib/events/emitter'
import { EventType } from '@/lib/events/types'
import { createLogger } from '@/lib/logger'

const logger = createLogger('AlertAPI')

// GET /api/alerts/:id - Get a single alert
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const alert = await prisma.alert.findUnique({
      where: { id: params.id },
      include: {
        watchList: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    if (!alert) {
      return errorResponse('Alert not found', 404, 'NOT_FOUND')
    }

    return successResponse(alert)
  } catch (error) {
    logger.error('Failed to get alert', error as Error, { alertId: params.id })
    return handleApiError(error)
  }
}

// PATCH /api/alerts/:id - Update an alert
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const validatedData = updateAlertSchema.parse(body)

    const alert = await prisma.alert.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        watchList: true,
      },
    })

    logger.info('Alert updated', { alertId: params.id })

    await publishEvent(EventType.ALERT_UPDATED, {
      alertId: alert.id,
      name: alert.name,
      changes: validatedData,
    })

    return successResponse(alert)
  } catch (error) {
    logger.error('Failed to update alert', error as Error, { alertId: params.id })
    return handleApiError(error)
  }
}

// DELETE /api/alerts/:id - Delete an alert
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const alert = await prisma.alert.findUnique({
      where: { id: params.id },
    })

    if (!alert) {
      return errorResponse('Alert not found', 404, 'NOT_FOUND')
    }

    await prisma.alert.delete({
      where: { id: params.id },
    })

    logger.info('Alert deleted', { alertId: params.id })

    await publishEvent(EventType.ALERT_DELETED, {
      alertId: params.id,
      name: alert.name,
    })

    return successResponse({ message: 'Alert deleted successfully' })
  } catch (error) {
    logger.error('Failed to delete alert', error as Error, { alertId: params.id })
    return handleApiError(error)
  }
}
