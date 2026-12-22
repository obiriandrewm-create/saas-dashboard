import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { authorizeMembership, PRIVILEGED_ROLES } from '@/lib/authz'
import { buildPaginationMeta, parsePagination } from '@/lib/pagination'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = session.memberships?.[0]?.organization?.id
  if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 })

  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId: orgId, userId: session.user.id } },
  })
  // Audit logs are privileged: active OWNER/ADMIN only.
  if (authorizeMembership(membership, { roles: PRIVILEGED_ROLES }) !== 'ok') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const { page, pageSize } = parsePagination(searchParams)
  const action = searchParams.get('action')
  const severity = searchParams.get('severity')
  const userId = searchParams.get('userId')
  const resourceType = searchParams.get('resourceType')
  const dateFrom = searchParams.get('dateFrom')
  const dateTo = searchParams.get('dateTo')

  const where: any = { organizationId: orgId }
  if (action) where.action = action
  if (severity) where.severity = severity
  if (userId) where.userId = userId
  if (resourceType) where.resourceType = resourceType
  if (dateFrom || dateTo) {
    where.createdAt = {}
    if (dateFrom) where.createdAt.gte = new Date(dateFrom)
    if (dateTo) where.createdAt.lte = new Date(dateTo)
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.auditLog.count({ where }),
  ])

  return NextResponse.json({
    data: logs,
    pagination: buildPaginationMeta({ page, pageSize }, total),
  })
}
