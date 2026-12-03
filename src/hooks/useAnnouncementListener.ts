"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AnnounceApiResponse, LanguageCode, RecentAnnouncement } from "@/lib/types";

export const LISTENER_THRESHOLDS = {
  NOISE_FLOOR_ALPHA: 0.05,
  MIN_NOISE_FLOOR: 0.008,
  SPEECH_MULTIPLIER: 2.6,
  SPEECH_OFFSET: 0.015,
  SILENCE_DURATION_MS: 900,
  MAX_CLIP_DURATION_MS: 15_000,
  MIN_CLIP_DURATION_MS: 700,
  UPLOAD_TIMEOUT_MS: 20_000,
  POLL_INTERVAL_MS: 50,
} as const;

interface QueuedClip {
  blob: Blob;
  mimeType: string;
}

interface UseAnnouncementListenerOptions {
  targetLanguage: LanguageCode;
  fromStation: string;
  toStation: string;
  getRecentAnnouncements: () => RecentAnnouncement[];
  onSpeechDetected: () => void;
  onResult: (response: AnnounceApiResponse) => void;
  onConnectionError: () => void;
  onConnectionRecovered: () => void;
  online: boolean;
}

function chooseSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return "";
}

function computeRms(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const sample = samples[i] ?? 0;
    sum += sample * sample;
  }
  return Math.sqrt(sum / Math.max(1, samples.length));
}

export function useAnnouncementListener(options: UseAnnouncementListenerOptions) {
  const [isListening, setIsListening] = useState(false);
  const [speechInProgress, setSpeechInProgress] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const clipStartedAtRef = useRef<number>(0);
  const lastSpeechAtRef = useRef<number>(0);
  const noiseFloorRef = useRef<number>(LISTENER_THRESHOLDS.MIN_NOISE_FLOOR);
  const isRecordingClipRef = useRef(false);
  const activeListeningRef = useRef(false);

  const queueRef = useRef<QueuedClip[]>([]);
  const processingQueueRef = useRef(false);

  const processQueue = useCallback(async () => {
    if (processingQueueRef.current) return;
    processingQueueRef.current = true;
    setIsUploading(true);

    while (queueRef.current.length > 0) {
      const next = queueRef.current.shift();
      if (!next) continue;

      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        LISTENER_THRESHOLDS.UPLOAD_TIMEOUT_MS,
      );

      try {
        const currentOpts = optionsRef.current;
        const formData = new FormData();
        formData.append("audio", next.blob, "announcement.webm");
        formData.append("mimeType", next.mimeType || next.blob.type || "audio/webm");
        formData.append("targetLanguage", currentOpts.targetLanguage);
        formData.append("fromStation", currentOpts.fromStation);
        formData.append("toStation", currentOpts.toStation);
        formData.append("recent", JSON.stringify(currentOpts.getRecentAnnouncements()));

        const res = await fetch("/api/announce", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!res.ok) {
          currentOpts.onConnectionError();
          continue;
        }

        const data = (await res.json()) as AnnounceApiResponse;
        currentOpts.onConnectionRecovered();
        currentOpts.onResult(data);
      } catch {
        clearTimeout(timeoutId);
        optionsRef.current.onConnectionError();
      }
    }

    processingQueueRef.current = false;
    setIsUploading(false);
  }, []);

  const enqueueClip = useCallback(
    (blob: Blob, mimeType: string) => {
      if (!optionsRef.current.online) {
        optionsRef.current.onConnectionError();
        return;
      }
      queueRef.current.push({ blob, mimeType });
      void processQueue();
    },
    [processQueue],
  );

  const finalizeActiveClip = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    isRecordingClipRef.current = false;
    setSpeechInProgress(false);
    try {
      recorder.stop();
    } catch {
      // Ignore already-stopped MediaRecorder.
    }
  }, []);

  const startClipRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || isRecordingClipRef.current) return;

    const mimeType = chooseSupportedMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch {
      return;
    }

    chunksRef.current = [];
    clipStartedAtRef.current = Date.now();
    lastSpeechAtRef.current = clipStartedAtRef.current;
    isRecordingClipRef.current = true;
    recorderRef.current = recorder;

    setSpeechInProgress(true);
    optionsRef.current.onSpeechDetected();

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const durationMs = Date.now() - clipStartedAtRef.current;
      const recordedMime = recorder.mimeType || mimeType || "audio/webm";
      const chunks = chunksRef.current;
      chunksRef.current = [];
      isRecordingClipRef.current = false;
      setSpeechInProgress(false);

      if (durationMs < LISTENER_THRESHOLDS.MIN_CLIP_DURATION_MS || chunks.length === 0) {
        return;
      }

      const blob = new Blob(chunks, { type: recordedMime });
      enqueueClip(blob, recordedMime);
    };

    recorder.start(250);
  }, [enqueueClip]);

  const stopListening = useCallback(() => {
    activeListeningRef.current = false;
    setIsListening(false);
    setSpeechInProgress(false);

    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop errors.
      }
    }
    recorderRef.current = null;
    isRecordingClipRef.current = false;

    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    analyserRef.current = null;

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const startListening = useCallback(async () => {
    if (activeListeningRef.current) return;
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicPermissionDenied(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      setMicPermissionDenied(false);
      streamRef.current = stream;

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      noiseFloorRef.current = LISTENER_THRESHOLDS.MIN_NOISE_FLOOR;
      activeListeningRef.current = true;
      setIsListening(true);

      const sampleBuffer = new Float32Array(analyser.fftSize);

      pollTimerRef.current = setInterval(() => {
        if (!activeListeningRef.current || !analyserRef.current) return;
        if (!optionsRef.current.online) return;

        analyserRef.current.getFloatTimeDomainData(sampleBuffer);
        const rms = computeRms(sampleBuffer);
        const now = Date.now();

        const speechThreshold = Math.max(
          noiseFloorRef.current * LISTENER_THRESHOLDS.SPEECH_MULTIPLIER,
          noiseFloorRef.current + LISTENER_THRESHOLDS.SPEECH_OFFSET,
        );

        const isSpeech = rms > speechThreshold;

        if (!isRecordingClipRef.current) {
          noiseFloorRef.current = Math.max(
            LISTENER_THRESHOLDS.MIN_NOISE_FLOOR,
            noiseFloorRef.current * (1 - LISTENER_THRESHOLDS.NOISE_FLOOR_ALPHA) +
              rms * LISTENER_THRESHOLDS.NOISE_FLOOR_ALPHA,
          );
          if (isSpeech) {
            startClipRecording();
          }
        } else {
          if (isSpeech) {
            lastSpeechAtRef.current = now;
          }
          const silenceElapsed = now - lastSpeechAtRef.current;
          const totalElapsed = now - clipStartedAtRef.current;

          if (
            silenceElapsed >= LISTENER_THRESHOLDS.SILENCE_DURATION_MS ||
            totalElapsed >= LISTENER_THRESHOLDS.MAX_CLIP_DURATION_MS
          ) {
            finalizeActiveClip();
          }
        }
      }, LISTENER_THRESHOLDS.POLL_INTERVAL_MS);
    } catch {
      setMicPermissionDenied(true);
      stopListening();
    }
  }, [finalizeActiveClip, startClipRecording, stopListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    isListening,
    speechInProgress,
    isUploading,
    micPermissionDenied,
    startListening,
    stopListening,
    uploadAudioBlob: enqueueClip,
  };
}
