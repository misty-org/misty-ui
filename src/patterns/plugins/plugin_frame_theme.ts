export interface PluginFrameTheme {
  mode: "light" | "dark";
  variables: Record<string, string>;
}

const THEME_VAR_PAIRS: readonly [string, string][] = [
  ["--misty-bg", "--misty-theme-bg"],
  ["--misty-card", "--misty-theme-card"],
  ["--misty-text", "--misty-theme-text"],
  ["--misty-text-muted", "--misty-theme-text-muted"],
  ["--misty-danger", "--misty-theme-danger"],
  ["--misty-border", "--misty-theme-border"],
  ["--misty-border-strong", "--misty-theme-border-strong"],
  ["--orca-bg", "--misty-theme-bg"],
  ["--orca-surface", "--misty-theme-card"],
  ["--orca-text", "--misty-theme-text"],
  ["--orca-text-muted", "--misty-theme-text-muted"],
  ["--orca-danger", "--misty-theme-danger"],
  ["--orca-border", "--misty-theme-border"],
  ["--font-sans", "--font-sans"],
  ["--font-mono", "--font-mono"],
];

export function readPluginFrameTheme(): PluginFrameTheme {
  if (typeof document === "undefined" || typeof getComputedStyle === "undefined") {
    return { mode: "dark", variables: {} };
  }
  const root = document.documentElement;
  const style = getComputedStyle(root);
  const variables: Record<string, string> = {};
  for (const [alias, source] of THEME_VAR_PAIRS) {
    const val = style.getPropertyValue(source).trim();
    if (val) variables[alias] = val;
  }
  return {
    mode: root.dataset.themeMode === "light" ? "light" : "dark",
    variables,
  };
}

export function observePluginFrameTheme(
  onChange: (theme: PluginFrameTheme) => void,
): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {};
  }
  const observer = new MutationObserver(() => onChange(readPluginFrameTheme()));
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["style", "data-theme-mode", "class"],
  });
  return () => observer.disconnect();
}
