import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { NexorState, LogEntry } from '../types';
import { GEMINI_MODEL, SYSTEM_INSTRUCTION, VOICE_NAME, SAMPLE_RATE_INPUT, SAMPLE_RATE_OUTPUT } from '../constants';
import { createAudioBlob, base64ToUint8Array, decodeAudioData } from '../utils/audioUtils';

interface UseNexorLiveReturn {
  isConnected: boolean;
  nexorState: NexorState;
  connect: () => Promise<void>;
  disconnect: () => void;
  logs: LogEntry[];
  volume: number; // 0 to 100 representing instantaneous audio level
}

export function useNexorLive(): UseNexorLiveReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [nexorState, setNexorState] = useState<NexorState>(NexorState.DISCONNECTED);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [volume, setVolume] = useState(0);

  // Refs for audio context and processing
  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Session management
  const sessionRef = useRef<Promise<any> | null>(null);
  const mountedRef = useRef(true);

  // Helper to add logs
  const addLog = useCallback((source: LogEntry['source'], message: string) => {
    setLogs(prev => [
      {
        id: Math.random().toString(36).substring(7),
        timestamp: new Date().toLocaleTimeString(),
        source,
        message
      },
      ...prev.slice(0, 49) // Keep last 50 logs
    ]);
  }, []);

  const cleanup = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
    }
    if (inputSourceRef.current) {
      inputSourceRef.current.disconnect();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (inputContextRef.current) {
      inputContextRef.current.close();
    }
    if (outputContextRef.current) {
      outputContextRef.current.close();
    }
    
    // Stop all playing sources
    sourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    sourcesRef.current.clear();

    inputContextRef.current = null;
    outputContextRef.current = null;
    sessionRef.current = null; // We can't explicitly close the session object easily in the SDK yet, but we stop sending data
    
    setIsConnected(false);
    setNexorState(NexorState.DISCONNECTED);
    setVolume(0);
  }, []);

  const connect = async () => {
    if (isConnected) return;
    addLog('SYSTEM', 'Initializing Nexor Neural Link...');

    try {
      // Initialize Audio Contexts
      inputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: SAMPLE_RATE_INPUT });
      outputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: SAMPLE_RATE_OUTPUT });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // Connect to Gemini Live
      const sessionPromise = ai.live.connect({
        model: GEMINI_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_NAME } },
          },
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        },
        callbacks: {
          onopen: () => {
            if (!mountedRef.current) return;
            addLog('SYSTEM', 'Connection Established.');
            setIsConnected(true);
            setNexorState(NexorState.IDLE);
            setupAudioProcessing(stream, sessionPromise);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (!mountedRef.current) return;
            handleServerMessage(message);
          },
          onclose: () => {
            if (!mountedRef.current) return;
            addLog('SYSTEM', 'Connection Closed.');
            cleanup();
          },
          onerror: (err) => {
            if (!mountedRef.current) return;
            addLog('SYSTEM', `Error: ${err}`);
            cleanup();
          }
        }
      });

      sessionRef.current = sessionPromise;

    } catch (error: any) {
      addLog('SYSTEM', `Initialization Failed: ${error.message}`);
      cleanup();
    }
  };

  const setupAudioProcessing = (stream: MediaStream, sessionPromise: Promise<any>) => {
    if (!inputContextRef.current) return;

    const source = inputContextRef.current.createMediaStreamSource(stream);
    inputSourceRef.current = source;
    
    // Using ScriptProcessor for simplicity in this demo environment as per guidelines
    const processor = inputContextRef.current.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      
      // Calculate volume for visualizer
      let sum = 0;
      for (let i = 0; i < inputData.length; i++) {
        sum += inputData[i] * inputData[i];
      }
      const rms = Math.sqrt(sum / inputData.length);
      setVolume(Math.min(100, rms * 400)); // Amplify for visual effect

      // Send to model
      const blob = createAudioBlob(inputData);
      sessionPromise.then(session => {
        session.sendRealtimeInput({ media: blob });
      });
      
      // Basic state switching based on input
      if (rms > 0.02) {
        setNexorState(prev => prev === NexorState.SPEAKING ? prev : NexorState.LISTENING);
      } else {
         setNexorState(prev => {
            if (prev === NexorState.LISTENING) return NexorState.THINKING;
            return prev;
         });
      }
    };

    source.connect(processor);
    processor.connect(inputContextRef.current.destination);
  };

  const handleServerMessage = async (message: LiveServerMessage) => {
    const serverContent = message.serverContent;

    if (serverContent?.modelTurn?.parts?.[0]?.inlineData) {
      // Audio received
      const base64Audio = serverContent.modelTurn.parts[0].inlineData.data;
      if (base64Audio && outputContextRef.current) {
        setNexorState(NexorState.SPEAKING);
        
        try {
          const audioData = base64ToUint8Array(base64Audio);
          const audioBuffer = await decodeAudioData(
            audioData, 
            outputContextRef.current, 
            SAMPLE_RATE_OUTPUT
          );
          
          playAudioBuffer(audioBuffer);
        } catch (err) {
          console.error("Error decoding audio", err);
        }
      }
    }

    if (serverContent?.turnComplete) {
      setNexorState(NexorState.IDLE);
    }

    if (serverContent?.interrupted) {
      addLog('NEXOR', 'Interrupted.');
      // Stop current playback
      sourcesRef.current.forEach(s => s.stop());
      sourcesRef.current.clear();
      nextStartTimeRef.current = 0;
      setNexorState(NexorState.LISTENING);
    }
  };

  const playAudioBuffer = (buffer: AudioBuffer) => {
    if (!outputContextRef.current) return;
    
    // Ensure accurate timing
    const currentTime = outputContextRef.current.currentTime;
    if (nextStartTimeRef.current < currentTime) {
      nextStartTimeRef.current = currentTime;
    }

    const source = outputContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(outputContextRef.current.destination);
    
    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += buffer.duration;
    
    sourcesRef.current.add(source);
    source.onended = () => {
      sourcesRef.current.delete(source);
      if (sourcesRef.current.size === 0) {
        // Fallback to idle if we run out of buffer
        setNexorState(prev => prev === NexorState.SPEAKING ? NexorState.IDLE : prev);
      }
    };
  };

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      cleanup();
    };
  }, [cleanup]);

  return {
    isConnected,
    nexorState,
    connect,
    disconnect: cleanup,
    logs,
    volume
  };
}