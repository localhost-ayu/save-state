import { useCallback, useRef } from "react";

export function usePhaseFocus() {
  const movedRef = useRef(false);
  const focusOnMount = useCallback((node: HTMLElement | null) => {
    if (!node || !movedRef.current) return;
    movedRef.current = false;
    node.focus();
  }, []);
  return { movedRef, focusOnMount };
}
