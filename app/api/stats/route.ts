import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { successResponse, handleApiError } from '@/lib/api-response'

// GET /api/stats - Get system statistics
export async function GET(request: NextRequest) {
  try {
    const [
      totalSources,
      activeSources,
      totalRawPages,
      totalIntelItems,
      itemsByType,
      itemsByPrefecture,
    ] = await Promise.all([
      prisma.sourceSite.count(),
      prisma.sourceSite.count({ where: { isActive: true } }),
      prisma.rawPage.count(),
      prisma.intelItem.count(),
      prisma.intelItem.groupBy({
        by: ['type'],
        _count: true,
      }),
      prisma.$queryRaw`
        SELECT s.prefecture, COUNT(i.id)::int as count
        FROM "IntelItem" i
        JOIN "RawPage" r ON i."rawPageId" = r.id
        JOIN "SourceSite" s ON r."sourceId" = s.id
        GROUP BY s.prefecture
        ORDER BY count DESC
      `,
    ])

    return successResponse({
      sources: {
        total: totalSources,
        active: activeSources,
        inactive: totalSources - activeSources,
      },
      rawPages: totalRawPages,
      intelItems: {
        total: totalIntelItems,
        byType: itemsByType.reduce((acc, item) => {
          acc[item.type] = item._count
          return acc
        }, {} as Record<string, number>),
        byPrefecture: itemsByPrefecture,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
