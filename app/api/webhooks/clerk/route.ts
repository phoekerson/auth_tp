import { Webhook } from 'svix'
import { headers } from 'next/headers'
import { WebhookEvent } from '@clerk/nextjs/server'
import { prisma } from '../../../../lib/prisma'

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET

  if (!WEBHOOK_SECRET) {
    console.error('WEBHOOK_SECRET is not set in environment variables')
    return new Response('WEBHOOK_SECRET is not set', { status: 500 })
  }

  const headerPayload = await headers()
  const svix_id = headerPayload.get('svix-id')
  const svix_timestamp = headerPayload.get('svix-timestamp')
  const svix_signature = headerPayload.get('svix-signature')

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Error occurred -- no svix headers', {
      status: 400,
    })
  }

  const payload = await req.json()
  const body = JSON.stringify(payload)

  const wh = new Webhook(WEBHOOK_SECRET)

  let evt: WebhookEvent

  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent
  } catch (err) {
    console.error('Error verifying webhook:', err)
    return new Response('Error occurred', {
      status: 400,
    })
  }

  const eventType = evt.type

  if (eventType === 'user.created') {
    try {
      const { id, email_addresses, first_name, last_name, image_url } = evt.data

      const email = email_addresses && email_addresses.length > 0 
        ? email_addresses[0].email_address 
        : ''

      if (!email) {
        return new Response('No email address found', { status: 400 })
      }

      await prisma.user.create({
        data: {
          clerkId: id,
          email: email,
          firstName: first_name || null,
          lastName: last_name || null,
          imageUrl: image_url || null,
        },
      })

      return new Response('User created successfully', { status: 200 })
    } catch (error: any) {
      console.error('Error creating user:', error)
      
      if (error.code === 'P2002') {
        return new Response('User already exists', { status: 200 })
      }
      
      return new Response(`Error creating user: ${error.message}`, { status: 500 })
    }
  }

  return new Response('Event type not handled', { status: 200 })
}

