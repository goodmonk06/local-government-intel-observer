import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-response'

// GET /api/intel/:id - Get a single intel item
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const item = await prisma.intelItem.findUnique({
      where: { id: params.id },
      include: {
        rawPage: {
          include: {
            source: true,
          },
        },
      },
    })

    if (!item) {
      return errorResponse('Intel item not found', 404, 'NOT_FOUND')
    }

    return successResponse(item)
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/intel/:id - Update intel item (e.g., update score)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()

    // Only allow updating score and tags for now
    const updateData: any = {}
    if (body.score !== undefined) updateData.score = body.score
    if (body.tags !== undefined) updateData.tags = body.tags

    const item = await prisma.intelItem.update({
      where: { id: params.id },
      data: updateData,
    })

    return successResponse(item)
  } catch (error) {
    return handleApiError(error)
  }
}
