/** Hands a blob to the browser's downloader without touching the network. */
export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Revoking immediately can cancel a download that has not started yet.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** "report.final.pdf" -> "report.final" — used to name generated files. */
export function baseName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, "").trim() || "renderly";
}
