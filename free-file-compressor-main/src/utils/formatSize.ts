export function formatSize(bytes: number): string {
  if (bytes <= 0) return "0KB";
  const kb = bytes / 1024;
  if (kb < 1) return `${Math.round(bytes)}B`;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)}KB`;
  return `${(kb / 1024).toFixed(1)}MB`;
}
