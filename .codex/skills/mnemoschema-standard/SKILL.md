---
name: mnemoschema-standard
description: Apply the shared component standard when creating or changing Eta Flow Space SVG diagram geometry, layout, typography or visual styling, including equipment, instruments, weather icons and emergency panels.
---

# Mnemoschema standard

Apply the current shared defaults to the requested components and layout. Keep unrelated
site assets and each site's signal meanings intact. Paths in commands are relative to
the repository root; Markdown links are relative to this file.

## Read the maintained standard

Read these together before choosing dimensions or styles:

- [Component profile](../../../.tools/diagram-renderer/component-standard.json): numeric
  defaults, standard headings, font roles, stroke palette, state/hover widths, radii
  and colours.
- [Component guide](../../../.docs/mnemoschema-components.md): how those values apply,
  native-unit rules, layout conventions and documented exceptions.
- The target device's `README.md`, `mnemo-schema.svg` and `mnemo-schema.css` under
  `flow-space-statics/devices/<device-code>/`: existing topology and local decisions.

Use the accepted profile and guide ahead of older measurements from reference SVGs.
Nurlat-5 is the implementation example; the guide names the historical reference family.
Spring-2 is the flame-glow reference; its animation does not replace another site's
running, locked or fault semantics.
Keep the numeric defaults in the profile and explanations in the guide. When the user
changes the shared standard, update both and their relevant documentation together.
Record local coordinates, canvas extents and site-specific exceptions in the device
README; a local layout adjustment does not establish a new universal default.

## Name equipment consistently

Use the profile's `equipmentPrefixes` and the guide's
[equipment naming](../../../.docs/mnemoschema-components.md#equipment-naming):

| Equipment | Label prefix | Example |
|---|---|---|
| Boiler pump | Cyrillic `НК` | `НК1` |
| Network pump | Cyrillic `НС` | `НС1` |
| Makeup / supply-water pump | Cyrillic `НП` | `НП1` |
| Source-water pump | Cyrillic `НВ` | `НВ1` |
| Boiler | Latin `K` | `K1`, `Котёл K1` |

Establish each pump's role from the site's documentation, model and circuit before
renaming it. Generic legacy `Н1`, `СН1`, `ПН1`, `ЦН1` and mixed-alphabet `НK1`
are not the standard. Preserve existing numeric/dotted suffixes and physical
numbers; resolve same-role duplicates explicitly and document local decisions.
Keep descriptive words already present around a boiler token. Other equipment
types keep their established labels unless included in the requested change.

For naming-only work, edit visible captions and matching accessible labels/descriptions,
including alarm summaries and existing drive/pressure captions referring to pumps.
Keep positions, fonts, SVG IDs, variables, `data-state`, `data-section`, expressions,
schema fields, collectors and physical numbering unchanged. Gas detector/chemical
labels such as `CH4`/`СН4` are not network-pump names. Parse before/after XML to
prove that only text and `aria-label` changed, and preserve original line endings.

## Apply dimensions and layout

- Draw **all non-gas pipelines and their junction dots in black `#000000`**,
  including supply, return, source-water and makeup routes. Gas alone stays orange
  `#FF9800`. Red/blue/cyan belong to the end connectors and tank/equipment artwork;
  do not apply connector colours to their attached pipelines. Follow the profile's
  `pipe` / `connector` sections and the guide's pipeline-colour rule.
- Use Spring-2-style **10 × 10 triangular end connectors**, without outlines,
  pointing with the flow. Center the short caption below: `Т1`, `Т2`, `В1` or `Газ`.
  Preserve the site's actual connection names when established. Omit verbose
  «к потребителю» / «от потребителя» captions and obsolete in-line circular arrows.
  Join the pipe endpoint exactly to the triangle's inward-facing tip or base
  midpoint, with zero gap and zero centerline offset after all transforms
  (`connector.pipeGap` / `connector.axisOffset`). When closing a gap, extend only
  the attached pipe end; preserve the marker, caption and other pipe endpoint.
  Check both coordinates, including sloped pipes; do not hide gaps with wider
  strokes, decorative tails or junction dots. See the guide's
  [end-connector rule](../../../.docs/mnemoschema-components.md#pipeline-colours-and-end-connectors).
  Preserve functional flow-sensor symbols and their readings; they are equipment,
  rather than decorative arrows or pump operating-state indicators.
- Use Spring-2's top-panel structure: date/time and weather at left, the exact
  «Прочие параметры котельной» heading, rounded reading cards and an information
  icon at the upper right. Use the target site's own readings, units and bindings.
- Put the PLC's outdoor-air temperature (`tempOutAir`) in its own top-panel card,
  following Nurlat-5 / Spring-2; keep provider `weather.temp` in the weather widget.
  Do not add a separate outdoor wall/sensor assembly to the process drawing.
  For a revised card row, align the cards at one height and distribute them from
  the right inset with consistent gaps, leaving date/weather clear at the left.
  Use the profile's `panel` defaults and fit widths to actual captions/values;
  record local positions in the device README. Preserve sensor diagnostics and
  each card's property popover when moving the reading.
- Always depict rectangles with SVG `<rect>` wherever their exact geometry permits,
  including rounded rectangles with `rx`/`ry`. Preserve geometry when converting existing
  paths; keep custom outlines that a rect cannot reproduce exactly. Follow the profile's
  `svg` markup rules and the guide's [SVG markup](../../../.docs/mnemoschema-components.md#svg-markup).
- Draw straight pipelines, instrument/valve stems, exchanger diagonals and radiator
  grilles with `<line x1="..." y1="..." x2="..." y2="...">`. Keep each multi-segment
  route's ID/classes/presentation on a `<g>` of lines. Preserve endpoints, crossing
  gaps, transforms, bindings and hover ownership. Retain paths for curves, filled
  equipment symbols, unified valve bodies and established weather/icon artwork.
  Apply this preference within the requested diagram scope; do not rewrite other
  existing sites merely to match the markup.
- Declare the default SVG namespace on the root and omit redundant descendant declarations
  that repeat the inherited binding. Preserve necessary namespace changes, such as XHTML
  inside `foreignObject`, and declarations needed by independently parsed fragments.
- Measure equipment, fonts and strokes after every element and ancestor transform.
  Place equipment with translations/rotations. Internal symbol artwork may use its own
  coordinates when its instance fits the standard icon box.
- Treat native SVG size and dashboard fit as separate measurements. A different
  `viewBox` can change fitted screen scale while native component dimensions stay fixed.
  Derive canvas bounds from the completed layout and explain extent changes; preserve
  the application's normal zoom/pan behaviour.
- Resize around existing centers where the requested placement permits. Move companion
  burners, flames, status/value text, captions and hit targets with the equipment. Update
  connected pipe endpoints and junction dots together. Preserve gas-inlet centering,
  boiler supply/return clearances and crossing bridges. Put a junction dot only where
  three connected pipe segments meet, following the guide's pipe-junction rule and
  `pipe.junctionSegmentCount`. Check both ends of each pump branch: a tee needs a dot;
  a two-segment elbow, straight run or endpoint does not. Count actual pipe directions
  after transforms, rather than SVG path elements; a bridge/gap is not a connection.
- When creating or editing unconnected crossings, use the guide's
  [Nurlat-5-style curved bridges](../../../.docs/mnemoschema-components.md#pipe-crossings)
  and profile `pipe.crossingBridge`. Keep straight runs as `<line>` and only the
  curve as `<path>` within its owning route, inheriting its stroke/color with
  no fill, no pointer events and no junction dot. Center the curve on the crossed
  pipe and join its ends exactly. Preserve confirmed connections, site-specific
  junction exceptions, IDs and bindings; record local crossing centers in the
  device README.
- Keep each sensor frame, label, value anchor and stem aligned. Match the corresponding
  upper/lower sensor layout when requested. Maintain value/unit clearance at the agreed
  font size; use wider frames where real values need them, as allowed by the guide.
- Treat every instrument connection leg as a process pipe: use the attached pipe's
  1-unit stroke (`instrument.stemStrokeWidth`) and include the leg in junction audits
  (`instrument.stemCountsAsPipe`). Add a radius-1.5 dot at its three-direction tee.
  Keep the sensor tap separate from existing equipment/makeup tees; move the complete
  aligned instrument if needed to avoid a four-way join. Reading-frame outlines
  retain their own thin stroke; header cards have no process leg.
- Move complete requested assemblies coherently. If longer inlet drops or another local
  clearance also change internal offsets, report that separately from the assembly's
  translation. Choose stem lengths and gaps for the actual layout and requested reference.

## Depict separate devices

Use the guide's [separate device panels](../../../.docs/mnemoschema-components.md#separate-device-panels)
and profile `devicePanel`, following Spring-2's VKT-7/IRVIS panels. Independent
meters use a solid grey 0.5-unit rounded rectangle with no fill, the device name
centred inside the bottom, and the existing information symbol at the upper right.
Keep the 10-unit radius, 10 px caption, 5-unit caption-baseline bottom inset and
13.2 × 13.2 icon with 5-unit top/right insets. Fit the frame around standard-size
instruments; keep pipes visible and leave the icon/caption clear. Do not use dashed
measurement-section enclosures for this purpose or frame ordinary controller
readings as though they belonged to another device.

Use the real device code on frame/icon `data-device` attributes for established
selection highlighting. Its information popover starts with `isConnected`, then
`timestamp`, followed by useful device-specific totals/metadata. Keep its actual
state paths and polarity. For an unregistered device, retain the static blue
(#0072C6) information icon at full opacity and unbound readings until channels are confirmed; do not borrow
controller state or create an empty popup. Record local pipe spacing in the site
README; do not treat one site's separation as a shared dimension.

## Apply typography and state styling

Use the profile's `labels` for shared panel headings and its `font` roles for root
inheritance, readings/setpoints, emergency-tile captions and multiline spacing. Keep
essential typography and initial styles in the SVG so standalone and application
previews agree. Emergency-panel headings use the general
text role; numeric readings retain their own role.
Weather temperature/description use the explicit 8 px exception in `weather.fontSize`.

Follow the [text fallback rule](../diagram-state-binding/SKILL.md#text-fallback-checks):
use normal state bindings and schema formatting; do not add standalone null/undefined
`data-state-eval` checks that force a dash or an empty string.

Apply `strokeWidths`, component/state widths, `hover` and radius settings to initial SVG
attributes, embedded styles, state expressions and scoped CSS. Check computed styles:
inline expressions and schema colourizers can override initial attributes. Preserve icon
artwork and components whose corners are square in the standard.

For boiler burners, apply the guide's
[burner and flame-glow rules](../../../.docs/mnemoschema-components.md#boiler-burners-and-flame-glow):
grey backgrounds in running and stopped states, Spring-2's fixed 4 px glow, and
the profile's opacity range and pulse timing. Animate only opacity; keep the filter
outside the keyframes. Use diagram-scoped CSS and a unique keyframe name on the
existing flame instance; avoid stacking the old inner shadow. Keep flame artwork
non-interactive so the burner remains the property-popover target. Update initial
and evaluated fills together while preserving ordered bindings, hints, other state
expressions and the exact existing flame-visibility predicate.

For bindings, alarm/popover ownership or interactive state styling, also use
[diagram-state-binding](../diagram-state-binding/SKILL.md). Geometry-only edits preserve
IDs, ordered `data-state` lists, units, signal polarity and full state expressions;
requested style edits change appearance without changing signal predicates.

## Reuse the weather station

Include the shared weather widget in **every boiler-room mnemoschema**, including
new layouts before collector integration. If weather has no established schema or
source yet, reserve the standard artwork and readout positions, leave readings blank
and dim the block to 0.4; add bindings when the optional weather contract is ready.
Do not invent provider readings or substitute the PLC outdoor-temperature channel.

For weather icons and header placement, read the guide's
[weather station standard](../../../.docs/mnemoschema-components.md#weather-station)
and the profile's `weather` section. Reuse Nurlat-5's current fixed station artwork,
black 0.5-unit strokes and 27 × 27 transparent hitbox. Place the complete block using
the documented header-relative offsets; measure through all ancestor transforms.
Temperature comes first with a two-line wrapped description below, both at 8 px.
Use the shared 65-unit description width and 68-unit readout clip, preserving the
site's positions. The guide records existing site coordinates and the Spring translations.
Use the latest temperature-first implementation ahead of older report screenshots.

Preserve ordered weather properties, controller ownership, initial readout text,
dimmed absent weather and pointer targets through
[diagram-state-binding](../diagram-state-binding/SKILL.md). Verify long text, popovers,
hover and phone interaction using the guide's focused weather checks when changing
the visual result. Record local width/coordinate decisions in the device README.

## Construct unified valves

Follow the guide's
[unified valve standard](../../../.docs/mnemoschema-components.md#unified-valve-bodies-and-three-way-valves)
and the profile's `valve` paths. Nurlat-5's `HV*-state` and `mixing-valve-*-state`
are the references: one path contains every body lobe, including the third triangle
of a three-way valve. Do not split lobes into separately bound polygons. Keep the
stem path and white square actuator rect in one `.valve` group, with no
enclosing frame. Translate/rotate the whole symbol and preserve its pipe ports.

Use `valve.fill` in the profile for confirmed positions: **closed grey #808080**,
**open white #FFFFFF**. Retain the target controller's enum/feedback meanings and
existing intermediate/fault indications. Auto/manual mode does not establish position;
mode-only or unmapped bodies stay neutral grey with their existing popovers. Override
legacy red/green body colourizers in the SVG when needed; preserve actuator/outline
state ownership and collected values. See the guide's valve-position-colour rule.

Apply scoped group-hover rules so either body half, stem or actuator highlights the
whole assembly and restores its own state colours afterward. Preserve each site's
confirmed bindings and signal meanings; static valves stay unbound. Spring-2 and
Tsarevo-1's ЗК1–ЗК4 implement this group interaction. Verify both body halves,
stem/actuator hover, bound popovers, open/closed restoration and phone taps.
Spring-1 РК1 demonstrates a three-way body rotated to a right-hand third port;
Nurlat-5 HV1–HV5 and M1/M2 also implement the grouped interaction. When removing
an enclosing frame, transfer its confirmed status/alarm outline to the body and
connect pipes to the actual ports. Retain any alarm icon's visibility predicate;
do not invent an actuator for a symbol that has none.

## Verify the affected result

Reuse [project-tools](../project-tools/SKILL.md) and the
[diagram renderer documentation](../../../.tools/diagram-renderer/README.md).
For example, measure local native geometry with the existing helper:

```bash
node .tools/diagram-renderer/measure-components.mjs nurlat-5-boiler-room \
  '#boiler-1-frame,#boiler-1-burner,#network-pump-1-frame,#TE9-frame,#TE9-value,#connection-frame'
```

Use the target site's actual IDs. The helper applies no device state; its output does
not establish formatted reading fit, alarm styling or popup behaviour. For text
alignment, measure SVG anchors and baselines; glyph bounding boxes describe ink/metrics
and can be asymmetric. Wait for fonts and loading/animations to settle before capturing.

Compare against the current saved baseline, including pending user edits. Parse XML and
inspect changed attributes, bindings and relevant geometry. Check actual values with
units, nearby captions/equipment, connected endpoints, viewBox fit and margins.
For crossing changes, check the profile's span/rise, exact line-to-curve joins,
preserved junctions and nearby valve/instrument clearance and pointer targets.

Use [testing-with-playwright](../testing-with-playwright/SKILL.md) for affected UI behaviour:
representative state styling, hover/restoration, moved or resized hit targets, popovers
and phone interaction as relevant to the change. Keep checks focused and reuse existing
scenarios. Save inspectable before/after PNGs and measurements; distinguish supplied
saved data, synthetic cases and live reads in the result.

For burner-glow changes, follow the guide's focused verification: every affected
burner running/stopped, multiple burners running together, locked/fault appearance, computed
animation phases/timing, full property popovers and phone taps. Compare matching
before/after states and remember that a PNG records only one animation phase.

After SVG/CSS or other static assets change, run:

```bash
bash .tools/diagram-renderer/gen-manifest.sh
```

Inspect the asset/manifest diff for unrelated changes. Report verified dimensions,
layout changes, evidence and any remaining verification limits.
