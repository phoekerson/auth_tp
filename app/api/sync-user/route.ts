import { auth, currentUser } from '@clerk/nextjs/server'
import { prisma } from '../../../lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const { userId } = await auth()

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await currentUser()

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const existingUser = await prisma.user.findUnique({
      where: { clerkId: userId },
    })

    if (existingUser) {
      return NextResponse.json({ message: 'User already exists', user: existingUser })
    }

    const email = user.emailAddresses[0]?.emailAddress || ''

    if (!email) {
      return NextResponse.json({ error: 'No email address found' }, { status: 400 })
    }

    const newUser = await prisma.user.create({
      data: {
        clerkId: userId,
        email: email,
        firstName: user.firstName || null,
        lastName: user.lastName || null,
        imageUrl: user.imageUrl || null,
      },
    })

    return NextResponse.json({ message: 'User created successfully', user: newUser })
  } catch (error: any) {
    console.error('Error syncing user:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json({ message: 'User already exists' })
    }
    
    return NextResponse.json(
      { error: `Error syncing user: ${error.message}` },
      { status: 500 }
    )
  }
}

