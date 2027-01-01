// Shared pagination parsing, extracted from the org members route so the
// clamping rules can be tested directly.

export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

export interface PaginationParams {
  page: number
  pageSize: number
}

export interface PaginationMeta extends PaginationParams {
  totalItems: number
  totalPages: number
}

/**
 * Parse `page` / `pageSize` query params into safe bounds.
 * Non-numeric or < 1 values fall back to defaults; pageSize is capped at MAX_PAGE_SIZE.
 */
export function parsePagination(searchParams: URLSearchParams): PaginationParams {
  const rawPage = parseInt(searchParams.get('page') ?? '', 10)
  const rawPageSize = parseInt(searchParams.get('pageSize') ?? '', 10)

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1
  const pageSize = Number.isFinite(rawPageSize) && rawPageSize > 0 ? Math.min(rawPageSize, MAX_PAGE_SIZE) : DEFAULT_PAGE_SIZE

  return { page, pageSize }
}

export function buildPaginationMeta({ page, pageSize }: PaginationParams, totalItems: number): PaginationMeta {
  return {
    page,
    pageSize,
    totalItems,
    totalPages: Math.ceil(totalItems / pageSize),
  }
}
