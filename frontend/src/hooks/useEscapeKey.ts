import { useEffect } from "react";

/**
 * Invokes `onEscape` when the Escape key is pressed while `enabled` is true.
 */
export default function useEscapeKey(
  enabled: boolean,
  onEscape?: () => void,
): void {
  useEffect(() => {
    if (!enabled || !onEscape) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onEscape?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, onEscape]);
}
