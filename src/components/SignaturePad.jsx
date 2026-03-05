import React, { useEffect, useRef, useState } from "react";

export default function SignaturePad({ value, onChange, height = 180 }) {
  const canvasRef  = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasContent, setHasContent] = useState(false);

  // Restore image from external value on mount
  useEffect(() => {
    if (!value || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext("2d");
    const img    = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setHasContent(true);
    };
    img.src = value;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Clear canvas when value is reset to ""
  useEffect(() => {
    if (value === "" && canvasRef.current) {
      canvasRef.current
        .getContext("2d")
        .clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      setHasContent(false);
    }
  }, [value]);

  function getPos(e) {
    const canvas = canvasRef.current;
    const rect   = canvas.getBoundingClientRect();
    const scaleX = canvas.width  / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top)  * scaleY,
    };
  }

  function start(e) {
    e.preventDefault();
    setIsDrawing(true);
    const ctx = canvasRef.current.getContext("2d");
    ctx.lineWidth   = 2.5;
    ctx.lineCap     = "round";
    ctx.lineJoin    = "round";
    ctx.strokeStyle = "#111827";
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function move(e) {
    if (!isDrawing) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext("2d");
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasContent(true);
  }

  function end(e) {
    if (!isDrawing) return;
    e.preventDefault();
    setIsDrawing(false);
    onChange?.(canvasRef.current.toDataURL("image/png"));
  }

  function clear() {
    const canvas = canvasRef.current;
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    setHasContent(false);
    onChange?.("");
  }

  return (
    <div>
      <div className={`sig-wrapper${hasContent ? " has-sig" : ""}`}>
        {!hasContent && (
          <div className="sig-hint">
            {/* Pen icon */}
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
              stroke="var(--border)" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
              <path d="m15 5 4 4"/>
            </svg>

            {/* Animated cursive signature line */}
            <svg width="120" height="30" viewBox="0 0 120 30" fill="none"
              style={{ overflow: "visible" }}>
              <path
                className="sig-anim-path"
                d="M4 22 C 14 6, 20 26, 30 16 C 40 6, 46 24, 58 19 C 70 14, 76 8, 88 20 C 96 28, 104 12, 116 18"
                stroke="var(--border)" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"
              />
            </svg>

            <span className="sig-hint-label">חתמו כאן / Sign here</span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          /* hi-res backing store — displayed height is controlled via CSS */
          width={900}
          height={height * 3}
          className="sig"
          style={{ height: `${height}px` }}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onPointerLeave={end}
        />
      </div>

      {hasContent && (
        <div style={{ textAlign: "center", marginTop: 6 }}>
          <button type="button" className="sig-clear-btn" onClick={clear}>
            Repeat / נסה שוב
          </button>
        </div>
      )}
    </div>
  );
}
