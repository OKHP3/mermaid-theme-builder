import type { Palette } from "./palettes";
import type { DiagramFamily } from "./detector";
import {
  adjustForContrast,
  contrastRatio,
  isDarkColor,
  parseColor,
  passesContrast,
  readableInk,
} from "./contrast";

export type ThemeVariableValue = string | Record<string, string>;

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

function paletteRoles(palette: Palette) {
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
    boxAndPage,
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
    fit,
    shared,
    hue,
    soft,
  };
}

type Roles = ReturnType<typeof paletteRoles>;

/** Sankey reads no theme variables, only colors in `config.sankey`. */
export function sankeyColors(palette: Palette, names: string[]) {
  const { soft, background, lineColor } = paletteRoles(palette);
  return {
    nodeColors: Object.fromEntries(names.map((name, index) => [name, soft(index)])),
    // Links are multiplied over the labels. On a dark page the accent dims them least.
    ...(isDarkColor(background) ? { linkColor: lineColor } : {}),
  };
}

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

function mermaid13Overlay(p: Roles, family: DiagramFamily): Overlay | undefined {
  const { background, lineColor, nodeBorder, primaryBorder, titleColor, edgeLabelBkg, body } = p;
  const title = p.accent(titleColor);
  const labelInk = p.accent(titleColor, edgeLabelBkg);
  const mainFill = p.fit(p.mainBkg);
  const clusterFill = p.fit(p.clusterBkg);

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
        noteBkgColor: p.tertiary,
        noteBorderColor: primaryBorder,
        noteTextColor: p.on(p.tertiary, titleColor),
        activationBkgColor: p.secondary,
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
      return { classText: p.on(p.mainBkg), classEdgeLabelColor: labelInk };

    case "gantt": {
      // Section bands are drawn at 20% over the page. Their titles and outside labels sit on them.
      // A band gives way only where it, and not the title color itself, causes the failure.
      const sections = [p.mainBkg, p.tertiary, p.secondary].map((fill) =>
        passesContrast(titleColor, background) &&
        !passesContrast(titleColor, mix(background, fill, 0.2))
          ? background
          : fill
      );
      const outside = sections.reduce(
        (ink, fill) => adjustForContrast(ink, mix(background, fill, 0.2)),
        title
      );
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
        excludeBkgColor: p.tertiary,
      };
    }

    case "journey": {
      const order = [p.primary, p.secondary, p.tertiary, p.mainBkg];
      return slots("fillType", 8, (i) => p.fit(order[i % order.length]));
    }

    case "pie": {
      const order = [p.primary, p.secondary, p.tertiary, lineColor, nodeBorder];
      const ink = p.shared(order);
      return {
        ...slots("pie", 12, (i) => p.fit(order[i - 1] ?? p.hue(i - 1), ink), 1),
        // Opaque, so that the slices are the colors the ink was chosen for.
        pieOpacity: "1",
        pieStrokeColor: lineColor,
        pieOuterStrokeColor: lineColor,
        pieTitleTextColor: title,
        pieSectionTextColor: ink,
        pieLegendTextColor: title,
      };
    }

    case "gitGraph": {
      const order = [p.primary, p.secondary, lineColor, nodeBorder];
      const lane = (i: number) => order[i] ?? p.hue(i);
      return {
        ...slots("git", 8, lane),
        ...slots("gitBranchLabel", 8, (i) => p.on(lane(i))),
        commitLabelColor: title,
        commitLabelBackground: background,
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
        quadrantXAxisTextFill: body,
        quadrantYAxisTextFill: body,
      };
    }

    case "timeline": {
      const order = Object.values(sharedOverlay(p, "timeline")) as string[];
      return scaleSlots(p, (i) => order[i]);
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
      const { primaryText, primary } = p;
      const shared = sharedOverlay(p, "xychart").xyChart as Record<string, string>;
      const onPage: Record<string, string> = passesContrast(primaryText, background)
        ? {}
        : {
            titleColor: title,
            legendTextColor: body,
            xAxisTitleColor: title,
            xAxisLabelColor: body,
            xAxisTickColor: lineColor,
            xAxisLineColor: lineColor,
            yAxisTitleColor: title,
            yAxisLabelColor: body,
            yAxisTickColor: lineColor,
            yAxisLineColor: lineColor,
          };
      // Its own fallback inside a bar is a near-black.
      const barInk = passesContrast(primaryText, primary) ? primaryText : "#131300";
      const inBar: Record<string, string> = passesContrast(barInk, primary)
        ? {}
        : { dataLabelColor: p.on(primary), dataLabelOutsideColor: body };
      return { xyChart: { ...shared, ...onPage, ...inBar } };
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
          [`c4${kind}Color`, kind === "External" ? body : title],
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
        packetStartByteColor: body,
        packetEndByteColor: body,
        packetTitleColor: title,
      };

    case "treemap":
      return {
        ...slots("cScale", 12, p.soft),
        ...slots("cScalePeer", 12, p.hue),
        ...slots("cScaleLabel", 12, () => body),
        ...slots("cScaleLeafLabel", 12, () => body),
        treemapSectionFillOpacity: "1",
        treemapLeafFillOpacity: "1",
        treemapTitleColor: title,
      };

    case "venn": {
      // Mermaid moves each circle's color 30 points away from the page for its label.
      return {
        ...slots("venn", 8, (i) => adjustForContrast(p.hue(i - 1), background, 3), 1),
        vennTitleTextColor: title,
        vennSetTextColor: body,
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
        treeViewLabelColor: body,
        treeViewDirLabelColor: title,
        treeViewLineColor: lineColor,
        treeViewIconColor: p.accent(lineColor),
        // Descriptions also sit on highlighted rows.
        treeViewDescriptionColor: p.accent(p.accent(mix(body, background, 0.25)), mainFill),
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
        ...slots("cScale", 12, p.hue),
        radarAxisColor: lineColor,
        radarGraticuleColor: lineColor,
      };

    case "eventModeling": {
      const kinds = ["Ui", "Processor", "ReadModel", "Command", "Event"];
      return {
        ...Object.fromEntries(
          kinds.flatMap((kind, i) => [
            [`em${kind}Fill`, p.soft(i)],
            [`em${kind}Stroke`, p.hue(i)],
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
      return undefined;
  }
}

/**
 * Per-family themeVariables overlays.
 *
 * Mermaid's `themeVariables` set varies by diagram family. The base palette
 * exposes only the universal flowchart-centric tokens; this function maps
 * those tokens to the additional family-specific variables Mermaid honors,
 * so a sequence/state/ER/class/gantt diagram looks intentional rather than
 * accidentally mixed with default Mermaid colors.
 *
 * All keys here are documented Mermaid theme variables. See:
 *   https://mermaid.js.org/config/theming.html
 */
export function familyThemeOverlay(palette: Palette, family: DiagramFamily, mermaid13 = false) {
  const p = paletteRoles(palette);
  const native = mermaid13 ? mermaid13Overlay(p, family) : undefined;
  return native ?? sharedOverlay(p, family);
}

/** Variables for legacy hosts. */
function sharedOverlay(p: Roles, family: DiagramFamily): Overlay {
  const {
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
    on,
  } = p;
  const title = p.accent(titleColor);

  switch (family) {
    case "sequenceDiagram":
      return {
        actorBkg: primary,
        actorBorder: primaryBorder,
        actorTextColor: on(primary),
        actorLineColor: lineColor,
        signalColor: lineColor,
        signalTextColor: title,
        labelBoxBkgColor: secondary,
        labelBoxBorderColor: primaryBorder,
        labelTextColor: on(secondary),
        loopTextColor: title,
        noteBkgColor: tertiary,
        noteBorderColor: primaryBorder,
        noteTextColor: on(tertiary, titleColor),
        activationBkgColor: secondary,
        activationBorderColor: primaryBorder,
        sequenceNumberColor: on(lineColor),
      };

    case "stateDiagram":
      return {
        labelColor: title,
        altBackground: secondary,
        compositeBackground: clusterBkg,
        compositeBorder: primaryBorder,
        compositeTitleBackground: primary,
        innerEndBackground: nodeBorder,
        specialStateColor: lineColor,
        transitionColor: lineColor,
        transitionLabelColor: title,
        stateLabelColor: on(primary, titleColor),
        stateBkg: primary,
        labelBackgroundColor: background,
      };

    case "erDiagram":
      return {
        attributeBackgroundColorOdd: mainBkg,
        attributeBackgroundColorEven: tertiary,
        entityFill: primary,
        entityBorder: primaryBorder,
        entityLabelColor: on(primary),
        relationColor: lineColor,
        relationLabelBackground: background,
        relationLabelColor: title,
      };

    case "classDiagram":
      return {
        classText: on(mainBkg),
        classBorder: primaryBorder,
        relationColor: lineColor,
        relationLabelColor: title,
      };

    case "gantt":
      return {
        sectionBkgColor: mainBkg,
        altSectionBkgColor: tertiary,
        sectionBkgColor2: secondary,
        taskBkgColor: primary,
        taskTextColor: on(primary),
        taskTextLightColor: on(primary),
        taskTextOutsideColor: title,
        taskTextDarkColor: p.shared([secondary, tertiary]),
        activeTaskBkgColor: secondary,
        activeTaskBorderColor: primaryBorder,
        doneTaskBkgColor: tertiary,
        doneTaskBorderColor: primaryBorder,
        critBkgColor: "#dc2626",
        critBorderColor: "#7f1d1d",
        gridColor: lineColor,
        todayLineColor: lineColor,
        excludeBkgColor: tertiary,
      };

    case "journey":
      return {
        sectionBkgColor: mainBkg,
        altSectionBkgColor: tertiary,
        taskBkgColor: primary,
        taskTextColor: on(primary),
        labelColor: title,
      };

    case "pie":
      return {
        pie1: primary,
        pie2: secondary,
        pie3: tertiary,
        pie4: lineColor,
        pie5: nodeBorder,
        pieTitleTextColor: title,
        pieSectionTextColor: p.shared([primary, secondary, tertiary, lineColor, nodeBorder]),
        pieLegendTextColor: title,
      };

    case "gitGraph":
      return {
        git0: primary,
        git1: secondary,
        git2: lineColor,
        git3: nodeBorder,
        gitBranchLabel0: on(primary),
        gitBranchLabel1: on(secondary),
        commitLabelColor: title,
        commitLabelBackground: background,
      };

    case "quadrantChart":
      return {
        quadrant1Fill: primary,
        quadrant2Fill: secondary,
        quadrant3Fill: tertiary,
        quadrant4Fill: mainBkg,
        quadrantTitleFill: title,
        quadrantPointFill: lineColor,
        quadrantPointTextFill: p.shared([primary, secondary, tertiary, mainBkg]),
      };

    case "timeline":
      // cScale0–cScale11 are the documented Mermaid themeVariables for timeline section coloring.
      // They cycle through the palette: primary → secondary → tertiary → accent tones, repeating.
      return {
        cScale0: primary,
        cScale1: secondary,
        cScale2: tertiary,
        cScale3: lineColor,
        cScale4: nodeBorder,
        cScale5: clusterBkg,
        cScale6: mainBkg,
        cScale7: primary,
        cScale8: secondary,
        cScale9: tertiary,
        cScale10: lineColor,
        cScale11: nodeBorder,
      };

    case "xychart":
      // Mermaid expects XY chart-specific theme variables under an object.
      // plotColorPalette itself remains a comma-joined string, with one color
      // per series and cycling when there are more series than colors.
      return {
        xyChart: {
          plotColorPalette: [primary, secondary, tertiary, lineColor, nodeBorder, mainBkg].join(
            ","
          ),
        },
      };

    case "block":
      // block-beta uses the same themeVariable keys as flowchart — no unique
      // vars exist. Returning an explicit set ensures the node fill, border,
      // and connector colors from the palette are applied even when Mermaid's
      // default theme differs from the selected palette's base values.
      return { mainBkg, nodeBorder, lineColor, clusterBkg, titleColor };

    case "c4Diagram":
      // C4 diagrams have partial themeVariable support. personBkg and
      // personBorder are the only C4-specific themeVariables (used for Person
      // and Person_Ext shapes). System and boundary shapes fall back to the
      // standard mainBkg/nodeBorder/lineColor keys, which are also set here.
      return {
        personBkg: primary,
        personBorder: primaryBorder,
        mainBkg,
        nodeBorder,
        lineColor,
        titleColor,
      };

    default:
      return {};
  }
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
