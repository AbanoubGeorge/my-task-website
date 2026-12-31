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

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    const daysInMonth = endOfMonth.getDate()

    // Get all habits for the user
    const habits = await prisma.habit.findMany({
      where: { userId: session.user.id },
      include: {
        logs: {
          where: {
            date: {
              gte: startOfMonth,
              lte: endOfMonth,
            },
          },
        },
      },
    })

    // Calculate total possible completions (habits × days in month)
    const totalPossible = habits.length * daysInMonth
    
    // Calculate actual completions
    let totalCompleted = 0
    habits.forEach(habit => {
      totalCompleted += habit.logs.filter(log => log.completed).length
    })

    // Calculate success rate
    const successRate = totalPossible > 0 ? (totalCompleted / totalPossible) * 100 : 0

    // Get last 3 days of no progress (days with 0 completions)
    let noProgressDays = 0
    let last3DaysNoProgress = 0
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(now.getFullYear(), now.getMonth(), day)
      const dayCompletions = habits.reduce((sum, habit) => {
        const log = habit.logs.find(l => l.date.toDateString() === date.toDateString())
        return sum + (log?.completed ? 1 : 0)
      }, 0)
      
      if (dayCompletions === 0) {
        noProgressDays++
        if (day > daysInMonth - 3) {
          last3DaysNoProgress++
        }
      }
    }

    // Calculate monthly progress (based on actual completions vs target)
    const monthlyProgress = (totalCompleted / (habits.length * daysInMonth)) * 100

    return NextResponse.json({
      successRate: Math.round(successRate),
      totalCompleted,
      totalPossible,
      monthlyProgress: Math.round(monthlyProgress),
      noProgressDays,
      last3DaysNoProgress,
      daysInMonth,
      totalHabits: habits.length,
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}