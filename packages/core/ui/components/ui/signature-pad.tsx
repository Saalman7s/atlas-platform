'use client';

import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/utils';
import { Button } from './button';

export interface SignaturePadProps {
  value?: string | null;
  onChange: (dataUrl: string | null) => void;
  disabled?: boolean;
  height?: number;
  className?: string;
}

function SignaturePad({ value, onChange, disabled, height = 200, className }: SignaturePadProps) {
  const { t } = useTranslation();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const valueRef = React.useRef(value);
  const isDrawingRef = React.useRef(false);
  const hasMovedRef = React.useRef(false);
  const lastPointRef = React.useRef<{ x: number; y: number } | null>(null);

  valueRef.current = value;

  const drawDataUrl = React.useCallback((dataUrl: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const ratio = window.devicePixelRatio || 1;
    const img = new Image();
    img.onload = () => {
      // canvasRef may have been resized again by the time the image loads
      const latestCanvas = canvasRef.current;
      const latestCtx = latestCanvas?.getContext('2d');
      if (!latestCanvas || !latestCtx) return;
      latestCtx.clearRect(0, 0, latestCanvas.width / ratio, latestCanvas.height / ratio);
      latestCtx.drawImage(img, 0, 0, latestCanvas.width / ratio, latestCanvas.height / ratio);
    };
    img.src = dataUrl;
  }, []);

  const resizeCanvas = React.useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ratio = window.devicePixelRatio || 1;
    const width = container.clientWidth;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(ratio, ratio);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // design tokens only (rule 6) — resolves to the computed `text-foreground` colour
      ctx.strokeStyle = 'currentColor';
    }
    if (valueRef.current) {
      drawDataUrl(valueRef.current);
    }
  }, [height, drawDataUrl]);

  React.useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const ratio = window.devicePixelRatio || 1;
    if (value) {
      drawDataUrl(value);
    } else {
      ctx.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    }
  }, [value, drawDataUrl]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    canvasRef.current?.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    hasMovedRef.current = false;
    lastPointRef.current = getPoint(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || disabled) return;
    const ctx = canvasRef.current?.getContext('2d');
    const point = getPoint(e);
    const last = lastPointRef.current;
    if (ctx && last) {
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
      hasMovedRef.current = true;
    }
    lastPointRef.current = point;
  };

  const endStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (canvas?.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    if (hasMovedRef.current && canvas) {
      onChange(canvas.toDataURL('image/png'));
    }
    hasMovedRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const ratio = window.devicePixelRatio || 1;
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    }
    onChange(null);
  };

  const isEmpty = !value;

  return (
    <div
      ref={containerRef}
      data-slot="signature-pad"
      className={cn('relative w-full overflow-hidden rounded-md border border-border bg-card text-foreground', className)}
    >
      <canvas
        ref={canvasRef}
        data-slot="signature-pad-canvas"
        className={cn('block w-full touch-none', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-crosshair')}
        style={{ height }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
      />
      {isEmpty && (
        <span
          data-slot="signature-pad-placeholder"
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground"
        >
          {t('atlasUi.signaturePad.placeholder', { defaultValue: 'Sign here' })}
        </span>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled}
        onClick={handleClear}
        className="absolute end-2 top-2"
      >
        {t('atlasUi.signaturePad.clear', { defaultValue: 'Clear' })}
      </Button>
    </div>
  );
}

export { SignaturePad };
