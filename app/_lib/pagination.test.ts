import { test, expect } from 'vitest'
import { parsePagination, buildPaginationMeta, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from './pagination'

function params(query = ''): URLSearchParams {
  return new URLSearchParams(query)
}

test('parsePagination applies defaults when params are absent', () => {
  expect(parsePagination(params())).toEqual({ page: 1, pageSize: DEFAULT_PAGE_SIZE })
})

test('parsePagination reads explicit page and pageSize', () => {
  expect(parsePagination(params('page=3&pageSize=50'))).toEqual({ page: 3, pageSize: 50 })
})

test('parsePagination caps pageSize at MAX_PAGE_SIZE', () => {
  expect(parsePagination(params('pageSize=5000')).pageSize).toBe(MAX_PAGE_SIZE)
})

test('parsePagination falls back to defaults for non-numeric input', () => {
  expect(parsePagination(params('page=abc&pageSize=xyz'))).toEqual({
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  })
})

test('parsePagination rejects zero and negative page numbers', () => {
  expect(parsePagination(params('page=0')).page).toBe(1)
  expect(parsePagination(params('page=-7')).page).toBe(1)
})

test('parsePagination rejects a zero pageSize', () => {
  expect(parsePagination(params('pageSize=0')).pageSize).toBe(DEFAULT_PAGE_SIZE)
})

test('parsePagination truncates a fractional page to an integer', () => {
  expect(parsePagination(params('page=2.9')).page).toBe(2)
})

test('buildPaginationMeta computes totalPages by rounding up', () => {
  expect(buildPaginationMeta({ page: 1, pageSize: 20 }, 45).totalPages).toBe(3)
})

test('buildPaginationMeta reports zero pages for an empty collection', () => {
  expect(buildPaginationMeta({ page: 1, pageSize: 20 }, 0).totalPages).toBe(0)
})

test('buildPaginationMeta reports one page for an exact-fit collection', () => {
  expect(buildPaginationMeta({ page: 1, pageSize: 20 }, 20).totalPages).toBe(1)
})

test('buildPaginationMeta echoes back the requested paging window', () => {
  const meta = buildPaginationMeta({ page: 4, pageSize: 10 }, 95)

  expect(meta.page).toBe(4)
  expect(meta.pageSize).toBe(10)
  expect(meta.totalItems).toBe(95)
  expect(meta.totalPages).toBe(10)
})
