import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { Prisma } from '@prisma/client'

export interface ApiSuccessResponse<T = any> {
  success: true
  data: T
}

export interface ApiErrorResponse {
  success: false
  error: {
    message: string
    code?: string
    details?: any
  }
}

export type ApiResponse<T = any> = ApiSuccessResponse<T> | ApiErrorResponse

export function successResponse<T>(data: T, status: number = 200): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status }
  )
}

export function errorResponse(
  message: string,
  status: number = 500,
  code?: string,
  details?: any
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        message,
        code,
        details,
      },
    },
    { status }
  )
}

export function handleApiError(error: unknown): NextResponse<ApiErrorResponse> {
  console.error('API Error:', error)

  // Zod validation errors
  if (error instanceof ZodError) {
    return errorResponse(
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      error.errors
    )
  }

  // Prisma errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation
    if (error.code === 'P2002') {
      return errorResponse(
        'A record with this unique field already exists',
        409,
        'DUPLICATE_ERROR',
        { field: error.meta?.target }
      )
    }

    // Foreign key constraint violation
    if (error.code === 'P2003') {
      return errorResponse(
        'Referenced record does not exist',
        400,
        'FOREIGN_KEY_ERROR',
        { field: error.meta?.field_name }
      )
    }

    // Record not found
    if (error.code === 'P2025') {
      return errorResponse(
        'Record not found',
        404,
        'NOT_FOUND'
      )
    }
  }

  // Generic error
  if (error instanceof Error) {
    return errorResponse(error.message, 500, 'INTERNAL_ERROR')
  }

  return errorResponse('An unknown error occurred', 500, 'UNKNOWN_ERROR')
}
