import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createSourceSiteSchema } from '@/lib/validation'
import { successResponse, handleApiError } from '@/lib/api-response'

// GET /api/sources - List all source sites
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const prefecture = searchParams.get('prefecture')
    const type = searchParams.get('type')
    const isActive = searchParams.get('isActive')

    const where: any = {}
    if (prefecture) where.prefecture = prefecture
    if (type) where.type = type
    if (isActive !== null) where.isActive = isActive === 'true'

    const sources = await prisma.sourceSite.findMany({
      where,
      include: {
        _count: {
          select: {
            rawPages: true,
          },
        },
      },
      orderBy: [{ prefecture: 'asc' }, { name: 'asc' }],
    })

    return successResponse(sources)
  } catch (error) {
    return handleApiError(error)
  }
}

// POST /api/sources - Create a new source site
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createSourceSiteSchema.parse(body)

    const source = await prisma.sourceSite.create({
      data: validatedData,
    })

    return successResponse(source, 201)
  } catch (error) {
    return handleApiError(error)
  }
}
