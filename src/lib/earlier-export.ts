import {
  isSettingMap,
  readDiagramSource,
  settingsToYaml,
  type AuthorSettings,
  type SettingMap,
  type SettingValue,
} from "./author-settings";
import { olderC4Colors, sankeyPalette } from "./family-theming";
import { BUILTIN_PALETTES, type Palette } from "./palettes";

/** The theme that a diagram's variables describe. */
const themeOf = (variables: SettingMap): Palette => ({
  ...BUILTIN_PALETTES[0],
  colors: Object.entries(variables).flatMap(([key, value]) =>
    typeof value === "string" ? [{ key, label: key, value }] : []
  ),
});

type Test = (value: SettingValue, key: string) => boolean;

const without = (map: SettingValue | undefined, isGone: Test): SettingMap =>
  Object.fromEntries(
    Object.entries(isSettingMap(map) ? map : {}).filter(([key, value]) => !isGone(value, key))
  );

const isEmpty: Test = (value) => isSettingMap(value) && Object.keys(value).length === 0;

/**
 * An author's config without what an earlier export wrote next to its theme.
 *
 * C4 and Sankey take their colors from config, where an author can set them too. The ones that
 * came with a theme have to go with it. They follow from its theme variables, which is how they
 * can be told from colors the author chose.
 */
export function withoutEarlierExport({
  config,
  replaced,
  legacyLayout,
}: AuthorSettings): SettingMap {
  const { theme, look, themeVariables: variables } = replaced;
  if (!isSettingMap(variables)) return config;

  const c4 = olderC4Colors(themeOf(variables));
  // Code for a named host has a text color that is not the one the node colors were chosen for.
  const themes = [variables, { ...variables, textColor: variables.primaryTextColor ?? null }];
  const nodes = new Set<SettingValue>(themes.flatMap((entry) => sankeyPalette(themeOf(entry))));
  const fontSize = parseInt(String(variables.fontSize), 10);
  const sankey = isSettingMap(config.sankey) ? config.sankey : {};

  const sections: SettingMap = {
    c4: without(config.c4, (value, key) => c4[key] === value),
    sankey: without(
      { ...sankey, nodeColors: without(sankey.nodeColors, (value) => nodes.has(value)) },
      (value, key) => isEmpty(value, key) || (key === "linkColor" && value === variables.lineColor)
    ),
    sequence: without(config.sequence, (value, key) => key === "fontSize" && value === fontSize),
  };
  // Before 0.13, code for a named host had this for every type. It takes the lanes off a swimlane.
  const isEarlierLayout =
    legacyLayout === true && theme === "base" && look !== undefined && config.layout === "dagre";
  return without(
    { ...config, ...sections },
    (value, key) => isEmpty(value, key) || (key === "layout" && isEarlierLayout)
  );
}

/** The same diagram without its theme. Settings that cannot be read are left as they are. */
export function removeThemeSettings(code: string): string {
  const { settings, body } = readDiagramSource(code);
  if (settings.unreadable) return code;
  const frontmatter = [...settings.frontmatter];
  const config = withoutEarlierExport(settings);
  if (Object.keys(config).length > 0) frontmatter.push("config:", ...settingsToYaml(config, 2));
  return frontmatter.length > 0 ? `---\n${frontmatter.join("\n")}\n---\n${body}` : body;
}
