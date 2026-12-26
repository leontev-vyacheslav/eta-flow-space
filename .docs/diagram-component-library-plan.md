# Diagram component library and future editor plan

Status: agreed planning direction, saved on **2026-12-26**. Implementation is deferred.
The user approved the proposed architecture and file layout and asked to preserve the
discussion for a later session. This records the plan; it does not authorize starting
implementation, migrating diagrams or building the editor.

## Goal and existing foundation

Build a reusable diagram component library first, then let a future diagram editor use
the same definitions and generation code. The library should also help compose diagrams
before the editor exists.

Existing sources to reuse and verify when resuming:

- [Component guide](mnemoschema-components.md).
- [Numeric component profile](../.tools/diagram-renderer/component-standard.json).
- [Nurlat-5 SVG](../flow-space-statics/devices/nurlat-5-boiler-room/mnemo-schema.svg),
  [CSS](../flow-space-statics/devices/nurlat-5-boiler-room/mnemo-schema.css) and
  [device notes](../flow-space-statics/devices/nurlat-5-boiler-room/README.md).
- [Current SVG loading](../flow-space-ui/src/pages/dashboard-page/components/mnemoschema/mnemoschema.tsx),
  [state application](../flow-space-ui/src/pages/dashboard-page/components/mnemoschema/use-mnemoschema-state-setup.tsx)
  and [popovers](../flow-space-ui/src/pages/dashboard-page/components/mnemoschema/use-mnemoschema-popover.tsx).
- [Restricted state expression interpreter](../flow-space-ui/src/helpers/state-expression.ts).
- [Diagram preview tools](../.tools/diagram-renderer/README.md).
- Project skills: [mnemoschema-standard](../.codex/skills/mnemoschema-standard/SKILL.md)
  and [diagram-state-binding](../.codex/skills/diagram-state-binding/SKILL.md).

## Architecture and formats

```mermaid
flowchart LR
    L[Component library] --> G[SVG generator]
    D[Diagram document] --> G
    G --> S[SVG and CSS]
    S --> A[Existing dashboard]
    E[Future editor] --> D
```

The proposed local package is **`flow-space-diagrams`**. Keep the core usable in
both browsers and Node.js, independent of React, so the editor, gallery and command-line
tools can share it. No external package publication or root workspace conversion was
proposed as a prerequisite.

| Format | Purpose |
|---|---|
| JSON | Component descriptions, properties, ports, preview states and saved diagrams |
| SVG | Reusable artwork with local coordinates and named parts |
| CSS | Hover, transitions and animations |
| TypeScript | Types, component registry, validation and SVG/CSS generation |
| JSON Schema | Validate component definitions and diagram documents |

Proposed directory structure:

```text
flow-space-diagrams/
├── package.json
├── tsconfig.json
├── README.md
├── standard/
│   └── component-standard.json
├── schemas/
│   ├── component.schema.json
│   └── diagram.schema.json
├── components/
│   ├── pump/
│   │   ├── component.json
│   │   ├── symbol.svg
│   │   ├── styles.css
│   │   └── preview-states.json
│   ├── valve/
│   │   └── ...
│   ├── instrument/
│   │   └── ...
│   └── boiler/
│       └── ...
├── src/
│   ├── index.ts
│   ├── types.ts
│   ├── registry.ts
│   ├── validate.ts
│   └── generate.ts
├── examples/
│   └── small-circuit.diagram.json
└── tests/
    ├── generation.test.ts
    └── bindings.test.ts
```

The planned `standard/component-standard.json` would be a relocation of the current
profile, with consumers and documentation updated together. Keep one authoritative
source for dimensions, colours and fonts. Nothing has been moved as part of this plan.

## Component contract

Each component definition describes:

- Type and version, editor title/category and standard geometry profile.
- Configurable properties, such as a caption, orientation or optional actuator.
- Named connection points and their local positions/directions.
- Typed semantic state inputs, such as running, fault, value or position.
- Appearance rules, clickable areas and ordered popup properties.
- Representative states for a visual gallery.

`symbol.svg` contains local artwork with named parts such as `frame`, `rotor` and
`caption`. The generator applies profile dimensions, unique IDs, scoped styles and
device bindings. Shared static artwork may use SVG definitions; dynamic state targets
must remain compatible with the dashboard's DOM-based binding and popover mechanisms.

`styles.css` carries presentation and interaction. `preview-states.json` supplies
running, stopped, fault and missing-data examples as appropriate to the component.

The following metadata is illustrative; the exact schema is not frozen:

```json
{
  "type": "pump",
  "version": 1,
  "title": "Насос",
  "geometryProfile": "pump",
  "properties": {
    "label": {
      "type": "string",
      "default": "Насос"
    }
  },
  "ports": [
    { "id": "inlet", "anchor": "left-center" },
    { "id": "outlet", "anchor": "right-center" }
  ],
  "inputs": {
    "running": { "type": "boolean" },
    "fault": { "type": "boolean" }
  }
}
```

Semantic inputs are mapped per instance to actual device fields. Do not copy controller
enum values, signal polarity or command/position meanings from another site merely
because its artwork matches. Support static/unbound components and preserve the site's
confirmed missing-data behavior.

## Diagram documents and generated assets

Keep site-specific sources beside the existing device assets:

```text
flow-space-statics/devices/<device-code>/
├── diagram.json          # Editable source for a migrated/new diagram
├── mnemo-schema.svg      # Generated dashboard asset
├── mnemo-schema.css      # Generated dashboard asset
├── data-schema.json      # Existing device schema
└── README.md
```

A complete diagram document would contain format and library versions, component
instances and their versions, canvas settings, positions, rotations, labels, device
bindings, explicit connections and pipe routes. Recording versions should make library
upgrades deliberate and reproducible; the exact release retention/migration mechanism
remains to be designed.

Illustrative pump instance within a diagram document:

```json
{
  "id": "network-pump-1",
  "component": "pump",
  "componentVersion": 1,
  "position": { "x": 300, "y": 180 },
  "rotation": 0,
  "properties": {
    "label": "НС1"
  },
  "bindings": {
    "running": {
      "device": "example-boiler-room",
      "path": "networkPumps[0].isWorking"
    },
    "fault": {
      "device": "example-boiler-room",
      "path": "networkPumps[0].isStartError"
    }
  }
}
```

Represent connections explicitly: a connected tee and an unconnected crossing are
different topology even if their lines intersect. The generator should derive the
standard junction dots and crossing bridges from that distinction and routing data.

A helper under **`.tools/diagram-builder/`** would generate current-format SVG/CSS,
including `data-state`, `data-device`, ordered popup bindings and supported restricted
state expressions. Schema formatting should continue to provide units and enum labels.
Use the existing static manifest workflow when generated deployment assets change.

## Development stages and verification

1. **Component catalogue:** extract pumps, valves, instruments, boilers and pipe elements
   from the accepted standard. Build a gallery for representative states and interaction.
2. **Generator prototype:** describe a small circuit in JSON and generate SVG/CSS that
   the existing dashboard can load.
3. **Reusable assemblies:** add tanks, weather widgets, alarm panels and combinations
   such as a boiler with its pump and instruments.
4. **Editor:** component palette, drag/drop, snapping, rotation, pipe connections,
   schema-based binding selection, validation, undo/redo, save/load and export.

The proposed first proof is **one pump, one valve, two instruments and their connecting
pipes**. It should establish the component contract, state mapping and connection model
before the library expands.

Validate generated structure, unique references, schema paths and connections. In the
real dashboard, check geometry, formatted readings, normal/fault/missing states, whole
component hover/restoration, ordered popovers and phone taps as relevant. Keep synthetic
fixtures distinct from live data and save inspectable visual evidence.

Existing diagrams can migrate gradually. Automatic conversion of arbitrary SVG is a
separate task. Assess diagram-specific `mnemo-schema.js` behavior during migration.
For migrated diagrams, edit their document/library source and regenerate deployment
assets rather than allowing source and output to drift.

## Open decisions and resuming work

Still to design: exact JSON schemas, SVG parameter/part conventions, declarative
appearance rules, version upgrade/retention mechanics, pipe-route editing and how the
gallery/editor share the rendering code. No editor framework, storage API or publishing
workflow has been selected.

When the user returns to this topic, start from this document and recheck current
standards/runtime behavior. The user asked to save the plan and return to it later;
implementation has not started.
