import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [gesture, setGesture] = useState('Loading...');

  useEffect(() => {
    let stopped = false;
    let frame = 0;
    let stream: MediaStream | undefined;
    let recognizer: GestureRecognizer | undefined;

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
        const result = recognizer!.recognizeForVideo(video, performance.now());
        setGesture(result.gestures[0]?.[0]?.categoryName ?? 'No hand');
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

  return (
    <main>
      <video ref={videoRef} muted playsInline width={480} />
      <h2>{gesture}</h2>
    </main>
  );
}