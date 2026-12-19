import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { useGesture } from "./useGesture";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const GUIDE = [
  ["Thumb_Up", "👍", "Next slide"],
  ["Thumb_Down", "👎", "Previous slide"],
  ["Open_Palm", "✋", "Pause / resume"],
  ["Victory", "✌️", "Zoom"],
  ["Closed_Fist", "✊", "Reset"],
];

export default function App() {
  const [file, setFile] = useState<File | string>("/sample.pdf");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [paused, setPaused] = useState(false);

  const next = () => setPage((p) => Math.max(1, Math.min(p + 1, total)));
  const prev = () => setPage((p) => Math.max(p - 1, 1));

  const { videoRef, gesture, progress } = useGesture((name) => {
    if (name === "Open_Palm") return setPaused((v) => !v);
    if (paused) return;
    if (name === "Thumb_Up") next();
    if (name === "Thumb_Down") prev();
    if (name === "Victory") setZoom((z) => (z === 1 ? 1.5 : 1));
    if (name === "Closed_Fist") {
      setPage(1);
      setZoom(1);
    }
  });

  const status = gesture.startsWith("Error")
    ? "Camera or model problem. Allow camera access and reload."
    : gesture === "Loading..."
      ? "Starting camera..."
      : (GUIDE.find(([name]) => name === gesture)?.[2] ?? "Show a gesture");

  return (
    <div className="app">
      <header>
        <h1>🖐️ Gesture Slides</h1>
        <label className="upload">
          Choose PDF
          <input
            type="file"
            accept="application/pdf"
            hidden
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              if (!chosen) return;
              setFile(chosen);
              setTotal(0);
              setPage(1);
              setZoom(1);
            }}
          />
        </label>
      </header>

      <div className="layout">
        <section className="card">
          <div className="slide">
            <Document
              file={file}
              onLoadSuccess={(pdf) => setTotal(pdf.numPages)}
            >
              <Page
                pageNumber={page}
                width={Math.min(760, window.innerWidth - 80)}
                scale={zoom}
                renderTextLayer={false}
                renderAnnotationLayer={false}
              />
            </Document>
          </div>
          <div className="controls">
            <button onClick={prev}>Previous</button>
            <span>
              {page} / {total}
            </span>
            <button onClick={next}>Next</button>
          </div>
        </section>

        <aside>
          <div className="card">
            <video ref={videoRef} muted playsInline />
            <div className="status">
              <span>{status}</span>
              {paused && <strong>⏸ Paused</strong>}
            </div>
            <div className="bar">
              <div style={{ width: `${progress * 100}%` }} />
            </div>
          </div>

          <div className="card">
            <ul>
              {GUIDE.map(([name, icon, action]) => (
                <li key={name} className={gesture === name ? "active" : ""}>
                  {icon} {action}
                </li>
              ))}
            </ul>
          </div>

          <small>
            Camera video and your PDF are not uploaded. Have a PPTX? Export it
            as PDF first.
          </small>
        </aside>
      </div>
    </div>
  );
}
