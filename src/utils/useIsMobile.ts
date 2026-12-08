import { useEffect, useState } from 'react';

export function useIsMobile(breakpointPx: number = 640): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < breakpointPx : false,
  );

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < breakpointPx);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [breakpointPx]);

  return isMobile;
}
