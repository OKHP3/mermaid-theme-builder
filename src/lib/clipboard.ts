/** Copies text and reports whether the browser accepted it. */
export async function writeToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const previousFocus = document.activeElement;
    const el = document.createElement("textarea");
    el.value = text;
    document.body.appendChild(el);
    try {
      el.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      el.remove();
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    }
  }
}
