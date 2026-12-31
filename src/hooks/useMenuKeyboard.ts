import {
  useCallback,
  useLayoutEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

const ITEMS = '[role="menuitem"], [role="menuitemradio"]';
const TYPE_AHEAD_MS = 600;

/** One long press must not open the menu, pick an item and open it again. */
const isHeldEnter = (event: ReactKeyboardEvent) => event.key === "Enter" && event.repeat;

/** Reads ".svg" as "svg", so typing works on file types. */
const label = (item: HTMLElement) =>
  (item.textContent ?? "").toLowerCase().replace(/^[^\p{L}\p{N}]+/u, "");

/**
 * Keyboard behavior for a button that opens a menu, after the WAI-ARIA menu
 * button pattern: https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/
 *
 * Opening moves focus to the checked item, or to the first one. Arrow keys,
 * Home, End and typed letters move between items. Escape, Tab and `close`
 * return focus to the button, so the reader never loses their place.
 */
export function useMenuKeyboard(open: boolean, setOpen: (open: boolean) => void) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const startAtLast = useRef(false);
  const typed = useRef({ text: "", at: 0 });

  const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEMS) ?? []);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, [setOpen]);

  // Before paint, so the menu never shows in the wrong place or without focus.
  useLayoutEffect(() => {
    if (!open) return;
    typed.current = { text: "", at: 0 };
    const all = items();
    const checked = all.find((item) => item.getAttribute("aria-checked") === "true");
    (startAtLast.current ? all[all.length - 1] : (checked ?? all[0]))?.focus();
    startAtLast.current = false;

    // A menu that opens to the left can start outside a narrow view.
    const menu = menuRef.current;
    const hidden = 8 - (menu?.getBoundingClientRect().left ?? 8);
    if (menu && hidden > 0) menu.style.translate = `${hidden}px`;

    // Turning a phone moves the button away from the menu. Scrolling only changes the height.
    const width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== width) close();
    };
    window.addEventListener("resize", onResize);

    // On the document, because a click on the menu's padding takes focus off the items.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  const onTriggerKeyDown = (event: ReactKeyboardEvent) => {
    if (isHeldEnter(event)) event.preventDefault();
    // Saving keeps the button focusable but inactive.
    if (triggerRef.current?.getAttribute("aria-disabled") === "true") return;
    if (open || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    startAtLast.current = event.key === "ArrowUp";
    triggerRef.current?.click();
  };

  const onMenuKeyDown = (event: ReactKeyboardEvent) => {
    if (isHeldEnter(event)) event.preventDefault();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Tab") {
      // No preventDefault: the browser then moves on from the button.
      close();
      return;
    }
    const all = items();
    if (!all.length) return;
    const index = all.indexOf(document.activeElement as HTMLElement);
    let next: HTMLElement | undefined;
    if (event.key === "ArrowDown") next = all[(index + 1) % all.length];
    else if (event.key === "ArrowUp")
      next = all[(Math.max(index, 0) - 1 + all.length) % all.length];
    else if (event.key === "Home") next = all[0];
    else if (event.key === "End") next = all[all.length - 1];
    else if (event.key.length === 1 && event.key !== " ") {
      const fresh = event.timeStamp - typed.current.at > TYPE_AHEAD_MS;
      const text = (fresh ? "" : typed.current.text) + event.key.toLowerCase();
      typed.current = { text, at: event.timeStamp };
      // A new letter looks past the current item, so repeating it steps through matches.
      const from = text.length === 1 ? index + 1 : Math.max(index, 0);
      next = [...all.slice(from), ...all.slice(0, from)].find((item) =>
        label(item).startsWith(text)
      );
    } else return;
    event.preventDefault();
    next?.focus();
  };

  return { triggerRef, menuRef, onTriggerKeyDown, onMenuKeyDown, close };
}
