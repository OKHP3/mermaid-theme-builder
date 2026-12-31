import type { Palette } from "./palettes";
import type { DiagramFamily } from "./detector";
import { isSettingMap, type SettingMap } from "./author-settings";
import { chartColors } from "./chart-colors";
import {
  adjustForContrast,
  contrastRatioOf,
  DARK_PAGE,
  fillForShiftedInk,
  inkBetween,
  inkForAnyPage,
  isDarkColor,
  LIGHT_PAGE,
  parseColor,
  passesContrast,
  readableInk,
  toHex,
} from "./contrast";

export type ThemeVariableValue = string | Record<string, string>;

/**
 * Who reads the code.
 * - "mermaid-13": Mermaid Live, which runs the newest version.
 * - "any-version": nobody in particular. It works on Mermaid 10 to 13, on a page in the theme's
 *   own background.
 * - "legacy": a named host. It works on the same versions, on a page that is light or dark.
 */
export type MermaidConfigTarget = "mermaid-13" | "any-version" | "legacy";

type Overlay = Record<string, ThemeVariableValue>;

/** Mix `amount` of the second color into the first. */
function mix(first: string, second: string, amount: number): string {
  const a = parseColor(first);
  const b = parseColor(second);
  if (!a || !b) return first;
  const channel = (from: number, to: number) =>
    Math.round(from + (to - from) * amount)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(a.r, b.r)}${channel(a.g, b.g)}${channel(a.b, b.b)}`;
}

/** True when two colors are too close to tell apart side by side. */
function looksAlike(first: string, second: string): boolean {
  const a = parseColor(first);
  const b = parseColor(second);
  return !!a && !!b && Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b) < 40;
}

/** A color at a tenth of its strength, over whatever page is behind it. */
function faint(color: string): string {
  const rgb = parseColor(color);
  return rgb ? `${toHex(rgb)}1a` : color;
}

/** CSS `brightness(120%)`, which Mermaid applies to timeline event boxes and their text. */
function brighten(color: string): string {
  const rgb = parseColor(color);
  if (!rgb) return color;
  const channel = (value: number) =>
    Math.min(255, Math.round(value * 1.2))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`;
}

function slots(
  prefix: string,
  count: number,
  value: (index: number) => string,
  first = 0
): Record<string, string> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, i) => [`${prefix}${i + first}`, value(i + first)])
  );
}

/** Read a list by slot number, for slots that count from `first`. */
const at =
  (colors: string[], first = 0) =>
  (slot: number) =>
    colors[slot - first];

/** The ink that reads on any page reaches 4.35:1 on white. This leaves a fill a little color. */
const ON_ANY_PAGE = 4;

/** Mermaid writes the name of a Gantt task with a `click` line in this color, in every theme. */
const LINK_INK = "#003163";
type TaskState = "task" | "active" | "done" | "crit";

/** The kinds of Gantt bar that hold at least one linked task. */
function linkedBars(diagram: string): Set<TaskState> {
  const linked = new Set(
    [...diagram.matchAll(/^[^\S\n]*click[^\S\n]+(\S+)/gim)].flatMap(([, ids]) => ids.split(","))
  );
  const bars = new Set<TaskState>();
  if (linked.size === 0) return bars;
  for (const [, data] of diagram.matchAll(/^[^:\n]*:(.*)$/gm)) {
    const parts = data.split(",").map((part) => part.trim());
    if (!parts.some((part) => linked.has(part))) continue;
    const state = (["active", "done", "crit"] as const).find((tag) => parts.includes(tag));
    bars.add(state ?? "task");
  }
  return bars;
}

/** Figures, databases and other icons in a sequence diagram have their names on the page. */
const NAMES_ON_PAGE = /^\s*(?:create\s+)?(?:actor\s|participant\s[^\n]*@\{)/im;

/**
 * `anyPage` is for a host that shows the diagram on a light or a dark page, whichever the reader
 * chose. Text on the page then uses one ink that can be read on both.
 */
function paletteRoles(palette: Palette, anyPage = false) {
  const find = (key: string) => palette.colors.find((c) => c.key === key)?.value;
  const pick = (key: string, fallback: string) => find(key) ?? fallback;

  const primary = pick("primaryColor", "#1f2937");
  const primaryText = pick("primaryTextColor", "#ffffff");
  const primaryBorder = pick("primaryBorderColor", "#6b7280");
  const secondary = pick("secondaryColor", "#374151");
  const tertiary = pick("tertiaryColor", "#e5e7eb");
  const background = pick("background", "#ffffff");
  const mainBkg = pick("mainBkg", "#f3f4f6");
  const nodeBorder = pick("nodeBorder", "#6b7280");
  const lineColor = pick("lineColor", "#6b7280");
  const titleColor = pick("titleColor", "#111827");
  const clusterBkg = pick("clusterBkg", "#f9fafb");
  const edgeLabelBkg = pick("edgeLabelBackground", background);

  const inks = [primaryText, titleColor, background];
  /** Text on a fill. `preferred` is the ink this spot used before. */
  const on = (fill: string, preferred = primaryText) => readableInk(fill, [preferred, ...inks]);
  /** Accent text on the page or a pale surface. Moves lightness only, so the hue survives. */
  const accent = (color: string, surface = background) => adjustForContrast(color, surface);
  // Dark nodes on a light page have text that cannot be read on the page.
  const splitsText = !find("textColor") && !passesContrast(primaryText, background);
  /** Plain text on the page. */
  const body =
    splitsText && passesContrast(titleColor, background)
      ? titleColor
      : accent(find("textColor") ?? primaryText);
  /** The same, for text that a diagram type draws outside its shapes. */
  const pageText = anyPage ? inkForAnyPage(body) : body;
  const pageTitle = anyPage ? inkForAnyPage(titleColor) : accent(titleColor);
  /** One ink for the page and a fill, where no color can be read well on both. */
  const between = (color: string, fill: string) =>
    isDarkColor(background)
      ? inkBetween(color, fill, background)
      : inkBetween(color, background, fill);
  /** A fill that `ink` can be read on. */
  const fit = (fill: string, ink = body) => adjustForContrast(fill, ink);
  /** A fill for the ink that reads on any page. It stays pale or dark, whichever it was. */
  const carry = (fill: string, ink = pageText) =>
    adjustForContrast(fill, ink, ON_ANY_PAGE, isDarkColor(fill) ? 0 : 1);
  const nodeText = on(mainBkg, find("textColor") ?? primaryText);
  /** Every second row of a table, where the text is the same as in the first. */
  const stripe = fit(tertiary, nodeText);
  /** The ink that reads on the most of several fills that have to share one. */
  const shared = (fills: string[]) => {
    const readable = (ink: string) => fills.filter((fill) => passesContrast(ink, fill)).length;
    return [...inks, "#ffffff", "#111827"].reduce((best, ink) =>
      readable(ink) > readable(best) ? ink : best
    );
  };

  // Palette colors that show on the page and differ from each other, for categories.
  const series = [
    primary,
    lineColor,
    secondary,
    tertiary,
    mix(lineColor, background, 0.45),
    nodeBorder,
    mix(lineColor, titleColor, 0.5),
    mix(titleColor, background, 0.4),
    primaryBorder,
    mix(primary, lineColor, 0.5),
  ].reduce<string[]>((chosen, color) => {
    const shows = (contrastRatioOf(color, background) ?? 21) >= 1.5;
    if (shows && !chosen.some((other) => looksAlike(color, other))) chosen.push(color);
    return chosen;
  }, []);
  if (series.length === 0) series.push(lineColor);
  const hue = (index: number) => series[index % series.length];
  /** Pale in a light theme and deep in a dark one, so one ink serves every category. */
  const soft = (index: number) => fit(mix(hue(index), background, index % 2 ? 0.25 : 0.5));

  const pages = anyPage ? [LIGHT_PAGE, DARK_PAGE] : [background];
  /** Colors for series, slices, branches and people, starting from the theme's own. */
  const chart = (count: number, options?: Parameters<typeof chartColors>[3], surfaces = pages) =>
    chartColors(
      [lineColor, nodeBorder, tertiary, primary, secondary, titleColor],
      surfaces,
      count,
      options
    );
  /**
   * Text for the inside of a chart color. A dark page doubles as the ink where it is close enough
   * to black. A mid-tone one would leave no colors that carry it.
   */
  const deepPage = (contrastRatioOf(background, "#ffffff") ?? 0) >= 12;
  const chartInk =
    anyPage || !isDarkColor(background) ? "#ffffff" : deepPage ? background : "#000000";
  /** Chart colors as a surface for plain text: pale in a light theme, deep in a dark one. */
  const tints = (count: number) => chart(count).map((color) => fit(mix(color, background, 0.6)));

  /** A box whose ink also reads on the page, for names that are drawn outside their box. */
  const boxAndPage = (preferred: string[]) => {
    const fills = [primary, mainBkg, tertiary];
    for (const fill of fills) {
      const ink = [...preferred, body].find(
        (color) => passesContrast(color, background) && passesContrast(color, fill)
      );
      if (ink) return { fill, ink };
    }
    return { fill: fit(primary), ink: body };
  };

  return {
    anyPage,
    splitsText,
    between,
    boxAndPage,
    chart,
    chartInk,
    tints,
    primary,
    primaryText,
    primaryBorder,
    secondary,
    tertiary,
    background,
    mainBkg,
    nodeBorder,
    lineColor,
    titleColor,
    clusterBkg,
    edgeLabelBkg,
    on,
    accent,
    body,
    pageText,
    pageTitle,
    fit,
    carry,
    nodeText,
    stripe,
    shared,
    hue,
    soft,
  };
}

type Roles = ReturnType<typeof paletteRoles>;

/** A chart keeps this many colors apart. Longer lists start again. */
const CHART_COLORS = 12;

/** The colors for Sankey nodes, in order. */
export function sankeyPalette(palette: Palette): string[] {
  const { chart, body } = paletteRoles(palette);
  // Labels run across the bars, so the label ink decides how strong these can be.
  return chart(CHART_COLORS, { ink: body, visible: 1.5 });
}

/** Sankey reads no theme variables, only colors in `config.sankey`. */
export function sankeyColors(palette: Palette, names: string[]) {
  const { background, lineColor } = paletteRoles(palette);
  const colors = sankeyPalette(palette);
  return {
    nodeColors: Object.fromEntries(names.map((name, i) => [name, colors[i % CHART_COLORS]])),
    // Links are multiplied over the labels. On a dark page the accent dims them least.
    ...(isDarkColor(background) ? { linkColor: lineColor } : {}),
  };
}

const EVENT_MODEL_KINDS = ["Ui", "Processor", "ReadModel", "Command", "Event"];

/** Categorical slots of the `cScale` scale, each with its own ink and a visible rule. */
function scaleSlots(p: Roles, color: (index: number) => string): Record<string, string> {
  const inks = slots("cScaleLabel", 12, (i) => p.on(color(i)));
  // Slot 11 also colors the timeline axis, so its ink has to show on the page.
  if (p.anyPage || !passesContrast(inks.cScaleLabel11, p.background)) {
    inks.cScaleLabel11 = p.pageText;
  }
  // Mermaid brightens timeline events, so a pair has to pass both ways.
  const passes = (ink: string, fill: string) =>
    passesContrast(ink, fill) && passesContrast(brighten(ink), brighten(fill));
  const fills = slots("cScale", 12, (i) => {
    let fill = color(i);
    const key = `cScaleLabel${i}`;
    if (i < 11) {
      inks[key] =
        [inks[key], p.body, "#ffffff", "#000000"].find((ink) => passes(ink, fill)) ?? inks[key];
    }
    const ink = inks[key];
    for (let target = 4.5; target <= 8; target += 0.5) {
      fill = adjustForContrast(fill, ink, target);
      if (passesContrast(brighten(ink), brighten(fill))) break;
    }
    return fill;
  });
  return { ...fills, ...inks, ...slots("cScaleInv", 12, () => p.lineColor) };
}

/** Fills that share one ink, keeping the palette's own wherever that ink already reads. */
function sharedInk(p: Roles, fills: Record<string, string>): [string, Record<string, string>] {
  const ink = p.on(Object.values(fills)[0]);
  return [
    ink,
    Object.fromEntries(Object.entries(fills).map(([key, fill]) => [key, p.fit(fill, ink)])),
  ];
}

/** Mermaid ignores a wider donut hole and draws a full pie. */
const WIDEST_HOLE = 0.9;

/**
 * True when `legendPosition: center` writes the legend on the slices. In a donut it starts in the
 * hole, where the page shows.
 */
export function isLegendOnSlices({ pie }: SettingMap): boolean {
  if (!isSettingMap(pie) || pie.legendPosition !== "center") return false;
  const hole = Number(pie.donutHole ?? 0);
  return !(hole > 0 && hole <= WIDEST_HOLE);
}

/** The first version that reads `legendPosition`. Older ones write the legend beside the pie. */
export const FIRST_CENTERED_LEGEND = "11.16.0";

/** Inks for a pie, and its slices where one ink has to serve both them and the page. */
function pieInks(p: Roles, config: SettingMap, target: MermaidConfigTarget, version?: string) {
  const beside = { ink: p.chartInk, legend: p.pageTitle, slices: p.chart(12, { ink: p.chartInk }) };
  if (!isLegendOnSlices(config)) return beside;
  // The same code can put the legend on the page or on the slices.
  if (target === "any-version") return { ink: p.body, legend: p.body, slices: p.tints(12) };
  const isCentered =
    target === "mermaid-13" ||
    (!!version && version.localeCompare(FIRST_CENTERED_LEGEND, "en", { numeric: true }) >= 0);
  return isCentered ? { ...beside, legend: p.chartInk } : beside;
}

type PieInks = ReturnType<typeof pieInks>;

function overlay(p: Roles, family: DiagramFamily, diagram: string, pie: () => PieInks): Overlay {
  const { background, lineColor, nodeBorder, primaryBorder, titleColor, edgeLabelBkg, body } = p;
  const { pageText, pageTitle: title } = p;
  const labelInk = p.accent(titleColor, edgeLabelBkg);
  const mainFill = p.fit(p.mainBkg);
  const clusterFill = p.fit(p.clusterBkg);
  const note = {
    noteBkgColor: p.tertiary,
    noteBorderColor: primaryBorder,
    noteTextColor: p.on(p.tertiary, titleColor),
  };

  switch (family) {
    case "sequenceDiagram": {
      // Names in boxes and names on the page share one ink.
      const actor =
        p.anyPage && NAMES_ON_PAGE.test(diagram)
          ? { fill: p.carry(p.mainBkg), ink: pageText }
          : p.boxAndPage([p.primaryText]);
      const labelBox = p.fit(p.secondary);
      return {
        actorBkg: actor.fill,
        actorBorder: primaryBorder,
        actorTextColor: actor.ink,
        actorLineColor: lineColor,
        signalColor: lineColor,
        signalTextColor: title,
        labelBoxBkgColor: labelBox,
        labelBoxBorderColor: primaryBorder,
        labelTextColor: p.on(labelBox),
        loopTextColor: title,
        ...note,
        // The text of a message to oneself starts on this bar.
        activationBkgColor: p.anyPage ? p.carry(p.secondary) : p.fit(p.secondary, title),
        // A `rect` with no color of its own. Messages and loop titles are written on it.
        rectBkgColor: p.anyPage ? p.carry(p.tertiary) : p.fit(p.tertiary, title),
        activationBorderColor: primaryBorder,
        sequenceNumberColor: p.on(lineColor),
      };
    }

    case "stateDiagram": {
      // State names sit in their boxes and, for some shapes, on the page.
      const { fill: stateBkg, ink } = p.boxAndPage([titleColor, p.primaryText]);
      return {
        altBackground: p.fit(p.secondary),
        compositeBackground: clusterFill,
        compositeTitleBackground: stateBkg,
        compositeTitleColor: ink,
        transitionColor: lineColor,
        transitionLabelColor: labelInk,
        stateLabelColor: ink,
        stateBkg,
        stateEdgeLabelBackground: background,
        ...note,
      };
    }

    case "erDiagram":
      return {
        rowOdd: p.mainBkg,
        rowEven: p.stripe,
        erEdgeLabelBackground: background,
        erEdgeLabelColor: p.accent(titleColor),
      };

    case "classDiagram":
      return { classText: p.on(p.mainBkg), classEdgeLabelColor: labelInk, ...note };

    case "gantt": {
      // Section bands are drawn at 20% over the page. Their titles and outside labels sit on them.
      // A band gives way only where it, and not the title color itself, causes the failure. On an
      // unknown page no band color suits both a light and a dark one, so there are none.
      const bands = [p.mainBkg, p.tertiary, p.secondary].map((fill) => {
        if (p.anyPage) return "transparent";
        return passesContrast(titleColor, background) &&
          !passesContrast(titleColor, mix(background, fill, 0.2))
          ? background
          : fill;
      });
      const overPage = bands.map((fill) => mix(background, fill, 0.2));
      const onBands = p.anyPage
        ? title
        : overPage.reduce((ink, fill) => p.accent(ink, fill), title);
      // On a mid-tone page one band can want a light ink and the next a dark one. Drop the bands.
      const split =
        !p.anyPage && [background, ...overPage].some((fill) => !passesContrast(onBands, fill));
      const sections = split ? bands.map(() => background) : bands;
      const outside = split ? title : onBands;
      // A linked name is dark blue, so its bar has to be pale.
      const linked = linkedBars(diagram);
      const bar = (state: TaskState, fill: string) =>
        linked.has(state) ? adjustForContrast(fill, LINK_INK, undefined, 1) : fill;
      const [taskInk, task] = sharedInk(p, { taskBkgColor: bar("task", p.primary) });
      // Active and done tasks share one ink, which also writes the label beside a short active bar.
      const stateFills = [bar("active", p.secondary), bar("done", p.tertiary)];
      const surfaces = [...stateFills, background];
      // On a dark page, a pale bar leaves no ink that is ideal in both places.
      const isBetween =
        !p.anyPage && isDarkColor(background) && (linked.has("active") || linked.has("done"));
      const stateInk = p.anyPage
        ? pageText
        : isBetween
          ? p.between(outside, "#ffffff")
          : ([outside, p.shared(stateFills)].find((ink) =>
              surfaces.every((fill) => passesContrast(ink, fill))
            ) ?? body);
      const [active, done] = stateFills.map((fill) =>
        p.anyPage || isBetween ? p.carry(fill, stateInk) : p.fit(fill, stateInk)
      );
      const crit = bar("crit", "#dc2626");
      return {
        sectionBkgColor: sections[0],
        altSectionBkgColor: sections[1],
        sectionBkgColor2: sections[2],
        ...task,
        taskTextColor: taskInk,
        taskBorderColor: primaryBorder,
        taskTextOutsideColor: outside,
        taskTextDarkColor: stateInk,
        activeTaskBkgColor: active,
        activeTaskBorderColor: primaryBorder,
        doneTaskBkgColor: done,
        doneTaskBorderColor: primaryBorder,
        critBkgColor: crit,
        critBorderColor: "#7f1d1d",
        critTextColor: p.on(crit),
        gridColor: lineColor,
        todayLineColor: lineColor,
        // Outside labels run over the days off, which a section band can cover too, so aim a little
        // above AA. A faint gray shows on a light and a dark page.
        excludeBkgColor: p.anyPage ? faint("#808080") : adjustForContrast(p.tertiary, outside, 5),
        // Also the color of the marker's label.
        vertLineColor: p.anyPage ? title : p.accent(primaryBorder),
      };
    }

    case "journey": {
      const order = [p.primary, p.secondary, p.tertiary, p.mainBkg];
      return {
        ...slots("fillType", 8, (i) => (p.anyPage ? p.carry : p.fit)(order[i % order.length])),
        ...slots("actor", 6, at(p.chart(6))),
        // Mermaid draws the eyes and the mouth in this gray.
        faceColor: p.fit(p.tertiary, "#666666"),
      };
    }

    case "pie": {
      const { ink, legend, slices } = pie();
      return {
        ...slots("pie", 12, at(slices, 1), 1),
        // Opaque, so that the slices are the colors the ink was chosen for.
        pieOpacity: "1",
        pieStrokeColor: p.anyPage ? "transparent" : background,
        pieOuterStrokeColor: lineColor,
        pieTitleTextColor: title,
        pieSectionTextColor: ink,
        pieLegendTextColor: legend,
      };
    }

    case "gitGraph": {
      const lane = at(p.chart(8));
      return {
        ...slots("git", 8, lane),
        ...slots("gitBranchLabel", 8, (i) => p.on(lane(i))),
        commitLabelColor: title,
        // Drawn half transparent, so on an unknown page it would only dull the label.
        commitLabelBackground: p.anyPage ? "transparent" : background,
        tagLabelBackground: p.mainBkg,
        tagLabelBorder: lineColor,
        tagLabelColor: p.on(p.mainBkg),
      };
    }

    case "quadrantChart": {
      // Point labels cross all four quadrants, so the four share one ink.
      const fills = [p.primary, p.secondary, p.tertiary, p.mainBkg].map((fill) => p.fit(fill));
      return {
        ...Object.fromEntries(
          fills.flatMap((fill, i) => [
            [`quadrant${i + 1}Fill`, fill],
            [`quadrant${i + 1}TextFill`, body],
          ])
        ),
        quadrantTitleFill: title,
        quadrantPointFill: lineColor,
        quadrantPointTextFill: body,
        quadrantXAxisTextFill: pageText,
        quadrantYAxisTextFill: pageText,
      };
    }

    case "timeline": {
      const order = [
        p.primary,
        p.secondary,
        p.tertiary,
        lineColor,
        nodeBorder,
        p.clusterBkg,
        p.mainBkg,
      ];
      return scaleSlots(p, (i) => order[i % order.length]);
    }

    case "mindmap": {
      // Branches take slots 1 to 11. The root has its own two variables.
      const branches = Object.entries(scaleSlots(p, p.hue)).filter(([key]) => !/\D0$/.test(key));
      const root = p.hue(0);
      return { ...Object.fromEntries(branches), git0: root, gitBranchLabel0: p.on(root) };
    }

    case "kanban":
      return {
        ...slots("kanbanColumn", 12, p.soft),
        ...slots("kanbanColumnLabel", 12, () => body),
        ...slots("kanbanColumnStroke", 12, p.hue),
        kanbanColumnOutlined: "true",
      };

    case "block":
      return { mainBkg: p.mainBkg, nodeBorder, lineColor, clusterBkg: p.clusterBkg };

    case "xychart": {
      // Mermaid draws all chart text in primaryTextColor, on the page and inside the bars.
      const { primaryText } = p;
      // The chart paints the theme's background behind itself, whatever the page is.
      const barInk = isDarkColor(background) ? background : "#ffffff";
      const series = p.chart(10, { ink: barInk }, [background]);
      const chartTitle = p.accent(titleColor);
      const onPage: Record<string, string> = passesContrast(primaryText, background)
        ? {}
        : {
            titleColor: chartTitle,
            legendTextColor: body,
            xAxisTitleColor: chartTitle,
            xAxisLabelColor: body,
            xAxisTickColor: lineColor,
            xAxisLineColor: lineColor,
            yAxisTitleColor: chartTitle,
            yAxisLabelColor: body,
            yAxisTickColor: lineColor,
            yAxisLineColor: lineColor,
          };
      const inBar = { dataLabelColor: barInk, dataLabelOutsideColor: body };
      return { xyChart: { plotColorPalette: series.join(","), ...onPage, ...inBar } };
    }

    case "c4Diagram": {
      const external = mix(background, lineColor, 0.25);
      const [ink, fills] = sharedInk(p, {
        c4PersonBgColor: p.primary,
        c4SystemBgColor: p.secondary,
        c4ContainerBgColor: p.tertiary,
        c4ComponentBgColor: p.mainBkg,
        c4ExternalPersonBgColor: external,
        c4ExternalSystemBgColor: external,
        c4ExternalContainerBgColor: external,
        c4ExternalComponentBgColor: external,
      });
      const borders = Object.fromEntries(
        ["Person", "System", "Container", "Component"].flatMap((kind, i) => [
          [`c4${kind}BorderColor`, i === 0 ? primaryBorder : nodeBorder],
          [`c4External${kind}BorderColor`, lineColor],
        ])
      );
      // c4-beta writes each kind's text straight on the page, inside an outline.
      const kinds = Object.fromEntries(
        [
          "Person",
          "SoftwareSystem",
          "Container",
          "Component",
          "InfrastructureNode",
          "External",
        ].flatMap((kind) => [
          [`c4${kind}Color`, kind === "External" ? pageText : title],
          [`c4${kind}Border`, kind === "External" ? lineColor : nodeBorder],
        ])
      );
      return {
        ...fills,
        ...borders,
        ...kinds,
        c4ElementTextColor: ink,
        // For a fill that the author chose or that Mermaid mixed. It takes the ink that reads better.
        // The first ink is the theme's own, so a fill in the middle can stay a little below AA.
        c4ElementAltTextColor: isDarkColor(ink) ? "#ffffff" : "#000000",
        c4RelationColor: lineColor,
        c4TitleColor: title,
        c4BoundaryColor: p.anyPage ? inkForAnyPage(lineColor) : p.accent(lineColor),
        c4EdgeLabelBackground: edgeLabelBkg,
        c4EdgeLabelColor: p.on(edgeLabelBkg, body),
      };
    }

    case "requirementDiagram":
      return {
        requirementBackground: mainFill,
        requirementBorderColor: nodeBorder,
        requirementTextColor: body,
        relationColor: lineColor,
        relationLabelBackground: edgeLabelBkg,
        relationLabelColor: labelInk,
      };

    case "architectureBeta":
      return {
        archEdgeColor: lineColor,
        archEdgeArrowColor: lineColor,
        archGroupBorderColor: primaryBorder,
      };

    case "packet":
      return {
        packetBlockFillColor: mainFill,
        packetBlockStrokeColor: lineColor,
        packetLabelColor: body,
        packetStartByteColor: pageText,
        packetEndByteColor: pageText,
        packetTitleColor: title,
      };

    case "treemap":
      return {
        ...slots("cScale", 12, at(p.tints(12))),
        ...slots("cScalePeer", 12, at(p.chart(12))),
        ...slots("cScaleLabel", 12, () => body),
        ...slots("cScaleLeafLabel", 12, () => body),
        treemapSectionFillOpacity: "1",
        treemapLeafFillOpacity: "1",
        // Leaves outside a section have no fill of their own.
        treemapLeafLabelColor: pageText,
        treemapTitleColor: title,
      };

    case "venn": {
      // Mermaid names each circle in its own color, 30 points lighter on a background it calls
      // dark (a luminance under a half) and 30 points darker on any other.
      const shift = (contrastRatioOf(background, "#000000") ?? 21) < 11 ? 0.3 : -0.3;
      const circles = p
        .chart(8)
        .map((color) => (p.anyPage ? fillForShiftedInk(color, shift) : color));
      return {
        ...slots("venn", 8, at(circles, 1), 1),
        vennTitleTextColor: title,
        vennSetTextColor: pageText,
      };
    }

    case "wardley":
      return {
        wardleyBackgroundColor: background,
        wardleyAxisColor: lineColor,
        wardleyAxisTextColor: body,
        wardleyGridColor: mix(background, lineColor, 0.25),
        wardleyComponentFill: mainFill,
        wardleyComponentStroke: lineColor,
        wardleyComponentLabelColor: body,
        wardleyLinkStroke: lineColor,
        wardleyEvolutionStroke: p.accent(titleColor),
        wardleyAnnotationStroke: lineColor,
        wardleyAnnotationTextColor: body,
        wardleyAnnotationFill: mainFill,
      };

    case "treeView":
      return {
        treeViewLabelColor: pageText,
        // Folder names and descriptions also sit on highlighted rows.
        treeViewDirLabelColor: p.anyPage ? title : p.accent(title, mainFill),
        treeViewLineColor: lineColor,
        treeViewIconColor: p.accent(lineColor),
        treeViewDescriptionColor: p.anyPage
          ? pageText
          : p.accent(p.accent(mix(body, background, 0.25)), mainFill),
        treeViewHighlightBg: p.anyPage ? p.carry(p.mainBkg) : mainFill,
        treeViewHighlightStroke: lineColor,
      };

    case "zenuml": {
      const actorBkg = p.fit(p.tertiary);
      return {
        zenumlFrameBkg: background,
        zenumlFrameBorder: nodeBorder,
        zenumlActorBkg: actorBkg,
        zenumlActorBorder: primaryBorder,
        zenumlActorTextColor: body,
        zenumlSequenceColor: body,
        zenumlCommentColor: body,
        zenumlLifelineColor: lineColor,
        zenumlMessageColor: lineColor,
        zenumlMessageTextColor: body,
        zenumlActivationBkg: mainFill,
        zenumlActivationBorder: nodeBorder,
        zenumlFragmentBkg: mainFill,
        zenumlFragmentBorder: nodeBorder,
        zenumlFragmentTextColor: body,
        zenumlDividerTextColor: body,
        zenumlDividerBkg: clusterFill,
        zenumlDividerBorder: nodeBorder,
        zenumlStarterColor: lineColor,
      };
    }

    case "radar":
      return {
        ...slots("cScale", 12, at(p.chart(12))),
        radarAxisColor: lineColor,
        radarGraticuleColor: lineColor,
      };

    case "eventModeling": {
      const [fills, strokes] = [p.tints(5), p.chart(5)];
      return {
        ...Object.fromEntries(
          EVENT_MODEL_KINDS.flatMap((kind, i) => [
            [`em${kind}Fill`, fills[i]],
            [`em${kind}Stroke`, strokes[i]],
          ])
        ),
        emSwimlaneBackgroundOdd: clusterFill,
        emSwimlaneBackgroundStroke: mix(background, lineColor, 0.25),
        emRelationStroke: lineColor,
        emArrowhead: lineColor,
        emTextColor: body,
        emSwimlaneLabelColor: p.accent(titleColor, clusterFill),
      };
    }

    case "cynefin":
      return {
        ...Object.fromEntries(
          ["Complex", "Complicated", "Chaotic", "Clear", "Confusion"].map((domain, i) => [
            `cynefin${domain}Bg`,
            // A faint tint, because labels on it have to read on a light and a dark page.
            p.anyPage ? faint(p.hue(i)) : p.soft(i),
          ])
        ),
        cynefinBoundaryColor: lineColor,
        cynefinCliffColor: adjustForContrast(
          isDarkColor(background) ? "#ff6b6b" : "#8b0000",
          background,
          3
        ),
        cynefinArrowColor: lineColor,
        cynefinTextColor: pageText,
        cynefinLabelColor: pageText,
      };

    case "railroad":
      return {
        railroadTerminalFill: clusterFill,
        railroadTerminalStroke: nodeBorder,
        railroadTerminalTextColor: body,
        railroadNonTerminalFill: mainFill,
        railroadNonTerminalStroke: primaryBorder,
        railroadNonTerminalTextColor: body,
        railroadLineColor: lineColor,
        railroadMarkerFill: lineColor,
        railroadSpecialFill: p.fit(p.tertiary),
        railroadSpecialStroke: nodeBorder,
        railroadRuleNameColor: title,
      };

    case "ishikawa":
      // One color writes in the boxes and beside the bones.
      return p.splitsText ? { textColor: p.between(body, p.mainBkg) } : {};

    case "usecase":
      return {
        usecaseActorBkg: mainFill,
        usecaseActorBorder: primaryBorder,
        // Mermaid writes on these, and names the actors, in the palette's own text color.
        usecaseBkg: p.anyPage ? p.carry(p.mainBkg) : p.fit(p.mainBkg, p.primaryText),
        usecaseBorder: nodeBorder,
        usecaseBoundaryBkg: clusterFill,
        usecaseBoundaryBorder: lineColor,
        usecaseIncludeLine: lineColor,
        usecaseExtendLine: nodeBorder,
        usecaseEdgeLabelBackground: edgeLabelBkg,
        usecaseEdgeLabelColor: labelInk,
        ...note,
      };

    case "agentflow":
      return {
        flowContainerStroke: primaryBorder,
        agentflowEdgeLabelBackground: edgeLabelBkg,
        agentflowEdgeLabelColor: labelInk,
      };

    case "json": {
      const box = mainFill;
      return {
        // The base theme has no fill palette, so boxes at every depth take slot 0.
        jsonHeaderBkg0: p.soft(0),
        jsonBorder0: p.hue(0),
        jsonHeaderTextColor: body,
        jsonBoxBkg: box,
        jsonRowSeparator: mix(box, primaryBorder, 0.2),
        jsonKeyColor: p.accent(titleColor, box),
        jsonStringColor: body,
        jsonNumberColor: p.accent(lineColor, box),
        jsonBooleanColor: p.accent(nodeBorder, box),
        jsonNullColor: p.accent(mix(body, box, 0.25), box),
        jsonSummaryColor: p.accent(mix(body, box, 0.25), box),
        jsonSwatchBorder: primaryBorder,
        jsonEdgeColor: lineColor,
        jsonCollapsedColor: p.accent(lineColor, box),
      };
    }

    default:
      return {};
  }
}

/**
 * Names that Mermaid 10 to 12 read and Mermaid 13 does not. The rest of the overlay works in all
 * four versions. Measured by changing one variable at a time in 10.9.8, 11.17.2 and 12.4.1.
 */
function olderNames(p: Roles, family: DiagramFamily): Overlay {
  const { background, lineColor, nodeBorder, primaryBorder, body } = p;
  switch (family) {
    case "erDiagram":
      return {
        attributeBackgroundColorOdd: p.mainBkg,
        attributeBackgroundColorEven: p.stripe,
      };
    case "stateDiagram":
      return {
        innerEndBackground: nodeBorder,
        specialStateColor: lineColor,
        labelBackgroundColor: background,
      };
    case "kanban":
      // Columns are drawn ten points lighter than their color, so a light label needs more room.
      return {
        ...slots("cScale", 12, (i) => adjustForContrast(p.soft(i), body, 7)),
        ...slots("cScaleLabel", 12, () => body),
      };
    case "radar":
      return { radar: { axisColor: lineColor, graticuleColor: lineColor } };
    case "packet":
      // The blocks are light gray with black labels, and the numbers are black. No theme changes that.
      return { packet: { titleColor: p.pageTitle } };
    case "railroad":
      return { secondBkg: p.fit(p.clusterBkg), secondaryTextColor: body };
    case "treeView":
      return { treeView: { labelColor: p.pageText, lineColor } };
    case "cynefin": {
      const tint = (index: number) => faint(p.hue(index));
      return {
        cynefin: {
          complexBg: tint(0),
          complicatedBg: tint(1),
          chaoticBg: tint(2),
          clearBg: tint(3),
          confusionBg: tint(4),
          boundaryColor: lineColor,
          arrowColor: lineColor,
          textColor: p.pageText,
          labelColor: p.pageText,
        },
      };
    }
    case "usecase":
      return { actorTextColor: p.pageText };
    case "eventModeling": {
      // These versions write every label in black, so Mermaid 13 has to do the same on these fills.
      const black = "#000000";
      const fills = p.tints(5).map((fill) => adjustForContrast(fill, black));
      return {
        ...Object.fromEntries(EVENT_MODEL_KINDS.map((kind, i) => [`em${kind}Fill`, fills[i]])),
        emTextColor: black,
      };
    }
    case "c4Diagram":
      return { personBkg: p.primary, personBorder: primaryBorder };
    default:
      return {};
  }
}

/** Mermaid 10 to 12 color C4 shapes from `config.c4`, and write on them in white. */
export function olderC4Colors(palette: Palette): Record<string, string> {
  const p = paletteRoles(palette);
  const white = "#ffffff";
  // C4 goes from a dark person to a light component, and draws what is outside in gray.
  const kinds = Object.entries({ person: 10, system: 7.5, container: 5.8, component: 4.5 }).map(
    ([kind, contrast]) => ({
      kind,
      fill: adjustForContrast(mix(white, p.lineColor, 0.2), white, contrast),
    })
  );
  const external = adjustForContrast(mix("#cccccc", p.lineColor, 0.1), white);
  return Object.fromEntries(
    kinds.flatMap(({ kind, fill }) =>
      ["", "_db", "_queue"]
        // A person has no database or queue form.
        .filter((form) => kind !== "person" || form === "")
        .flatMap((form) => [
          [`${kind}${form}_bg_color`, fill],
          [`${kind}${form}_border_color`, p.primaryBorder],
          [`external_${kind}${form}_bg_color`, external],
          [`external_${kind}${form}_border_color`, p.lineColor],
        ])
    )
  );
}

/**
 * Theme variables for one diagram type.
 *
 * A palette holds only the colors that every diagram type shares. This maps them to the
 * variables a type reads on its own, and picks an ink that can be read on every fill, so a
 * sequence, state or chart diagram looks like part of the theme.
 *
 * Every target but Mermaid 13 also gets the names that older versions read. `diagram` is the code
 * to theme, for a type whose colors depend on what it draws. `config` holds the author's settings,
 * for a type where they move text onto another surface. `version` is the Mermaid version of a named
 * host, where it is known.
 */
export function familyThemeOverlay(
  palette: Palette,
  family: DiagramFamily,
  target: MermaidConfigTarget = "legacy",
  diagram = "",
  config: SettingMap = {},
  version?: string
): Overlay {
  const p = paletteRoles(palette, target === "legacy");
  return {
    // Mermaid writes text in one color, on nodes and on the page.
    ...(p.splitsText && { textColor: p.body, nodeTextColor: p.on(p.mainBkg) }),
    ...overlay(p, family, diagram, () => pieInks(p, config, target, version)),
    ...(target !== "mermaid-13" && olderNames(p, family)),
  };
}

/** The type name on a folded diagram block, which Mermaid writes in the color of a faint line. */
export function foldedLabelColor(palette: Palette, target: MermaidConfigTarget): string {
  return paletteRoles(palette, target === "legacy").pageText;
}

/** What the Neo look paints in other places than Classic. `isNeoTheme` is for Mermaid 13. */
export function neoColors(palette: Palette, family: DiagramFamily, isNeoTheme: boolean): Overlay {
  const p = paletteRoles(palette);
  switch (family) {
    case "flowchart":
    case "swimlane":
    case "classDiagram":
      // Neo outlines groups in gray unless the palette has a color for it.
      return { tertiaryBorderColor: p.nodeBorder };
    case "mindmap": {
      // The root gets the border and the label of a branch.
      const root = p.hue(0);
      return { cScale0: root, cScaleLabel0: p.on(root) };
    }
    case "gitGraph": {
      if (!isNeoTheme) return {};
      // Branch names are in node boxes, not on the lanes. The first one and commits share an ink.
      const box = p.mainBkg;
      const lane = at(p.chart(8));
      const ink = [p.nodeBorder, p.titleColor, p.body].find(
        (color) => passesContrast(color, box) && passesContrast(color, p.background)
      );
      return {
        ...slots("gitBranchLabel", 7, (i) => adjustForContrast(lane(i), box), 1),
        gitTextInk: ink ?? p.on(box),
      };
    }
    default:
      return {};
  }
}

type SharedInk = "textColor" | "titleColor" | "primaryTextColor" | "nodeTextColor";
const BOTH: readonly SharedInk[] = ["textColor", "titleColor"];
/** Nodes have a color of their own, which leaves `textColor` for the title. */
const TITLE: readonly SharedInk[] = ["textColor", "nodeTextColor"];
/**
 * Types that write on the page in a text color that every type shares. Class, state and ER diagrams
 * are left out. Mermaid 10 to 12 use the color inside their shapes, which have the theme's own fill.
 */
const SHARED_PAGE_TEXT: Partial<Record<DiagramFamily, readonly SharedInk[]>> = {
  agentflow: [...TITLE, "titleColor"],
  architectureBeta: BOTH,
  c4Diagram: BOTH,
  flowchart: TITLE,
  gantt: BOTH,
  info: ["textColor"],
  ishikawa: BOTH,
  journey: ["textColor"],
  radar: BOTH,
  railroad: ["titleColor"],
  requirementDiagram: ["textColor"],
  sankey: ["textColor"],
  sequenceDiagram: ["textColor"],
  swimlane: TITLE,
  timeline: BOTH,
  treemap: ["titleColor"],
  usecase: ["primaryTextColor"],
  venn: BOTH,
};

/** True when text that this type draws outside its shapes reads on a light and a dark page. */
export function readsOnAnyPage(family: DiagramFamily): boolean {
  // Mermaid 10 to 12 write C4 relations in a gray that no theme changes.
  if (family === "c4Diagram") return false;
  return (
    family in SHARED_PAGE_TEXT ||
    ["pie", "quadrantChart", "gitGraph", "cynefin", "treeView"].includes(family)
  );
}

/** Those colors for a host whose page can be light or dark. They replace the palette's own. */
export function pageTextColors(palette: Palette, family: DiagramFamily): Record<string, string> {
  const { pageText, pageTitle, nodeText } = paletteRoles(palette, true);
  const inks: Record<SharedInk, string> = {
    textColor: pageText,
    titleColor: pageTitle,
    primaryTextColor: pageText,
    nodeTextColor: nodeText,
  };
  return Object.fromEntries((SHARED_PAGE_TEXT[family] ?? []).map((key) => [key, inks[key]]));
}

const SANKEY_ROW = /^[^\S\n]*(?!%%)("(?:[^"]|"")*"|[^,"\n]*),[^\S\n]*("(?:[^"]|"")*"|[^,"\n]*),/gm;

/** Node names from the CSV rows of a sankey body, as Mermaid reads them. */
export function sankeyNodeNames(body: string): string[] {
  const names = [...body.matchAll(SANKEY_ROW)].flatMap((row) =>
    [row[1], row[2]].map((field) => {
      const text = field.trim();
      return (text.startsWith('"') ? text.slice(1, -1).replaceAll('""', '"') : text).trim();
    })
  );
  return [...new Set(names)].filter(Boolean);
}
