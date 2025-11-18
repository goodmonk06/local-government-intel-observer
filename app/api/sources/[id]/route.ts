import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { updateSourceSiteSchema } from '@/lib/validation'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-response'

// GET /api/sources/:id - Get a single source site
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const source = await prisma.sourceSite.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            rawPages: true,
          },
        },
      },
    })

    if (!source) {
      return errorResponse('Source site not found', 404, 'NOT_FOUND')
    }

    return successResponse(source)
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/sources/:id - Update a source site
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const validatedData = updateSourceSiteSchema.parse(body)

    const source = await prisma.sourceSite.update({
      where: { id: params.id },
      data: validatedData,
    })

    return successResponse(source)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/sources/:id - Delete a source site
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.sourceSite.delete({
      where: { id: params.id },
    })

    return successResponse({ message: 'Source site deleted successfully' })
  } catch (error) {
    return handleApiError(error)
  }
}
