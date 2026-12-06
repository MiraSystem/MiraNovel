import { MenuShortcut } from "./menuTypes";

export const isMacPlatform = (): boolean => {
  if (typeof window === "undefined" || !window.navigator) return false;
  // Modern userAgentData API mit Fallback auf platform & userAgent
  const nav = window.navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  if (nav.userAgentData?.platform) {
    return /mac/i.test(nav.userAgentData.platform);
  }
  const platform = nav.platform || "";
  const userAgent = nav.userAgent || "";
  return /Mac|iPhone|iPod|iPad/i.test(platform) || /Macintosh/i.test(userAgent);
};

export const formatSpecialKey = (key: string, mac: boolean, isDe: boolean): string => {
  switch (key) {
    case "ArrowUp":
      return "↑";
    case "ArrowDown":
      return "↓";
    case "ArrowLeft":
      return "←";
    case "ArrowRight":
      return "→";
    case "Enter":
      return mac ? "↩" : "Enter";
    case "Escape":
    case "Esc":
      return "Esc";
    case "Backspace":
      return mac ? "⌫" : isDe ? "Rücktaste" : "Backspace";
    case "Delete":
    case "Del":
      return isDe ? "Entf" : "Del";
    case "Space":
      return isDe ? "Leertaste" : "Space";
    case "Tab":
      return mac ? "⇥" : "Tab";
    default:
      return key;
  }
};

export const formatShortcut = (
  shortcut?: MenuShortcut,
  isMac?: boolean,
  isDe: boolean = false
): string => {
  if (!shortcut) return "";
  const mac = isMac !== undefined ? isMac : isMacPlatform();
  const formattedKey = formatSpecialKey(shortcut.key, mac, isDe);

  if (mac) {
    let result = "";
    if (shortcut.ctrlOrCmd) result += "⌘";
    if (shortcut.alt) result += "⌥";
    if (shortcut.shift) result += "⇧";
    result += formattedKey;
    return result;
  }

  const parts: string[] = [];
  if (shortcut.ctrlOrCmd) parts.push(isDe ? "Strg" : "Ctrl");
  if (shortcut.alt) parts.push("Alt");
  if (shortcut.shift) parts.push(isDe ? "Umschalt" : "Shift");
  parts.push(formattedKey);

  return parts.join("+");
};
