import { useMemo } from 'react';
import { bitsToRects, encodeBarcodeBits } from '../utils/barcode';

interface BarcodeSvgProps {
  code: string;
  width?: number;
  height?: number;
  className?: string;
}

export function BarcodeSvg({ code, width = 180, height = 46, className = '' }: BarcodeSvgProps) {
  const rects = useMemo(() => {
    const bits = encodeBarcodeBits(code);
    return bitsToRects(bits, width, height);
  }, [code, width, height]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      aria-label={`باركود ${code}`}
    >
      <rect x={0} y={0} width={width} height={height} fill="#FFFFFF" />
      {rects.map((r, idx) => (
        <rect key={idx} x={r.x} y={0} width={r.w} height={r.h} fill="#0F172A" />
      ))}
    </svg>
  );
}
