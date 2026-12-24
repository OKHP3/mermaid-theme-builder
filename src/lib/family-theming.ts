import type { Palette } from "./palettes";
import type { DiagramFamily } from "./detector";
import { chartColors } from "./chart-colors";
import {
  adjustForContrast,
  contrastRatio,
  DARK_PAGE,
  fillForShiftedInk,
  inkForAnyPage,
  isDarkColor,
  LIGHT_PAGE,
  parseColor,
  passesContrast,
  readableInk,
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
  /** Plain text on the page. */
  const body = accent(find("textColor") ?? primaryText);
  /** The same, for text that a diagram type draws outside its shapes. */
  const pageText = anyPage ? inkForAnyPage(body) : body;
  const pageTitle = anyPage ? inkForAnyPage(titleColor) : accent(titleColor);
  /** A fill that `ink` can be read on. */
  const fit = (fill: string, ink = body) => adjustForContrast(fill, ink);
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
    const shows = (contrastRatio(color, background) ?? 21) >= 1.5;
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
  /** Text for the inside of a chart color. */
  const chartInk = !anyPage && isDarkColor(background) ? background : "#ffffff";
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
  if ((contrastRatio(inks.cScaleLabel11, p.background) ?? 21) < 3) inks.cScaleLabel11 = p.body;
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

function overlay(p: Roles, family: DiagramFamily): Overlay {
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
      // An `actor` is a stick figure with its name on the page, so actor text must read on both.
      const actor = p.boxAndPage([p.primaryText]);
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
        activationBkgColor: p.anyPage ? p.secondary : p.fit(p.secondary, title),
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
        rowEven: p.tertiary,
        erEdgeLabelBackground: background,
        erEdgeLabelColor: p.accent(titleColor),
      };

    case "classDiagram":
      return { classText: p.on(p.mainBkg), classEdgeLabelColor: labelInk, ...note };

    case "gantt": {
      // Section bands are drawn at 20% over the page. Their titles and outside labels sit on them.
      // A band gives way only where it, and not the title color itself, causes the failure. On an
      // unknown page no band color suits both a light and a dark one, so there are none.
      const sections = [p.mainBkg, p.tertiary, p.secondary].map((fill) => {
        if (p.anyPage) return "transparent";
        return passesContrast(titleColor, background) &&
          !passesContrast(titleColor, mix(background, fill, 0.2))
          ? background
          : fill;
      });
      const outside = p.anyPage
        ? title
        : sections.reduce((ink, fill) => adjustForContrast(ink, mix(background, fill, 0.2)), title);
      const [taskInk, task] = sharedInk(p, { taskBkgColor: p.primary });
      // Active and done tasks share one ink. Keep the title color where it reads on both.
      const stateFills = [p.secondary, p.tertiary];
      const stateInk = stateFills.every((fill) => passesContrast(outside, fill))
        ? outside
        : p.shared(stateFills);
      const crit = "#dc2626";
      return {
        sectionBkgColor: sections[0],
        altSectionBkgColor: sections[1],
        sectionBkgColor2: sections[2],
        ...task,
        taskTextColor: taskInk,
        taskBorderColor: primaryBorder,
        taskTextOutsideColor: outside,
        taskTextDarkColor: stateInk,
        activeTaskBkgColor: p.fit(p.secondary, stateInk),
        activeTaskBorderColor: primaryBorder,
        doneTaskBkgColor: p.fit(p.tertiary, stateInk),
        doneTaskBorderColor: primaryBorder,
        critBkgColor: crit,
        critBorderColor: "#7f1d1d",
        critTextColor: p.on(crit),
        gridColor: lineColor,
        todayLineColor: lineColor,
        // Outside labels run over the days off, which a section band can cover too, so aim a little
        // above AA. Gray at 20% shows on a light and a dark page.
        excludeBkgColor: p.anyPage ? "#80808033" : adjustForContrast(p.tertiary, outside, 5),
        // Also the color of the marker's label.
        vertLineColor: p.anyPage ? title : p.accent(primaryBorder),
      };
    }

    case "journey": {
      const order = [p.primary, p.secondary, p.tertiary, p.mainBkg];
      return {
        ...slots("fillType", 8, (i) => p.fit(order[i % order.length])),
        ...slots("actor", 6, at(p.chart(6))),
        // Mermaid draws the eyes and the mouth in this gray.
        faceColor: p.fit(p.tertiary, "#666666"),
      };
    }

    case "pie":
      return {
        ...slots("pie", 12, at(p.chart(12, { ink: p.chartInk }), 1), 1),
        // Opaque, so that the slices are the colors the ink was chosen for.
        pieOpacity: "1",
        pieStrokeColor: p.anyPage ? "transparent" : background,
        pieOuterStrokeColor: lineColor,
        pieTitleTextColor: title,
        pieSectionTextColor: p.chartInk,
        pieLegendTextColor: title,
      };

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
        c4RelationColor: lineColor,
        c4TitleColor: title,
        c4BoundaryColor: p.accent(lineColor),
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
        treemapTitleColor: title,
      };

    case "venn": {
      // Mermaid names each circle in its own color, 30 points lighter on a background it calls
      // dark (a luminance under a half) and 30 points darker on any other.
      const shift = (contrastRatio(background, "#000000") ?? 21) < 11 ? 0.3 : -0.3;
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
        treeViewDirLabelColor: title,
        treeViewLineColor: lineColor,
        treeViewIconColor: p.accent(lineColor),
        // Descriptions also sit on highlighted rows.
        treeViewDescriptionColor: p.anyPage
          ? pageText
          : p.accent(p.accent(mix(body, background, 0.25)), mainFill),
        treeViewHighlightBg: mainFill,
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
            p.soft(i),
          ])
        ),
        cynefinBoundaryColor: lineColor,
        cynefinCliffColor: adjustForContrast(
          isDarkColor(background) ? "#ff6b6b" : "#8b0000",
          background,
          3
        ),
        cynefinArrowColor: lineColor,
        cynefinTextColor: body,
        cynefinLabelColor: body,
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

    case "usecase":
      return {
        usecaseActorBkg: mainFill,
        usecaseActorBorder: primaryBorder,
        usecaseBkg: mainFill,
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
        attributeBackgroundColorEven: p.tertiary,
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
    case "railroad":
      return { secondBkg: p.fit(p.clusterBkg), secondaryTextColor: body };
    case "treeView":
      return { treeView: { labelColor: p.pageText, lineColor } };
    case "cynefin": {
      // A faint tint, because labels on it have to read on a light and a dark page.
      const tint = (index: number) => `${p.hue(index)}1f`;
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
 * Every target but Mermaid 13 also gets the names that older versions read.
 */
export function familyThemeOverlay(
  palette: Palette,
  family: DiagramFamily,
  target: MermaidConfigTarget = "legacy"
) {
  const p = paletteRoles(palette, target === "legacy");
  return target === "mermaid-13"
    ? overlay(p, family)
    : { ...overlay(p, family), ...olderNames(p, family) };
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

const BOTH = ["textColor", "titleColor"] as const;
/**
 * Types that write on the page in a text color that every type shares. Types that use the color
 * mostly inside shapes are left out, because a shape needs the theme's own.
 */
const SHARED_PAGE_TEXT: Partial<Record<DiagramFamily, readonly (typeof BOTH)[number][]>> = {
  architectureBeta: BOTH,
  c4Diagram: BOTH,
  gantt: BOTH,
  info: ["textColor"],
  ishikawa: BOTH,
  journey: ["titleColor"],
  radar: BOTH,
  railroad: ["titleColor"],
  sankey: ["textColor"],
  timeline: BOTH,
  treemap: ["titleColor"],
  venn: BOTH,
};

/** True when text that this type draws outside its shapes reads on a light and a dark page. */
export function readsOnAnyPage(family: DiagramFamily): boolean {
  return (
    family in SHARED_PAGE_TEXT ||
    [
      "sequenceDiagram",
      "pie",
      "quadrantChart",
      "gitGraph",
      "cynefin",
      "treeView",
      "usecase",
    ].includes(family)
  );
}

/** Those colors for a host whose page can be light or dark. They replace the palette's own. */
export function pageTextColors(palette: Palette, family: DiagramFamily): Record<string, string> {
  const { pageText, pageTitle } = paletteRoles(palette, true);
  const inks = { textColor: pageText, titleColor: pageTitle };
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
