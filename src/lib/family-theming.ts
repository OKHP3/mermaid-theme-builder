import type { Palette } from "./palettes";
import type { DiagramFamily } from "./detector";
import {
  isLegibleOn,
  legibleFill,
  legibleSeries,
  legibleSlot,
  legibleText,
  legibleTextPair,
  lightnessVariants,
  mixColors,
} from "./legible-colors";

export type ThemeVariableValue = string | Record<string, string>;

function pick(palette: Palette, key: string, fallback: string): string {
  return palette.colors.find((c) => c.key === key)?.value ?? fallback;
}

/**
 * Twelve-slot color scale shared by timeline, mindmap, and treemap, with a
 * label color tuned for each slot. `variantsOf` lists the shades Mermaid may
 * draw for a slot, such as the lighter tint on timeline events.
 */
function scaleOverlay(
  fills: string[],
  preferredText: string,
  variantsOf: (fill: string) => string[] = lightnessVariants
): Record<string, string> {
  const overlay: Record<string, string> = {};
  for (let index = 0; index < 12; index++) {
    const slot = legibleSlot(fills[index % fills.length], preferredText, variantsOf);
    overlay[`cScale${index}`] = slot.fill;
    overlay[`cScaleLabel${index}`] = slot.text;
  }
  return overlay;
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
 *
 * Legibility guard: every text variable derived here is checked against the
 * fill it is drawn on and moved to WCAG AA contrast when the palette pairing
 * falls short. Where a family offers one label color for several fills, the
 * derived fills move instead. Colors the palette declares are never changed.
 * See `legible-colors.ts` and `docs/legibility.md`.
 */
export function familyThemeOverlay(
  palette: Palette,
  family: DiagramFamily,
  mermaid13 = false,
  look: "classic" | "neo" | "handDrawn" = "classic"
): Record<string, ThemeVariableValue> {
  const primary = pick(palette, "primaryColor", "#1f2937");
  const primaryText = pick(palette, "primaryTextColor", "#ffffff");
  const primaryBorder = pick(palette, "primaryBorderColor", "#6b7280");
  const secondary = pick(palette, "secondaryColor", "#374151");
  const tertiary = pick(palette, "tertiaryColor", "#e5e7eb");
  const background = pick(palette, "background", "#ffffff");
  const mainBkg = pick(palette, "mainBkg", "#f3f4f6");
  const nodeBorder = pick(palette, "nodeBorder", "#6b7280");
  const lineColor = pick(palette, "lineColor", "#6b7280");
  const titleColor = pick(palette, "titleColor", "#111827");
  const clusterBkg = pick(palette, "clusterBkg", "#f9fafb");

  switch (family) {
    case "sequenceDiagram": {
      // Participant labels sit on the actor fill. Stick-figure actor labels sit
      // on the page. Use the first fill that lets one color serve both.
      const actorFill =
        [primary, mainBkg].find((fill) =>
          isLegibleOn(legibleText(primaryText, [fill, background]), [fill, background])
        ) ?? legibleFill(primary, legibleText(primaryText, [background]));
      return {
        actorBkg: actorFill,
        actorBorder: primaryBorder,
        actorTextColor: legibleText(primaryText, [actorFill, background]),
        actorLineColor: lineColor,
        signalColor: lineColor,
        signalTextColor: legibleText(titleColor, [background]),
        labelBoxBkgColor: secondary,
        labelBoxBorderColor: primaryBorder,
        labelTextColor: legibleText(primaryText, [secondary]),
        loopTextColor: legibleText(titleColor, [background]),
        noteBkgColor: tertiary,
        noteBorderColor: primaryBorder,
        noteTextColor: legibleText(titleColor, [tertiary]),
        activationBkgColor: secondary,
        activationBorderColor: primaryBorder,
        sequenceNumberColor: legibleText(primaryText, [lineColor]),
      };
    }

    case "stateDiagram":
      if (mermaid13) {
        return {
          altBackground: secondary,
          compositeBackground: clusterBkg,
          compositeTitleBackground: primary,
          compositeTitleColor: legibleText(titleColor, [primary]),
          transitionColor: lineColor,
          transitionLabelColor: legibleText(titleColor, [background]),
          stateLabelColor: legibleText(titleColor, [primary]),
          stateBkg: primary,
          stateEdgeLabelBackground: background,
          stateEdgeLabelColor: legibleText(titleColor, [background]),
        };
      }
      return {
        labelColor: legibleText(titleColor, [primary]),
        altBackground: secondary,
        compositeBackground: clusterBkg,
        compositeBorder: primaryBorder,
        compositeTitleBackground: primary,
        innerEndBackground: nodeBorder,
        specialStateColor: lineColor,
        transitionColor: lineColor,
        transitionLabelColor: legibleText(titleColor, [background]),
        stateLabelColor: legibleText(titleColor, [primary]),
        stateBkg: primary,
        labelBackgroundColor: background,
      };

    case "erDiagram":
      if (mermaid13) {
        return {
          rowOdd: mainBkg,
          rowEven: tertiary,
          erRowOddTextColor: legibleText(primaryText, [mainBkg]),
          erRowEvenTextColor: legibleText(primaryText, [tertiary]),
          erEdgeLabelBackground: background,
          erEdgeLabelColor: legibleText(titleColor, [background]),
        };
      }
      return {
        attributeBackgroundColorOdd: mainBkg,
        attributeBackgroundColorEven: tertiary,
        entityFill: primary,
        entityBorder: primaryBorder,
        entityLabelColor: legibleText(primaryText, [primary]),
        relationColor: lineColor,
        relationLabelBackground: background,
        relationLabelColor: legibleText(titleColor, [background]),
      };

    case "classDiagram":
      if (mermaid13) {
        return {
          classText: primaryText,
          classEdgeLabelBackground: background,
          classEdgeLabelColor: legibleText(titleColor, [background]),
        };
      }
      return {
        classText: primaryText,
        classBorder: primaryBorder,
        relationColor: lineColor,
        relationLabelColor: legibleText(titleColor, [background]),
      };

    case "gantt": {
      // Section rows are drawn at 20% opacity over the page. Section names
      // use the title color, so a row that cannot carry it shifts slightly.
      const row = (fill: string) =>
        legibleFill(fill, titleColor, { opacity: 0.2, backdrop: background });
      const rows = [row(mainBkg), row(tertiary), row(secondary)];
      const rowShades = rows.map((fill) => mixColors(fill, background, 0.2));
      return {
        sectionBkgColor: rows[0],
        altSectionBkgColor: rows[1],
        sectionBkgColor2: rows[2],
        taskBkgColor: primary,
        taskTextColor: legibleText(primaryText, [primary]),
        ...(mermaid13
          ? { taskBorderColor: primaryBorder, critTextColor: legibleText(primaryText, ["#dc2626"]) }
          : { taskTextLightColor: legibleText(primaryText, [primary]) }),
        // Labels that overflow a bar are drawn on the section rows.
        taskTextOutsideColor: legibleText(titleColor, [...rowShades, background]),
        taskTextDarkColor: legibleText(titleColor, [secondary, tertiary]),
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
    }

    case "journey":
      if (mermaid13) {
        // Journey draws every task label in the shared text color, so the
        // section fills move to carry it.
        const journeyText = pick(palette, "textColor", primaryText);
        const sectionColors = [primary, secondary, tertiary, mainBkg].map((fill) =>
          legibleFill(fill, journeyText)
        );
        return Object.fromEntries(
          Array.from({ length: 8 }, (_, index) => [
            `fillType${index}`,
            sectionColors[index % sectionColors.length],
          ])
        );
      }
      return {
        sectionBkgColor: mainBkg,
        altSectionBkgColor: tertiary,
        taskBkgColor: primary,
        taskTextColor: legibleText(primaryText, [primary]),
        labelColor: legibleText(titleColor, [background]),
      };

    case "pie": {
      // One section label color serves every slice, and Mermaid draws slices
      // at 70% opacity. Slices that cannot carry the label shift in lightness.
      const slices = legibleSeries(
        primaryText,
        [primary, secondary, tertiary, lineColor, nodeBorder],
        { opacity: 0.7, backdrop: background }
      );
      return {
        ...Object.fromEntries(
          Array.from({ length: mermaid13 ? 12 : 5 }, (_, index) => [
            `pie${index + 1}`,
            slices.fills[index % slices.fills.length],
          ])
        ),
        pieTitleTextColor: legibleText(titleColor, [background]),
        pieSectionTextColor: slices.text,
        pieLegendTextColor: legibleText(titleColor, [background]),
      };
    }

    case "gitGraph": {
      const branches = [primary, secondary, lineColor, nodeBorder];
      const overlay: Record<string, ThemeVariableValue> = {};
      branches.forEach((fill, index) => {
        overlay[`git${index}`] = fill;
        overlay[`gitBranchLabel${index}`] = legibleText(primaryText, [fill]);
      });
      if (mermaid13) {
        // Branches past the fourth reuse the same fills, so their labels match.
        branches.forEach((fill, index) => {
          overlay[`git${index + 4}`] = fill;
          overlay[`gitBranchLabel${index + 4}`] = legibleText(primaryText, [fill]);
        });
        overlay.tagLabelBackground = tertiary;
        overlay.tagLabelBorder = primaryBorder;
        overlay.tagLabelColor = legibleText(titleColor, [tertiary]);
      }
      overlay.commitLabelColor = legibleText(titleColor, [background]);
      overlay.commitLabelBackground = background;
      if (mermaid13 && look === "neo") {
        // Neo draws branch names, commit ids, and tags in the branch color on
        // the main background, so each branch color is held to text contrast.
        branches.forEach((fill, index) => {
          const ink = legibleText(fill, [mainBkg, background]);
          for (const slot of [index, index + 4]) {
            overlay[`git${slot}`] = ink;
            overlay[`gitBranchLabel${slot}`] = ink;
          }
        });
        overlay.gitTextInk = legibleText(lineColor, [mainBkg, background]);
      }
      return overlay;
    }

    case "quadrantChart": {
      // Point labels can land on any quadrant, so the four fills are moved
      // until one label color reads on all of them.
      const quadrants = legibleSeries(primaryText, [primary, secondary, tertiary, mainBkg]);
      const [q1, q2, q3, q4] = quadrants.fills;
      return {
        quadrant1Fill: q1,
        quadrant2Fill: q2,
        quadrant3Fill: q3,
        quadrant4Fill: q4,
        quadrant1TextFill: legibleText(titleColor, [q1]),
        quadrant2TextFill: legibleText(titleColor, [q2]),
        quadrant3TextFill: legibleText(titleColor, [q3]),
        quadrant4TextFill: legibleText(titleColor, [q4]),
        quadrantTitleFill: legibleText(titleColor, [background]),
        quadrantXAxisTextFill: legibleText(titleColor, [background]),
        quadrantYAxisTextFill: legibleText(titleColor, [background]),
        quadrantPointFill: lineColor,
        quadrantPointTextFill: quadrants.text,
      };
    }

    case "timeline":
      // cScale0 to cScale11 color the timeline sections. They cycle through the
      // palette: primary, secondary, tertiary, then accent tones, repeating.
      return scaleOverlay(
        [primary, secondary, tertiary, lineColor, nodeBorder, clusterBkg, mainBkg],
        primaryText
      );

    case "mindmap": {
      if (!mermaid13) return {};
      // Mermaid 13 colors branches from the shared scale. Without explicit
      // slots it rotates the primary hue, which ignores the palette.
      const scale = scaleOverlay(
        [primary, secondary, tertiary, lineColor, nodeBorder, clusterBkg, mainBkg],
        primaryText
      );
      if (look === "neo") {
        // Neo outlines each node on the main background and keeps the scale
        // color for the border, so every label is solved for that background.
        const onNode = legibleText(primaryText, [mainBkg]);
        for (let index = 0; index < 12; index++) scale[`cScaleLabel${index}`] = onNode;
        return { ...scale, git0: primary, gitBranchLabel0: onNode };
      }
      const root = legibleSlot(primary, primaryText);
      // The root node is drawn with the first branch color.
      return { ...scale, git0: root.fill, gitBranchLabel0: root.text };
    }

    case "treemap": {
      if (!mermaid13) return {};
      // Tiles are tinted toward the page, so each slot is solved for the full
      // fill and for its tint.
      const tinted = (fill: string) => [fill, mixColors(fill, background, 0.5)];
      const scale = scaleOverlay(
        [primary, secondary, tertiary, lineColor, nodeBorder, clusterBkg, mainBkg],
        primaryText,
        tinted
      );
      const treemap: Record<string, ThemeVariableValue> = { ...scale };
      for (let index = 0; index < 12; index++) {
        treemap[`cScaleLeafLabel${index}`] = scale[`cScaleLabel${index}`];
      }
      treemap.treemapTitleColor = legibleText(titleColor, [background]);
      return treemap;
    }

    case "packet":
      if (!mermaid13) return {};
      return {
        packetBlockFillColor: mainBkg,
        packetBlockStrokeColor: nodeBorder,
        packetLabelColor: legibleText(primaryText, [mainBkg]),
        packetStartByteColor: legibleText(titleColor, [background]),
        packetEndByteColor: legibleText(titleColor, [background]),
        packetTitleColor: legibleText(titleColor, [background]),
      };

    case "venn":
      if (!mermaid13) return {};
      return {
        // Mermaid derives each set label from its circle color, so the circle
        // colors themselves are held to text contrast against the page.
        ...Object.fromEntries(
          [
            lineColor,
            nodeBorder,
            primaryBorder,
            primary,
            secondary,
            tertiary,
            lineColor,
            nodeBorder,
          ].map((color, index) => [`venn${index + 1}`, legibleText(color, [background])])
        ),
        vennSetTextColor: legibleText(pick(palette, "textColor", primaryText), [background]),
        vennTitleTextColor: legibleText(titleColor, [background]),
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
      return {
        mainBkg: mainBkg,
        nodeBorder: nodeBorder,
        lineColor: lineColor,
        clusterBkg: clusterBkg,
        titleColor: titleColor,
      };

    case "c4Diagram":
      if (mermaid13) {
        // Every element type shares one label color, so the fills move to
        // carry it. The alternate color serves elements with their own fill.
        const c4 = legibleSeries(primaryText, [primary, secondary, tertiary, mainBkg, clusterBkg]);
        const [person, system, container, component, external] = c4.fills;
        return {
          c4PersonBgColor: person,
          c4PersonBorderColor: primaryBorder,
          c4SystemBgColor: system,
          c4SystemBorderColor: nodeBorder,
          c4ContainerBgColor: container,
          c4ContainerBorderColor: nodeBorder,
          c4ComponentBgColor: component,
          c4ComponentBorderColor: nodeBorder,
          c4ExternalPersonBgColor: external,
          c4ExternalPersonBorderColor: nodeBorder,
          c4ExternalSystemBgColor: external,
          c4ExternalSystemBorderColor: nodeBorder,
          c4ExternalContainerBgColor: external,
          c4ExternalContainerBorderColor: nodeBorder,
          c4ExternalComponentBgColor: external,
          c4ExternalComponentBorderColor: nodeBorder,
          c4ElementTextColor: c4.text,
          c4ElementAltTextColor: legibleTextPair(c4.text, [primary, secondary, tertiary]).alt,
          c4RelationColor: lineColor,
          c4EdgeLabelBackground: background,
          c4EdgeLabelColor: legibleText(titleColor, [background]),
          c4BoundaryColor: legibleText(titleColor, [background]),
          c4TitleColor: legibleText(titleColor, [background]),
        };
      }
      // C4 diagrams have partial themeVariable support. personBkg and
      // personBorder are the only C4-specific themeVariables (used for Person
      // and Person_Ext shapes). System and boundary shapes fall back to the
      // standard mainBkg/nodeBorder/lineColor keys, which are also set here.
      return {
        personBkg: primary,
        personBorder: primaryBorder,
        mainBkg: mainBkg,
        nodeBorder: nodeBorder,
        lineColor: lineColor,
        titleColor: titleColor,
      };

    case "eventModeling": {
      if (!mermaid13) return {};
      // Every kind shares one label color. Adjust only the derived box fills.
      const text = legibleText(primaryText, [background]);
      return {
        emTextColor: text,
        emCommandFill: legibleFill(primary, text),
        emEventFill: legibleFill(secondary, text),
        emReadModelFill: legibleFill(tertiary, text),
        emProcessorFill: legibleFill(clusterBkg, text),
        emUiFill: legibleFill(mainBkg, text),
        emSwimlaneBackgroundOdd: legibleFill(clusterBkg, text),
        emSwimlaneLabelColor: text,
        emRelationStroke: lineColor,
        emArrowhead: lineColor,
      };
    }
    case "cynefin": {
      if (!mermaid13) return {};
      const text = legibleText(primaryText, [background]);
      return {
        cynefinTextColor: text,
        cynefinLabelColor: text,
        cynefinClearBg: legibleFill(primary, text),
        cynefinComplicatedBg: legibleFill(secondary, text),
        cynefinComplexBg: legibleFill(tertiary, text),
        cynefinChaoticBg: legibleFill(clusterBkg, text),
        cynefinConfusionBg: legibleFill(mainBkg, text),
        cynefinBoundaryColor: lineColor,
      };
    }
    case "railroad": {
      if (!mermaid13) return {};
      const text = legibleText(primaryText, [background]);
      return {
        railroadRuleNameColor: text,
        railroadTerminalFill: legibleFill(primary, text),
        railroadTerminalTextColor: text,
        railroadNonTerminalFill: legibleFill(secondary, text),
        railroadNonTerminalTextColor: text,
        railroadLineColor: lineColor,
      };
    }
    case "treeView": {
      if (!mermaid13) return {};
      // Tree View paints labels directly on the canvas except on highlighted rows.
      const text = legibleText(primaryText, [background]);
      return {
        treeViewLabelColor: text,
        treeViewDirLabelColor: text,
        treeViewDescriptionColor: text,
        treeViewLineColor: lineColor,
        treeViewIconColor: text,
        treeViewHighlightBg: legibleFill(secondary, text),
        treeViewHighlightStroke: primaryBorder,
      };
    }
    case "flowchart":
    case "requirementDiagram":
    case "architectureBeta":
    case "sankey":
    case "kanban":
    case "ishikawa":
    case "wardley":
    case "zenuml":
    case "radar":
    case "unknown":
    default:
      return {};
  }
}
