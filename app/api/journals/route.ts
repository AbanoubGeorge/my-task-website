import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const journals = await prisma.journal.findMany({
      where: { userId: session.user.id },
      orderBy: { date: 'desc' },
    })

    return NextResponse.json(journals)
  } catch (error) {
    console.error('Error fetching journals:', error)
    return NextResponse.json({ error: 'Failed to fetch journals' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { title, content, mood } = await request.json()

    const journal = await prisma.journal.create({
      data: {
        title: title || 'Journal Entry',
        content: content || '',
        mood: mood || 'neutral',
        userId: session.user.id,
      },
    })

    return NextResponse.json(journal, { status: 201 })
  } catch (error) {
    console.error('Error creating journal:', error)
    return NextResponse.json({ error: 'Failed to create journal' }, { status: 500 })
  }
}