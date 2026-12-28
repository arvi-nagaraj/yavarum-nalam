"use client";
// Records up to 30 seconds from the microphone. Any voice feature can use it: it knows nothing
// about what the words are for, and hands over the sound when the person stops.

import { useCallback, useEffect, useRef, useState } from "react";
import { LONGEST_RECORDING_SECONDS } from "@/shared/schemas/voice";

// Chrome and Firefox record the first, and Safari the second.
const SOUND_TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
const LEVEL_EVERY_MILLISECONDS = 100;
const QUIET_AFTER_MILLISECONDS = 3_000;
const QUIET_LEVEL = 0.02;
/** Long enough to finish a sentence once the seconds show. */
export const WARNING_SECONDS = 10;
export const LEVEL_COUNT = 24;

const NO_LEVELS: number[] = Array(LEVEL_COUNT).fill(0);

type RecorderStep = "idle" | "asking" | "recording";
export type RecorderProblem = "refused" | "unavailable";

type RecorderSettings = {
  onRecorded: (recording: Blob) => void;
  onProblem: (problem: RecorderProblem) => void;
};

export function useRecorder({ onRecorded, onProblem }: RecorderSettings) {
  const [step, setStep] = useState<RecorderStep>("idle");
  /** How loud it was lately, from 0 to 1. The newest is last. */
  const [levels, setLevels] = useState(NO_LEVELS);
  const [isTooQuiet, setIsTooQuiet] = useState(false);
  /** Null until the last seconds, because a clock from the start would hurry people. */
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const endRecording = useRef<((keepsSound: boolean) => void) | null>(null);
  // Goes up when someone cancels or leaves, so a late "yes" to the microphone is ignored.
  const attempt = useRef(0);

  const finish = useCallback((keepsSound: boolean) => {
    attempt.current += 1;
    endRecording.current?.(keepsSound);
    endRecording.current = null;
    setStep("idle");
    setLevels(NO_LEVELS);
    setIsTooQuiet(false);
    setSecondsLeft(null);
  }, []);

  // Leaving the page must turn the microphone off.
  useEffect(() => () => finish(false), [finish]);

  async function start() {
    const thisAttempt = attempt.current + 1;
    attempt.current = thisAttempt;
    setStep("asking");

    const stream = await openMicrophone();

    if (attempt.current !== thisAttempt) {
      closeStream(stream);
      return;
    }

    if (typeof stream === "string") {
      setStep("idle");
      onProblem(stream);
      return;
    }

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, { mimeType: findSoundType() });
    let keepsSound = false;
    recorder.ondataavailable = ({ data }) => chunks.push(data);
    recorder.onstop = () => {
      if (keepsSound) {
        onRecorded(new Blob(chunks, { type: recorder.mimeType }));
      }
    };

    let quietSince = Date.now();
    const stopMeter = watchLevel(stream, (level) => {
      quietSince = level > QUIET_LEVEL ? Date.now() : quietSince;
      setIsTooQuiet(Date.now() - quietSince > QUIET_AFTER_MILLISECONDS);
      setLevels((earlier) => [...earlier.slice(1), level]);
    });
    const endsAt = Date.now() + LONGEST_RECORDING_SECONDS * 1000;
    const timer = setInterval(() => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      setSecondsLeft(left <= WARNING_SECONDS ? left : null);

      if (left <= 0) {
        finish(true);
      }
    }, 250);

    endRecording.current = (isWanted) => {
      keepsSound = isWanted;
      clearInterval(timer);
      stopMeter();
      recorder.stop();
      closeStream(stream);
    };

    recorder.start();
    setStep("recording");
  }

  return {
    step,
    levels,
    isTooQuiet,
    secondsLeft,
    start: () => void start(),
    stop: () => finish(true),
    cancel: () => finish(false),
  };
}

async function openMicrophone(): Promise<MediaStream | RecorderProblem> {
  // Browsers hide the microphone on addresses that aren't secure.
  if (!navigator.mediaDevices || typeof MediaRecorder === "undefined" || !findSoundType()) {
    return "unavailable";
  }

  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    const isRefused = error instanceof DOMException && error.name === "NotAllowedError";
    return isRefused ? "refused" : "unavailable";
  }
}

function findSoundType() {
  return SOUND_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function closeStream(stream: MediaStream | RecorderProblem) {
  if (typeof stream !== "string") {
    stream.getTracks().forEach((track) => track.stop());
  }
}

/** Reads the loudness in the browser only. If this fails, recording carries on without it. */
function watchLevel(stream: MediaStream, onLevel: (level: number) => void) {
  try {
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    // Long enough to cover the time between two readings, so no sound is missed.
    analyser.fftSize = 8192;
    audio.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);

    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      onLevel(Math.max(...samples.map(Math.abs)));
    }, LEVEL_EVERY_MILLISECONDS);

    return () => {
      clearInterval(timer);
      void audio.close();
    };
  } catch {
    return () => {};
  }
}
