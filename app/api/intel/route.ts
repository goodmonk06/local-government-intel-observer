import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { intelQuerySchema } from '@/lib/validation'
import { successResponse, handleApiError } from '@/lib/api-response'
import { IntelType } from '@prisma/client'

// GET /api/intel - List intel items with filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const queryParams = {
      type: searchParams.get('type') || undefined,
      prefecture: searchParams.get('prefecture') || undefined,
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
      limit: searchParams.get('limit') || undefined,
      offset: searchParams.get('offset') || undefined,
    }

    const { type, prefecture, startDate, endDate, limit, offset } = intelQuerySchema.parse(queryParams)

    const where: any = {}

    if (type) {
      where.type = type as IntelType
    }

    if (startDate || endDate) {
      where.publishedAt = {}
      if (startDate) where.publishedAt.gte = new Date(startDate)
      if (endDate) where.publishedAt.lte = new Date(endDate)
    }

    // Prefecture filter requires joining with source
    const prefectureFilter = prefecture
      ? {
          rawPage: {
            source: {
              prefecture,
            },
          },
        }
      : {}

    const [items, total] = await Promise.all([
      prisma.intelItem.findMany({
        where: { ...where, ...prefectureFilter },
        include: {
          rawPage: {
            include: {
              source: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      prisma.intelItem.count({
        where: { ...where, ...prefectureFilter },
      }),
    ])

    return successResponse({
      items,
      total,
      limit,
      offset,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
