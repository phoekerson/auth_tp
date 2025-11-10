'use client'

import { useEffect } from 'react'
import { useUser } from '@clerk/nextjs'

export function SyncUser() {
  const { isSignedIn, user } = useUser()

  useEffect(() => {
    if (isSignedIn && user) {
      fetch('/api/sync-user')
        .then(res => res.json())
        .then(data => {
          if (data.error) {
            console.error('Error syncing user:', data.error)
          }
        })
        .catch(err => {
          console.error('Error syncing user:', err)
        })
    }
  }, [isSignedIn, user])

  return null
}

