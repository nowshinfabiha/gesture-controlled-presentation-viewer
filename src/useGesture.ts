import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';

const HOLD_MS = 500;
const COOLDOWN_MS = 1000;

export function useGesture(onGesture: (name: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callback = useRef(onGesture);
  const [gesture, setGesture] = useState('Loading...');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    callback.current = onGesture;
  });

  useEffect(() => {
    let stopped = false;
    let frame = 0;
    let stream: MediaStream | undefined;
    let recognizer: GestureRecognizer | undefined;
    let current = 'None';
    let since = 0;
    let lastFired = 0;
    let fired = false;

    async function start() {
      const vision = await FilesetResolver.forVisionTasks('/wasm');
      recognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: { modelAssetPath: '/gesture_recognizer.task' },
        runningMode: 'VIDEO',
      });
      if (stopped) return recognizer.close();

      stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (stopped) return stream.getTracks().forEach((t) => t.stop());

      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const detect = () => {
        const now = performance.now();
        const top = recognizer!.recognizeForVideo(video, now).gestures[0]?.[0];
        const name = top && top.score > 0.6 ? top.categoryName : 'None';

        if (name !== current) {
          current = name;
          since = now;
          fired = false;
        }

        const held = name === 'None' ? 0 : Math.min((now - since) / HOLD_MS, 1);
        if (held === 1 && !fired && now - lastFired > COOLDOWN_MS) {
          fired = true;
          lastFired = now;
          callback.current(name);
        }

        setGesture(name);
        setProgress(held);
        frame = requestAnimationFrame(detect);
      };
      detect();
    }

    start().catch((e) => {
      if (!stopped) setGesture(`Error: ${e.message}`);
    });

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      recognizer?.close();
    };
  }, []);

  return { videoRef, gesture, progress };
}