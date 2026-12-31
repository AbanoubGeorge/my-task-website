import { useEffect, useRef, useState, useCallback } from 'react'
import io, { Socket } from 'socket.io-client'
import type { Socket } from 'socket.io-client'

export const useWebSocket = (enabled: boolean) => {
  const [isConnected, setIsConnected] = useState(false)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!enabled) return

    let cancelled = false

    const connect = async () => {
      try {
        const res = await fetch('/api/socket-token')
        if (!res.ok) {
          console.error('Failed to get socket token')
          return
        }
        const { token } = await res.json()
        if (cancelled) return

        socketRef.current = io({
          path: '/socket.io/',
          auth: { token },
        })

        socketRef.current.on('connect', () => {
          console.log('WebSocket connected')
          setIsConnected(true)
        })

        socketRef.current.on('disconnect', () => {
          console.log('WebSocket disconnected')
          setIsConnected(false)
        })

        socketRef.current.on('connect_error', (error: Error) => {
          console.error('WebSocket connection error:', error)
          setIsConnected(false)
        })
      } catch (err) {
        console.error('Socket setup failed:', err)
      }
    }

    connect()

    return () => {
      cancelled = true
      socketRef.current?.disconnect()
    }
  }, [enabled])

  const emit = useCallback((event: string, data: any) => {
    socketRef.current?.emit(event, data)
  }, [])

  const on = useCallback((event: string, callback: (data: any) => void) => {
    socketRef.current?.on(event, callback)
  }, [])

  const off = useCallback((event: string, callback?: (data: any) => void) => {
    socketRef.current?.off(event, callback)
  }, [])

  return { isConnected, emit, on, off }
}