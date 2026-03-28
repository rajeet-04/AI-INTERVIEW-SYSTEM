import { useState, useRef, useCallback, useEffect } from "react"

/**
 * Voice Stream Hook
 * 
 * Handles real-time audio capture and streaming to Deepgram STT.
 * Uses AudioContext + AudioWorklet for raw PCM capture.
 * 
 * Features:
 * - Raw PCM capture (16kHz mono) for low latency
 * - WebSocket connection management
 * - Real-time transcription callback
 * - Automatic reconnection
 * - Clean shutdown
 */
export default function useVoiceStream({ 
  onTranscript,
  onError,
  onStatusChange,
  sessionId 
}) {
  const [isStreaming, setIsStreaming] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [latency, setLatency] = useState(0)

  const audioContextRef = useRef(null)
  const audioWorkletRef = useRef(null)
  const websocketRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const reconnectAttemptsRef = useRef(0)
  const lastTranscriptTimeRef = useRef(null)

  // Configuration
  const SAMPLE_RATE = 16000
  const MAX_RECONNECT_ATTEMPTS = 3
  const RECONNECT_DELAY = 1000

  /**
   * Initialize WebSocket connection
   */
  const connectWebSocket = useCallback(() => {
    if (!sessionId) {
      console.error("No session ID provided")
      return
    }

    const wsUrl = `ws://localhost:8000/ws/voice/${sessionId}`
    const ws = new WebSocket(wsUrl)
    websocketRef.current = ws

    ws.onopen = () => {
      console.log("WebSocket connected")
      setIsConnected(true)
      onStatusChange?.("connected")

      // Send start message
      ws.send(JSON.stringify({ type: "start" }))
      setIsStreaming(true)
      onStatusChange?.("streaming")
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)

        if (data.type === "transcript") {
          // Calculate latency
          if (lastTranscriptTimeRef.current) {
            const latencyMs = Date.now() - lastTranscriptTimeRef.current
            setLatency(latencyMs)
          }
          lastTranscriptTimeRef.current = Date.now()

          onTranscript?.({
            text: data.text,
            isFinal: data.is_final,
            confidence: data.confidence || 0
          })
        } else if (data.type === "status") {
          console.log("Status:", data)
          onStatusChange?.(data.state)
        } else if (data.type === "error") {
          console.error("WebSocket error:", data.message)
          onError?.(data.message)
        }
      } catch (err) {
        console.error("Failed to parse WebSocket message:", err)
      }
    }

    ws.onerror = (error) => {
      console.error("WebSocket error:", error)
      onError?.("Connection error")
    }

    ws.onclose = () => {
      console.log("WebSocket closed")
      setIsConnected(false)
      setIsStreaming(false)
      onStatusChange?.("disconnected")

      // Attempt reconnection if not intentionally stopped
      if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttemptsRef.current++
        console.log(`Reconnecting... (${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS})`)
        setTimeout(connectWebSocket, RECONNECT_DELAY)
      }
    }

    return ws
  }, [sessionId, onTranscript, onError, onStatusChange])

  /**
   * Start audio capture using AudioContext + AudioWorklet
   */
  const startCapture = useCallback(async () => {
    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: SAMPLE_RATE,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      })
      mediaStreamRef.current = stream

      // Create AudioContext
      const audioContext = new AudioContext({ sampleRate: SAMPLE_RATE })
      audioContextRef.current = audioContext

      // Create AudioWorklet for PCM capture
      const workletCode = `
        class PCMProcessor extends AudioWorkletProcessor {
          constructor() {
            super()
            this.buffer = []
            this.bufferSize = 2048 // ~128ms at 16kHz
          }

          process(inputs, outputs, parameters) {
            const input = inputs[0]
            if (input && input.length > 0) {
              const channelData = input[0]
              
              // Convert Float32 to Int16 PCM
              for (let i = 0; i < channelData.length; i++) {
                const s = Math.max(-1, Math.min(1, channelData[i]))
                this.buffer.push(s < 0 ? s * 0x8000 : s * 0x7FFF)
                
                if (this.buffer.length >= this.bufferSize) {
                  // Send buffer
                  const pcm = new Int16Array(this.buffer)
                  this.port.postMessage({ 
                    type: 'pcm', 
                    data: pcm.buffer 
                  })
                  this.buffer = []
                }
              }
            }
            return true
          }
        }
        registerProcessor('pcm-processor', PCMProcessor)
      `

      const blob = new Blob([workletCode], { type: "application/javascript" })
      const workletUrl = URL.createObjectURL(blob)

      await audioContext.audioWorklet.addModule(workletUrl)
      URL.revokeObjectURL(workletUrl)

      // Create worklet node
      const source = audioContext.createMediaStreamSource(stream)
      const workletNode = new AudioWorkletNode(audioContext, "pcm-processor")
      audioWorkletRef.current = workletNode

      // Handle PCM data from worklet
      workletNode.port.onmessage = (event) => {
        if (event.data.type === "pcm" && websocketRef.current?.readyState === WebSocket.OPEN) {
          // Convert to base64
          const pcmBuffer = event.data.data
          const base64 = arrayBufferToBase64(pcmBuffer)
          websocketRef.current.send(JSON.stringify({
            type: "audio",
            data: base64
          }))
        }
      }

      source.connect(workletNode)
      // Don't connect to destination - we don't need to hear ourselves

      return true
    } catch (err) {
      console.error("Failed to start audio capture:", err)
      onError?.(err.message || "Failed to access microphone")
      return false
    }
  }, [onError])

  /**
   * Start voice streaming (WebSocket + Audio capture)
   */
  const startStreaming = useCallback(async () => {
    // Reset reconnection attempts
    reconnectAttemptsRef.current = 0

    // Connect WebSocket
    connectWebSocket()

    // Wait for connection then start capture
    const startCaptureAfterConnect = () => {
      if (websocketRef.current?.readyState === WebSocket.OPEN) {
        startCapture()
      } else {
        setTimeout(startCaptureAfterConnect, 100)
      }
    }

    startCaptureAfterConnect()
  }, [connectWebSocket, startCapture])

  /**
   * Stop voice streaming
   */
  const stopStreaming = useCallback(() => {
    // Stop audio capture
    if (audioWorkletRef.current) {
      audioWorkletRef.current.port.close()
      audioWorkletRef.current.disconnect()
      audioWorkletRef.current = null
    }

    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop())
      mediaStreamRef.current = null
    }

    // Close WebSocket
    if (websocketRef.current) {
      websocketRef.current.send(JSON.stringify({ type: "stop" }))
      websocketRef.current.close()
      websocketRef.current = null
    }

    setIsStreaming(false)
    setIsConnected(false)
    onStatusChange?.("stopped")
  }, [onStatusChange])

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopStreaming()
    }
  }, [stopStreaming])

  return {
    isStreaming,
    isConnected,
    latency,
    startStreaming,
    stopStreaming
  }
}

/**
 * Convert ArrayBuffer to base64 string
 */
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}
