import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { billingPeriodFor } from '@/lib/billing-period'
import { aggregateUsage, applyUsageLimits } from '@/lib/billing-usage'

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = session.memberships?.[0]?.organization?.id
  if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 })

  const subscription = await prisma.subscription.findFirst({
    where: { organizationId: orgId },
    orderBy: { createdAt: 'desc' },
  })

  if (!subscription) {
    return NextResponse.json({ usage: [] })
  }

  // UTC month boundaries: the previous local-time version shifted with the
  // server timezone and silently dropped the final day of the month.
  const period = billingPeriodFor(new Date())

  const usage = await prisma.usageRecord.findMany({
    where: {
      organizationId: orgId,
      subscriptionId: subscription.id,
      timestamp: { gte: period.start, lte: period.end },
    },
    orderBy: { timestamp: 'desc' },
  })

  const result = applyUsageLimits(aggregateUsage(usage))

  return NextResponse.json({ usage: result })
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = session.memberships?.[0]?.organization?.id
  if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 })

  const { metric, quantity } = await request.json()
  if (!metric || typeof quantity !== 'number') {
    return NextResponse.json({ error: 'Invalid metric or quantity' }, { status: 400 })
  }

  const subscription = await prisma.subscription.findFirst({
    where: { organizationId: orgId },
    orderBy: { createdAt: 'desc' },
  })

  if (!subscription) {
    return NextResponse.json({ error: 'No active subscription' }, { status: 400 })
  }

  const usageRecord = await prisma.usageRecord.create({
    data: {
      organizationId: orgId,
      subscriptionId: subscription.id,
      metric,
      quantity,
    },
  })

  return NextResponse.json({ usageRecord })
}
