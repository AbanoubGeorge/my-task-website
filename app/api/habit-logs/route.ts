import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST - Toggle habit completion for a specific date
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { habitId, date, completed } = await request.json()

    if (!habitId || !date) {
      return NextResponse.json({ error: 'Habit ID and date required' }, { status: 400 })
    }

    const existingLog = await prisma.habitLog.findUnique({
      where: {
        habitId_date: {
          habitId,
          date: new Date(date),
        },
      },
    })

    let log
    if (existingLog) {
      log = await prisma.habitLog.update({
        where: { id: existingLog.id },
        data: { completed },
      })
    } else {
      log = await prisma.habitLog.create({
        data: {
          habitId,
          date: new Date(date),
          completed,
          userId: session.user.id,
        },
      })
    }

    return NextResponse.json(log)
  } catch (error) {
    console.error('Error updating habit log:', error)
    return NextResponse.json({ error: 'Failed to update habit log' }, { status: 500 })
  }
}