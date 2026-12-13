/** Saves a JSON document through the browser's download mechanism. */
export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Revoking synchronously can cancel the download on some mobile browsers.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Asks the browser not to evict the database when storage runs low. */
export async function requestPersistentStorage() {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // Unsupported or refused: the app works the same, just without the guarantee.
  }
}
