import { describe, it, expect } from 'vitest'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-response'
import { ZodError } from 'zod'
import { Prisma } from '@prisma/client'

describe('API Response Utilities', () => {
  describe('successResponse', () => {
    it('should create a success response', async () => {
      const data = { id: '123', name: 'Test' }
      const response = successResponse(data)

      const json = await response.json()
      expect(json).toEqual({
        success: true,
        data,
      })
      expect(response.status).toBe(200)
    })

    it('should accept custom status code', async () => {
      const data = { id: '123' }
      const response = successResponse(data, 201)

      expect(response.status).toBe(201)
    })
  })

  describe('errorResponse', () => {
    it('should create an error response', async () => {
      const response = errorResponse('Something went wrong', 500)

      const json = await response.json()
      expect(json).toEqual({
        success: false,
        error: {
          message: 'Something went wrong',
          code: undefined,
          details: undefined,
        },
      })
      expect(response.status).toBe(500)
    })

    it('should include code and details', async () => {
      const response = errorResponse(
        'Validation failed',
        400,
        'VALIDATION_ERROR',
        { field: 'email' }
      )

      const json = await response.json()
      expect(json.error.code).toBe('VALIDATION_ERROR')
      expect(json.error.details).toEqual({ field: 'email' })
    })
  })

  describe('handleApiError', () => {
    it('should handle ZodError', async () => {
      const zodError = new ZodError([
        {
          code: 'invalid_type',
          expected: 'string',
          received: 'number',
          path: ['name'],
          message: 'Expected string, received number',
        },
      ])

      const response = handleApiError(zodError)
      const json = await response.json()

      expect(response.status).toBe(400)
      expect(json.error.code).toBe('VALIDATION_ERROR')
      expect(json.error.message).toBe('Validation failed')
    })

    it('should handle Prisma unique constraint error', async () => {
      const prismaError = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        {
          code: 'P2002',
          clientVersion: '5.0.0',
          meta: { target: ['url'] },
        }
      )

      const response = handleApiError(prismaError)
      const json = await response.json()

      expect(response.status).toBe(409)
      expect(json.error.code).toBe('DUPLICATE_ERROR')
    })

    it('should handle Prisma not found error', async () => {
      const prismaError = new Prisma.PrismaClientKnownRequestError(
        'Record not found',
        {
          code: 'P2025',
          clientVersion: '5.0.0',
        }
      )

      const response = handleApiError(prismaError)
      const json = await response.json()

      expect(response.status).toBe(404)
      expect(json.error.code).toBe('NOT_FOUND')
    })

    it('should handle generic Error', async () => {
      const error = new Error('Generic error')

      const response = handleApiError(error)
      const json = await response.json()

      expect(response.status).toBe(500)
      expect(json.error.message).toBe('Generic error')
    })
  })
})
