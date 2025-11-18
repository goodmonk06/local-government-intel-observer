import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { updateWatchListSchema } from '@/lib/validation'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-response'
import { publishEvent } from '@/lib/events/emitter'
import { EventType } from '@/lib/events/types'
import { createLogger } from '@/lib/logger'

const logger = createLogger('WatchListAPI')

// GET /api/watchlists/:id - Get a single watch list
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const watchList = await prisma.watchList.findUnique({
      where: { id: params.id },
      include: {
        alerts: true,
        _count: {
          select: {
            alerts: true,
          },
        },
      },
    })

    if (!watchList) {
      return errorResponse('WatchList not found', 404, 'NOT_FOUND')
    }

    return successResponse(watchList)
  } catch (error) {
    logger.error('Failed to get watch list', error as Error, { watchListId: params.id })
    return handleApiError(error)
  }
}

// PATCH /api/watchlists/:id - Update a watch list
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const validatedData = updateWatchListSchema.parse(body)

    const watchList = await prisma.watchList.update({
      where: { id: params.id },
      data: validatedData,
    })

    logger.info('WatchList updated', { watchListId: params.id })

    await publishEvent(EventType.WATCHLIST_UPDATED, {
      watchListId: watchList.id,
      name: watchList.name,
      changes: validatedData,
    })

    return successResponse(watchList)
  } catch (error) {
    logger.error('Failed to update watch list', error as Error, { watchListId: params.id })
    return handleApiError(error)
  }
}

// DELETE /api/watchlists/:id - Delete a watch list
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const watchList = await prisma.watchList.findUnique({
      where: { id: params.id },
    })

    if (!watchList) {
      return errorResponse('WatchList not found', 404, 'NOT_FOUND')
    }

    await prisma.watchList.delete({
      where: { id: params.id },
    })

    logger.info('WatchList deleted', { watchListId: params.id })

    await publishEvent(EventType.WATCHLIST_DELETED, {
      watchListId: params.id,
      name: watchList.name,
    })

    return successResponse({ message: 'WatchList deleted successfully' })
  } catch (error) {
    logger.error('Failed to delete watch list', error as Error, { watchListId: params.id })
    return handleApiError(error)
  }
}
