import { useEffect, useRef } from "react";

type SafeAreaProviderProps = {
  early: string;
  children: React.ReactNode;
};

export function SafeAreaProvider({ early, children }: SafeAreaProviderProps) {
  const sentRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;

    const slot = document.createElement("div");
    slot.setAttribute("data-safe-area", early);
    document.body.appendChild(slot);
    if (!cancelled) sentRef.current = true;

    return () => {
      if (!cancelled && sentRef.current && slot.parentNode) {
        slot.parentNode.removeChild(slot);
      }
      cancelled = true;
    };
  }, [early]);

  return <>{children}</>;
}
