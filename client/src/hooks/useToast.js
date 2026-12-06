import { useCallback, useEffect, useRef, useState } from 'react';
import { TOAST_DURATION_MS } from '../config/constants';

/** Single-toast feedback state with auto-dismiss. */
export function useToast() {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, type });
    timerRef.current = setTimeout(() => setToast(null), TOAST_DURATION_MS);
  }, []);

  const closeToast = useCallback(() => setToast(null), []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return { toast, showToast, closeToast };
}
