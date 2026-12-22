---
name: diagram-state-binding
description: Bind device-state properties to Eta Flow Space SVG mnemoschemas, arrange property popovers, weather readouts and alarm panels, and match existing hover feedback. Use for diagram bindings and their visual verification; collected-state changes also require device-state-mapping.
---

# Diagram state binding

Use the Muslum-9 session's binding conventions when creating or revising boiler-room diagrams.
Apply corrections within the requested scope; a hover-only request does not imply reorganizing all
properties. Paths below are relative to the repository root unless expressed as Markdown links.

For component geometry, typography or visual-style changes, also use
[mnemoschema-standard](../mnemoschema-standard/SKILL.md), which applies the current shared
guide and profile ahead of older reference SVG measurements.

## Establish the state contract

Read the device's `flow-space-statics/devices/<code>/README.md`, `data-schema.json`,
`mnemo-schema.svg` and `mnemo-schema.css`. Inspect the actual owning Node-RED instance's
`collect-device-state` function and upstream converters when channel meaning is uncertain.
Use the exact device code, rather than deriving it from a display name or plural spelling.

- For a new or changed collector/schema, use [device-state-mapping](../device-state-mapping/SKILL.md).
  Confirm units, enum meanings, signal polarity, nested types and array indexes before binding.
- Reuse another site's layout or interaction, but establish each channel's meaning independently.
  Do not assign sensor faults to numbered instruments by their apparent order, infer pump faults
  from stopped pumps, or label a network setpoint as a boiler setpoint without source evidence.
- For Muslum-9, read [the session decisions](references/muslum9.md). They include unresolved channel
  associations and explicitly scoped corrections that must survive later edits.
- Follow the site's display contract for missing values. Muslum-9 intentionally uses direct access
  without null/undefined guards, optional chains or fallback text because the user expects populated
  states whenever the diagram is shown. A schema's `required` list alone does not guarantee non-null
  values; confirm that assumption before transferring it to another site. Do not change collection
  semantics or schema nullability merely to simplify an SVG expression.

## Use the application binding mechanism

Before adding unfamiliar expressions, consult these current implementations:

- `flow-space-ui/src/helpers/data-helper.ts`: flattened property paths and schema resolution.
- `flow-space-ui/src/helpers/state-expression.ts`: permitted expression syntax and assignments.
- `flow-space-ui/src/pages/dashboard-page/components/mnemoschema/use-mnemoschema-state-setup.tsx`:
  text formatting, colourizers and expression application order.
- `flow-space-ui/src/pages/dashboard-page/components/mnemoschema/use-mnemoschema-popover.tsx`:
  property resolution and click targets.

`data-state` contains exact paths separated by semicolons. Their order determines the property's
position in the popover; reordering JSON schema properties does not reorder the popover.

```xml
<rect data-state="states['muslum-9-boiler-room'].boilers[0].isWorking;states['muslum-9-boiler-room'].boilers[0].isLocked;states['muslum-9-boiler-room'].boilers[0].temperature" />
<text data-state="states['muslum-9-boiler-room'].tempOutNet" />
<text data-state="states['muslum-9-boiler-room'].timestamp" data-state-format="time" />
```

Use single-property `<text>` bindings for schema-provided numbers, units, enums and date/time
formatting. Use `data-state-format="date"` and `"time"` for separate timestamp lines.
For combined styling, bind the relevant properties and read `states['<code>']` in `data-state-eval`;
multi-property expressions do not receive `value`.

### Text fallback checks

Do not add standalone null/undefined checks in `data-state-eval` solely to replace bound
text with a dash or an empty string. In particular, do not add either of these patterns:

```xml
data-state-eval="if (value === null || value === undefined) { element.textContent = '—'; }"
data-state-eval="if (value === null || value === undefined) { element.textContent = ''; }"
```

Use normal `data-state` schema formatting and preserve initial SVG text instead.
Reintroduce such fallback handling only when the user explicitly requests it. Preserve
other expressions that handle formatting, state styling or weather-description text.

### Expression syntax and colourizers

Expressions use a restricted interpreter, not unrestricted JavaScript. Use its supported
conditionals, style/text assignments, array `includes` and permitted `element.classList` methods.
Do not embed functions, DOM queries, event handlers, `new Date` or formatting method calls.
Use braces for every control-flow body. Escape XML attribute content correctly.
Inside double-quoted SVG attributes, keep literal apostrophes (`'`) in state paths and
expressions instead of encoding them as `&#x27;`. Preserve required escaping for ampersands,
less-than signs and attribute delimiters; parsed expressions must remain unchanged.

A single-property non-text element receives the schema colourizer before its custom expression.
Changing a multi-property binding into a single-property one can therefore add unexpected fill,
stroke or stroke width. Inspect `data-colorizer-hint` and use the intended style-property hints
(or `none` to suppress schema colouring) when custom artwork owns those styles.

## Arrange properties deliberately

Equipment captions follow the shared
[naming standard](../../../.docs/mnemoschema-components.md#equipment-naming):
`НК` boiler pumps, `НС` network pumps, `НП` makeup/supply-water pumps, `НВ`
source-water pumps and Latin `K` for boilers. A caption rename updates matching
accessible/alarm labels but does not rename variables, SVG IDs, `data-section`,
state paths or any schema/collector fields. Preserve ordered bindings and all
expressions exactly; determine the pump role before choosing its label prefix.

For new diagrams using this convention, keep contextual readings and modes on their corresponding
equipment, instruments or cards. Preserve existing conventions outside the requested change.

- The information icon always starts with `isConnected`, then `timestamp`, including when those
  properties are also bound elsewhere. Follow them with useful properties unique to the icon.
  Exclude alarms, faults and warnings from this generic list. Before removing other duplicates,
  inspect all `data-state` owners in the SVG; these two metadata properties are explicit exceptions.
- When the model exposes them, boiler detail lists start with `isWorking`, `isLocked`, `temperature`,
  followed by relevant existing command-feedback and PID fields. Do not invent those fields for a
  different model. Muslum-9's boiler alarm fields belong only to its emergency panel; see the reference.
- Limit pump-summary details to the signals the summary represents. Muslum-9 excludes physical
  pump numbers from `network-pumps-alarm` while retaining them on individual pumps.
- Give room state, control mode and operating mode separate matching cards when requested. Bind
  each card's own property and let the schema supply enum descriptions.
- Place PLC outdoor temperature in its own top-panel card, bound to `tempOutAir`;
  keep `weather.temp` on the provider widget. Move the existing reading/frame
  and confirmed sensor diagnostics together, preserving their property ownership.
  Follow the shared card-row geometry in mnemoschema-standard and remove the
  superseded outdoor wall/sensor artwork within the requested diagram scope.

Do not globally deduplicate bindings: a frame and its value text can intentionally share a field,
and multiple clickable parts of one boiler can intentionally open the same complete detail list.
Connection status, operation status and alarms have distinct roles; preserve the requested colour
ownership rather than applying connection styling to every instrument.

## Bind independent device panels

Use the [separate device panel standard](../../../.docs/mnemoschema-components.md#separate-device-panels)
from Spring-2 and profile `devicePanel`: solid rounded frame, bottom-centred device
caption and top-right information icon. A registered meter owns its frame/icon
`data-device` code and all its reading paths. Preserve existing selection highlighting;
the icon's ordered list starts with that device's `isConnected` and `timestamp`.
Follow with useful totals/metadata and keep contextual readings on their instruments.
Controller-owned measurements remain outside an extra device enclosure.

For an unregistered meter, keep a static blue (#0072C6) information icon at
full opacity with no `data-state`
or invented `data-device`, and leave unknown readings unbound. Do not reuse the boiler
controller's metadata for the meter or create an empty property popup. Verify icon
clearance, caption fit and desktop/phone popovers when the real bindings are added.

## Preserve weather readouts and popovers

Every boiler-room layout includes the shared weather widget. For an unintegrated
device, keep its standard position and dimmed blank artwork until a confirmed
weather schema/source is available; preserve the full existing behavior on integrated
devices. Pipeline styling follows mnemoschema-standard: all non-gas pipes and dots
are black, while coloured end connectors and equipment retain their own styling.

For weather blocks, follow the shared
[weather station standard](../../../.docs/mnemoschema-components.md#weather-station)
and Nurlat-5's current SVG/CSS. Preserve the station/hitbox's ordered properties:
`weather.description`, `weather.temp`, `weather.pressure`, `weather.humidity`,
`weather.wind.speed`, `weather.wind.deg`, `weather.wind.gust`. The stored provider
`weather.icon` does not replace the artwork or enter this popover. Shared diagrams
retain `data-device` for the controller even when a linked meter is selected.

Keep `data-colorizer-hint="none"` on the transparent hitbox and decorative artwork
non-interactive. The description's bound `foreignObject` receives clicks; its bound
XHTML `div` retains its existing `textContent` expression and no pointer events.
Keep the schema-formatted temperature above it with its existing initial SVG text;
do not add standalone text fallback checks. Keep group opacity 1 / 0.4 for present /
absent weather. Preserve valid zero readings, bold description
hover, full-text details and the seven-property icon popup; absent weather opens no
empty popup. The guide contains geometry, wrapping and focused browser checks.

## Match hover feedback and preserve hit targets

For valves, use the guide's
[unified valve bodies and three-way valves](../../../.docs/mnemoschema-components.md#unified-valve-bodies-and-three-way-valves).
Keep all body lobes in one bound path, with the stem and actuator in the same
`.valve` group. Give a bound group the existing property list and colorizer hint
`none` so an unbound stem's clicks resolve through it; use `pointer-events="stroke"`
on the stem. Preserve body-fill and actuator-outline state ownership separately.
Use the actuator's `stroke` hint with the standard 0.5-unit normal width rather
than inheriting an enum's stroke-width mapping. Scoped group hover highlights all
three parts at 1 unit and restores their state styling on leave. Do not add state
bindings to static valves merely to enable hover or popovers. Check both lobes,
stem, actuator, popup ownership and phone taps when changing these assemblies.
If a removed valve frame owned extra status/alarm properties, retain their ordered
list on the unified body/group and transfer its state-outline logic. Spring-1 РК1
keeps both status and alarm on every lobe plus its original alarm-icon predicate.
Nurlat-5 valves retain command-feedback colours rather than Spring's position enum.

Read the user-selected reference's current CSS/SVG. For the Spring-2 appearance approved here,
use the Muslum-9 CSS as an implemented example: scoped yellow outlines and glow on bound shapes,
bold bound text, and normal state colours after the pointer leaves. Copy relevant rules, not the
reference's unrelated equipment animation or layout. Keep selectors scoped to the diagram root.

Check real pointer targets. Decorative pump rings/arrows and flame artwork must not intercept the
underlying bound shapes. If a burner becomes clickable, retain the boiler frame's full ordered
property list there rather than reducing its popover to `isWorking`. Use CSS hover rules to restore
state colours naturally on pointer leave; verify their interaction with inline colourizer styles.

Use `<rect>` for rectangular frames and hit targets wherever the exact geometry permits.
Avoid redundant inherited namespace declarations; retain necessary namespace switches.
Follow the shared [SVG markup rules](../../../.docs/mnemoschema-components.md#svg-markup).

Make surgical SVG edits and preserve line endings. When changing geometry, match actual XML
attribute boundaries: a regex such as `\bwidth=` also matches `stroke-width=`. Inspect stroke widths,
corner radii, text fit and nearby geometry after edits instead of trusting a successful replacement.

## Verify and hand off

Use [project-tools](../project-tools/SKILL.md) for existing preview helpers. Parse the SVG as XML,
resolve every added state path against the current schema, inspect binding order and ownership,
and run `bash .tools/diagram-renderer/gen-manifest.sh` after static changes. Review manifest and
asset diffs for unrelated changes. A standalone renderer may not reproduce the application's nested
schema resolution and colourizers; a rendered image alone does not verify popovers or hit targets.

Use [testing-with-playwright](../testing-with-playwright/SKILL.md) for browser verification. Preview
undeployed changes by overriding only the edited static-file requests in the local UI, following
the project's API-tunnel setup. Exercise the affected readings, enum cards, property order,
hover enter/leave and click targets with real gestures. Include relevant connected/disconnected,
running/stopped, locked or alarm cases; label synthetic cases separately from real API data.
Check scrolling and closing detail popovers, and touch interaction when affected.

Capture after gestures and popup transitions settle; a screenshot during opening animation is
inadequate evidence. Inspect the images for clipping and readable text. Save previews in
`.previews/`; when making a report, keep its images beside it and use relative Markdown links.
Document confirmed channel mappings and remaining uncertainty in the device README. Report actual
checks and local/deployed status accurately, and sign out the browser session created for checking.

For collector changes, also provide decoded function diffs and appropriate offline/live validation
through the mapping skill. Use [commit-message](../commit-message/SKILL.md) for a concise proposed
subject. Creating bindings does not itself authorize deployment, equipment commands or a commit.
