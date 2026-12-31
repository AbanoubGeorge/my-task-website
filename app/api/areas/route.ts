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

    const areas = await prisma.area.findMany({
      where: { userId: session.user.id },
      include: {
        projects: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(areas)
  } catch (error) {
    console.error('Error fetching areas:', error)
    return NextResponse.json({ error: 'Failed to fetch areas' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, description, icon, color } = await request.json()

    if (!name || name.trim() === '') {
      return NextResponse.json({ error: 'Area name is required' }, { status: 400 })
    }

    const area = await prisma.area.create({
      data: {
        name,
        description: description || '',
        icon: icon || 'Folder',
        color: color || '#3B82F6',
        userId: session.user.id,
      },
    })

    return NextResponse.json(area, { status: 201 })
  } catch (error) {
    console.error('Error creating area:', error)
    return NextResponse.json({ error: 'Failed to create area' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const { name, description, icon, color } = await request.json()

    if (!id) {
      return NextResponse.json({ error: 'Area ID required' }, { status: 400 })
    }

    const existingArea = await prisma.area.findFirst({
      where: { id, userId: session.user.id },
    })

    if (!existingArea) {
      return NextResponse.json({ error: 'Area not found' }, { status: 404 })
    }

    const updatedArea = await prisma.area.update({
      where: { id },
      data: { name, description, icon, color },
    })

    return NextResponse.json(updatedArea)
  } catch (error) {
    console.error('Error updating area:', error)
    return NextResponse.json({ error: 'Failed to update area' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Area ID required' }, { status: 400 })
    }

    const existingArea = await prisma.area.findFirst({
      where: { id, userId: session.user.id },
    })

    if (!existingArea) {
      return NextResponse.json({ error: 'Area not found' }, { status: 404 })
    }

    await prisma.area.delete({ where: { id } })

    return NextResponse.json({ message: 'Area deleted successfully' })
  } catch (error) {
    console.error('Error deleting area:', error)
    return NextResponse.json({ error: 'Failed to delete area' }, { status: 500 })
  }
}