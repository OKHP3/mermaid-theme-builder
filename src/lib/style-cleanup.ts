/**
 * Keep styles from legacy renderers and optional plugins inside their own preview.
 * Mermaid 13 itself produces a self-contained SVG without a browser DOM.
 */

/**
 * Begins observing `document.head` for new `<style>` element insertions.
 *
 * Returns a `finish()` function. Call it after the operation that may inject
 * styles. `finish()` disconnects the observer, removes all captured `<style>`
 * elements from `document.head`, and returns their combined CSS text.
 *
 * @param head - The element to observe (defaults to `document.head`).
 *               Overridable for testing.
 */
export function createStyleCapture(head: Element = document.head): {
  finish: () => string;
} {
  const captured: HTMLStyleElement[] = [];

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof HTMLStyleElement) {
          captured.push(node);
        }
      }
    }
  });

  observer.observe(head, { childList: true });

  return {
    finish(): string {
      observer.disconnect();
      let css = "";
      for (const el of captured) {
        css += el.textContent ?? "";
        el.remove();
      }
      return css;
    },
  };
}
