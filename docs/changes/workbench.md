# Workbench web

[All projects](../changelog.md#projects) · [Workspace guide](../workbench.md)

## 2026-12-20

- Toasts use 8px of left padding with a leading icon and 12px without one.
- Toasts stack compactly by default. Timed messages fill from the left with `bg-neutral-subtle` until they disappear. Persistent messages wait for dismissal. Adding detail keeps the icon and dismiss button aligned with the first line.
- Made Toast more compact with a smaller icon, square corners and a lighter shadow. A flag marks errors and a circled check marks confirmations.
- Create a Grid avatar from the account menu. Preview and edit it before replacing the profile picture.
- Search, tooltips and menu actions display shortcuts using the shared KBD component. See [Design System](design-system.md).
