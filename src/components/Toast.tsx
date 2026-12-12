import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Check } from 'lucide-react';

gsap.registerPlugin(useGSAP);

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!message || !containerRef.current) return;
      const el = containerRef.current;
      gsap.killTweensOf(el);

      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const reduceMotion = Boolean(context.conditions?.reduceMotion);
          if (reduceMotion) {
            gsap.fromTo(
              el,
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 0.12, ease: 'power2.out' }
            );
            return;
          }
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 12, scale: 0.96 },
            { autoAlpha: 1, y: 0, scale: 1, duration: 0.2, ease: 'power2.out' }
          );
        }
      );
    },
    { dependencies: [message], scope: containerRef }
  );

  if (!message) return null;

  return (
    <div ref={containerRef} className="toast" role="status" aria-live="polite">
      <Check size={14} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
