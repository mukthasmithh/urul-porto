import { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  label: string | null;
  enabled: boolean;
}

export function CustomCursor({ label, enabled }: CustomCursorProps) {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      setVisible(true);
    };

    const onLeave = () => {
      setVisible(false);
    };

    const animate = () => {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-[90] hidden items-center justify-center rounded-full bg-[#C7FF45] px-3.5 py-2 text-[#111111] shadow-md transition-opacity duration-150 md:flex ${
        visible && label ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {label && (
        <span className="whitespace-nowrap font-mono text-[10px] font-bold tracking-wider uppercase">
          {label}
        </span>
      )}
    </div>
  );
}
