import { useEffect, useState } from "react";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Apply dark mode by default
    const root = document.documentElement;
    root.classList.add("dark");
  }, []);

  if (!mounted) return <>{children}</>;

  return <>{children}</>;
}
