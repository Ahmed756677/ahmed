/** Reject when the browser cannot write. The caller presents a selectable fallback. */
export async function copyText(text) {
  if (!navigator.clipboard?.writeText) {
    throw new Error('Clipboard access is unavailable.');
  }
  await navigator.clipboard.writeText(text);
}
