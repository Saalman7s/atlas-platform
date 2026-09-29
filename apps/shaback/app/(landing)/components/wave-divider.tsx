interface WaveDividerProps {
  position: 'top' | 'bottom';
  color?: string;
  flip?: boolean;
  className?: string;
}

const PATHS = {
  top: 'M0,0 L0,99 C22,79.4,28.7,30.3,61.4,30.3 C80.2,30.3,90.5,46.5,100,63.5 L100,0 Z',
  bottom: 'M0,100 L0,63 C9.5,46,19.8,29.7,38.6,29.7 C71.3,29.7,78,79.4,100,99 L100,100 Z',
};

export function WaveDivider({ position, color = '#e41a1c', flip = false, className = '' }: WaveDividerProps) {
  return (
    <div className={className}>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block w-full"
        style={{ height: '80px', transform: flip ? 'scaleX(-1)' : undefined }}
      >
        <path d={PATHS[position]} fill={color} />
      </svg>
    </div>
  );
}
