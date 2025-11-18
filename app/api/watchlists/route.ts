import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createWatchListSchema } from '@/lib/validation'
import { successResponse, handleApiError } from '@/lib/api-response'
import { publishEvent } from '@/lib/events/emitter'
import { EventType } from '@/lib/events/types'
import { createLogger } from '@/lib/logger'
import { metrics } from '@/lib/metrics'

const logger = createLogger('WatchListAPI')

// GET /api/watchlists - List all watch lists
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId') || 'system'
    const isActive = searchParams.get('isActive')

    const where: any = { userId }
    if (isActive !== null) {
      where.isActive = isActive === 'true'
    }

    const watchLists = await prisma.watchList.findMany({
      where,
      include: {
        alerts: {
          where: { isActive: true },
        },
        _count: {
          select: {
            alerts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    metrics.incrementCounter('watchlists_listed', { userId })

    return successResponse(watchLists)
  } catch (error) {
    logger.error('Failed to list watch lists', error as Error)
    return handleApiError(error)
  }
}

// POST /api/watchlists - Create a new watch list
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createWatchListSchema.parse(body)

    const watchList = await prisma.watchList.create({
      data: validatedData,
    })

    logger.info('WatchList created', { watchListId: watchList.id })
    metrics.incrementCounter('watchlists_created')

    await publishEvent(EventType.WATCHLIST_CREATED, {
      watchListId: watchList.id,
      name: watchList.name,
      userId: watchList.userId,
    })

    return successResponse(watchList, 201)
  } catch (error) {
    logger.error('Failed to create watch list', error as Error)
    return handleApiError(error)
  }
}
