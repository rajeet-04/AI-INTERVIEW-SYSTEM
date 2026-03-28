import { useState, useRef, useCallback, useEffect } from "react"

/**
 * Audio Playback Hook
 * 
 * Handles TTS audio playback with streaming and interruption support.
 * 
 * Features:
 * - Stream audio from backend
 * - Play with low latency
 * - Handle interruptions (user starts speaking)
 * - Queue management for multiple messages
 */
export default function useAudioPlayback({ 
  onPlaybackStart,
  onPlaybackEnd,
  onError 
}) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentText, setCurrentText] = useState("")
  
  const audioContextRef = useRef(null)
  const sourceRef = useRef(null)
  const audioQueueRef = useRef([])
  const isPlayingRef = useRef(false)

  /**
   * Play audio from base64 data
   */
  const playAudio = useCallback(async (audioBase64) => {
    try {
      // Create audio context if needed
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext()
      }
      
      const ctx = audioContextRef.current
      
      // Resume if suspended
      if (ctx.state === "suspended") {
        await ctx.resume()
      }
      
      // Decode base64 audio
      const binaryString = atob(audioBase64)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      
      // Decode audio data
      const audioBuffer = await ctx.decodeAudioData(bytes.buffer)
      
      // Create source and play
      const source = ctx.createBufferSource()
      source.buffer = audioBuffer
      source.connect(ctx.destination)
      sourceRef.current = source
      
      setIsPlaying(true)
      onPlaybackStart?.()
      
      return new Promise((resolve) => {
        source.onended = () => {
          setIsPlaying(false)
          onPlaybackEnd?.()
          resolve()
        }
        source.start(0)
      })
    } catch (err) {
      console.error("Audio playback error:", err)
      onError?.(err.message || "Failed to play audio")
      setIsPlaying(false)
    }
  }, [onPlaybackStart, onPlaybackEnd, onError])

  /**
   * Fetch and play TTS audio for text
   */
  const speak = useCallback(async (text) => {
    if (!text) return
    
    setCurrentText(text)
    
    try {
      const response = await fetch("http://127.0.0.1:8000/voice-interview/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ text })
      })
      
      if (!response.ok) {
        throw new Error("TTS request failed")
      }
      
      const data = await response.json()
      
      if (data.audio) {
        await playAudio(data.audio)
      }
      
      setCurrentText("")
    } catch (err) {
      console.error("TTS error:", err)
      onError?.(err.message || "Failed to generate speech")
      setCurrentText("")
    }
  }, [playAudio, onError])

  /**
   * Stop current playback
   */
  const stop = useCallback(() => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop()
      } catch (e) {
        // Ignore if already stopped
      }
      sourceRef.current = null
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    
    setIsPlaying(false)
    setCurrentText("")
    audioQueueRef.current = []
  }, [])

  /**
   * Play audio via WebSocket streaming
   */
  const speakStream = useCallback((sessionId) => {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://localhost:8000/ws/tts/${sessionId}`)
      
      ws.onopen = () => {
        setIsPlaying(true)
        onPlaybackStart?.()
        
        // Send speak request
        ws.send(JSON.stringify({
          type: "speak",
          text: currentText
        }))
      }
      
      ws.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data)
          
          if (data.type === "audio" && data.data) {
            // Create audio context if needed
            if (!audioContextRef.current) {
              audioContextRef.current = new AudioContext()
            }
            
            const ctx = audioContextRef.current
            if (ctx.state === "suspended") {
              await ctx.resume()
            }
            
            // Decode and play
            const binaryString = atob(data.data)
            const bytes = new Uint8Array(binaryString.length)
            for (let i = 0; i < binaryString.length; i++) {
              bytes[i] = binaryString.charCodeAt(i)
            }
            
            const audioBuffer = await ctx.decodeAudioData(bytes.buffer)
            
            const source = ctx.createBufferSource()
            source.buffer = audioBuffer
            source.connect(ctx.destination)
            source.start(0)
            
            source.onended = () => {
              if (data.is_final) {
                setIsPlaying(false)
                onPlaybackEnd?.()
                ws.close()
                resolve()
              }
            }
          } else if (data.type === "done") {
            // All audio sent
          }
        } catch (err) {
          console.error("Stream playback error:", err)
        }
      }
      
      ws.onerror = (error) => {
        console.error("WebSocket error:", error)
        onError?.("Audio streaming failed")
        setIsPlaying(false)
        reject(error)
      }
      
      ws.onclose = () => {
        setIsPlaying(false)
      }
    })
  }, [currentText, onPlaybackStart, onPlaybackEnd, onError])

  /**
   * Interrupt playback (e.g., when user starts speaking)
   */
  const interrupt = useCallback(() => {
    stop()
  }, [stop])

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stop()
    }
  }, [stop])

  return {
    isPlaying,
    currentText,
    speak,
    speakStream,
    stop,
    interrupt
  }
}
