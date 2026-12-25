# Component guidance

Run `design-guide` to list available choices. Run `design-guide Select` to compare Select with Menu or `design-guide shortcut` to search. Use Node 22.12 or newer. The same records ship as `@ajinqya/design/usage.json`.

## Choosing a control

1. Describe what changes for the person. Does a click perform a command, change a stored value or switch the visible view?
2. Look up the likely component and compare its alternative. Choose a variant by its effect in the surrounding group. Check the example against this task.
3. Treat Draft as a suggestion. Documented guidance reflects existing project decisions. Follow the product brief and approved rules first. Keep exceptions local and explain what the example missed.
4. Verify the interaction by keyboard and pointer, including focus, failure and recovery where relevant. Check the narrow layout and both appearances. Report unverified cases.

## React pilot

Run `npm pack` in this directory. Install the resulting archive in a React app using npm. Only Kbd ships as a React component so far.

```tsx
import { Kbd } from "@ajinqya/design/kbd";
import "@ajinqya/design/kbd.css";

export function SearchHint() {
  return <Kbd>⌘ K</Kbd>;
}
```

The standalone style inherits colour. Set --kbd-ink and --kbd-stroke on the surrounding control for local bindings. Studio supplies --kbd-height, --kbd-padding, --kbd-radius, --kbd-border and --kbd-text at runtime. Explicit --kbd-text-color and --kbd-border-color override local bindings.
