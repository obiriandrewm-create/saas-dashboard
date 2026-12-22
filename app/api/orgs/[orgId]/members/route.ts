import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { generateInvitationToken, hashInvitationToken } from '@/lib/crypto'
import { sendInvitationEmail } from '@/lib/email'
import { authorizeMembership, PRIVILEGED_ROLES } from '@/lib/authz'
import { buildPaginationMeta, parsePagination } from '@/lib/pagination'
import { inviteSchema, normalizeEmail } from '@/lib/validation'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orgId: string }> }
) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { orgId } = await params
  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId: orgId, userId: session.user.id } },
  })
  // Any active member may list the roster; suspended memberships never authorize.
  if (authorizeMembership(membership) !== 'ok') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { page, pageSize } = parsePagination(new URL(request.url).searchParams)

  const [members, total] = await Promise.all([
    prisma.organizationMember.findMany({
      where: { organizationId: orgId },
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.organizationMember.count({ where: { organizationId: orgId } }),
  ])

  return NextResponse.json({
    data: members,
    pagination: buildPaginationMeta({ page, pageSize }, total),
  })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orgId: string }> }
) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { orgId } = await params
  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId: orgId, userId: session.user.id } },
  })
  // Inviting requires an active OWNER/ADMIN — a suspended admin is rejected.
  if (authorizeMembership(membership, { roles: PRIVILEGED_ROLES }) !== 'ok') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const parsed = inviteSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid email or role' }, { status: 400 })
  }

  const email = normalizeEmail(parsed.data.email)
  const role = parsed.data.role ?? 'MEMBER'

  const existingMember = await prisma.organizationMember.findFirst({
    where: { organizationId: orgId, user: { email } },
  })
  if (existingMember) {
    return NextResponse.json({ error: 'User already a member' }, { status: 409 })
  }

  const existingInvite = await prisma.invitation.findFirst({
    where: { organizationId: orgId, email, acceptedAt: null },
  })
  if (existingInvite) {
    return NextResponse.json({ error: 'Invitation already pending' }, { status: 409 })
  }

  const token = generateInvitationToken()
  const tokenHash = hashInvitationToken(token)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  const invitation = await prisma.invitation.create({
    data: {
      organizationId: orgId,
      email,
      role,
      token: tokenHash,
      invitedBy: session.user.id,
      expiresAt,
    },
  })

  // Send invitation email
  const org = await prisma.organization.findUnique({ where: { id: orgId } })
  await sendInvitationEmail(email, org?.name || 'Organization', token)

  return NextResponse.json({
    invitation: { id: invitation.id, email, role: invitation.role, expiresAt },
  })
}
