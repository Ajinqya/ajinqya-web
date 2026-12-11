# Neutral Palette Adoption

Observed on 2026-10-17 at [Interfere Colors](https://design.interfere.com/colors/).
The values below retain its live P3 neutral coordinates and opacity, including custom page/shell/modal values.
These are additive definitions; older grey values remain available for saved directions.
The active direction adopts the new role bindings once. Saved preset records are not mutated; applying one creates an active direction with the current appearance policy.

## Semantic Changes

Starter values only. Light and dark are listed separately. Alpha values are composited on their actual surface before contrast checks.

| Role / Mode | Before | After |
| --- | --- | --- |
| surfaceInverse / light | `oklch(0.206225 0.015956 296.430949)` | `#000` |
| textInverse / light | `oklch(1 0 0)` | `#fff` |
| background / light | `oklch(1 0 0)` | `#fff` |
| foreground / light | `oklch(0.206225 0.015956 296.430949)` | `color(display-p3 0 0 0 / 0.875)` |
| card / light | `oklch(0.985 0.000798 296.430949)` | `#fff` |
| cardForeground / light | `oklch(0.206225 0.015956 296.430949)` | `color(display-p3 0 0 0 / 0.875)` |
| popover / light | `oklch(0.985 0.000798 296.430949)` | `#fff` |
| popoverForeground / light | `oklch(0.206225 0.015956 296.430949)` | `color(display-p3 0 0 0 / 0.875)` |
| primaryForeground / light | `oklch(1 0 0)` | `#fff` |
| secondary / light | `oklch(0.962 0.001596 296.430949)` | `color(display-p3 0 0 0 / 0.063)` |
| secondaryForeground / light | `oklch(0.206225 0.015956 296.430949)` | `color(display-p3 0 0 0 / 0.875)` |
| muted / light | `oklch(0.962 0.001596 296.430949)` | `color(display-p3 0 0 0 / 0.024)` |
| mutedForeground / light | `oklch(0.446 0.009574 296.430949)` | `color(display-p3 0 0 0 / 0.608)` |
| border / light | `oklch(0.925 0.003191 296.430949)` | `color(display-p3 0 0 0 / 0.063)` |
| input / light | `oklch(0.925 0.003191 296.430949)` | `color(display-p3 0 0 0 / 0.153)` |
| rule / light | `oklch(0.925 0.003191 296.430949)` | `color(display-p3 0 0 0 / 0.024)` |
| destructiveForeground / light | `oklch(1 0 0)` | `#fff` |
| bg-neutral-weakest / light | `oklch(0.985 0.000798 296.430949)` | `color(display-p3 0.975 0.975 0.975)` |
| icon-neutral-strong / light | `oklch(0.37 0.011169 296.430949)` | `color(display-p3 0 0 0 / 0.875)` |
| bg-shell / light | `oklch(0.962 0.001596 296.430949)` | `oklch(97.3% 0 0)` |
| bg-sunken / light | `oklch(0.962 0.001596 296.430949)` | `color(display-p3 0 0 0 / .05)` |
| bg-control-hover / light | `oklch(0.925 0.003191 296.430949)` | `color(display-p3 0 0 0 / 0.09)` |
| bg-control-pressed / light | `oklch(0.87 0.004787 296.430949)` | `color(display-p3 0 0 0 / 0.122)` |
| primaryHover / light | Not defined | `oklch(0.416261 0.180539 281.889752)` |
| primaryPressed / light | Not defined | `oklch(0.340115 0.142751 281.889752)` |
| destructiveHover / light | Not defined | `oklch(0.472183 0.179594 29.481957)` |
| destructivePressed / light | Not defined | `oklch(0.385808 0.142005 29.481957)` |
| surfaceInverse / dark | `oklch(1 0 0)` | `#fff` |
| textInverse / dark | `oklch(0.206225 0.015956 296.430949)` | `#000` |
| background / dark | `oklch(0.206225 0.015956 296.430949)` | `oklch(15% 0 0)` |
| foreground / dark | `oklch(1 0 0)` | `color(display-p3 1 1 1 / 0.929)` |
| card / dark | `oklch(0.22 0.015158 296.430949)` | `color(display-p3 0.067 0.067 0.067)` |
| cardForeground / dark | `oklch(1 0 0)` | `color(display-p3 1 1 1 / 0.929)` |
| popover / dark | `oklch(0.22 0.015158 296.430949)` | `oklch(25.2% 0 0)` |
| popoverForeground / dark | `oklch(1 0 0)` | `color(display-p3 1 1 1 / 0.929)` |
| primary / dark | `oklch(0.722213 0.148667 282.570087)` | `oklch(0.507635 0.209929 281.889752)` |
| primaryForeground / dark | `oklch(0.206225 0.015956 296.430949)` | `#fff` |
| secondary / dark | `oklch(0.242 0.01436 296.430949)` | `color(display-p3 1 1 1 / 0.071)` |
| secondaryForeground / dark | `oklch(1 0 0)` | `color(display-p3 1 1 1 / 0.929)` |
| muted / dark | `oklch(0.242 0.01436 296.430949)` | `color(display-p3 1 1 1 / 0.034)` |
| mutedForeground / dark | `oklch(0.87 0.004787 296.430949)` | `color(display-p3 1 1 1 / 0.685)` |
| border / dark | `oklch(0.37 0.011169 296.430949)` | `color(display-p3 1 1 1 / 0.071)` |
| input / dark | `oklch(0.37 0.011169 296.430949)` | `color(display-p3 1 1 1 / 0.172)` |
| rule / dark | `oklch(0.37 0.011169 296.430949)` | `color(display-p3 1 1 1 / 0.034)` |
| destructive / dark | `oklch(0.729768 0.166879 29.487623)` | `oklch(0.575832 0.20883 29.481957)` |
| destructiveForeground / dark | `oklch(0.206225 0.015956 296.430949)` | `#fff` |
| bg-neutral-weakest / dark | `oklch(0.22 0.015158 296.430949)` | `color(display-p3 0.098 0.098 0.098)` |
| icon-neutral-strong / dark | `oklch(0.925 0.003191 296.430949)` | `color(display-p3 1 1 1 / 0.929)` |
| bg-shell / dark | `oklch(0.22 0.015158 296.430949)` | `#000` |
| bg-sunken / dark | `oklch(0.206225 0.015956 296.430949)` | `color(display-p3 0 0 0 / .4)` |
| bg-control-hover / dark | `oklch(0.28 0.012765 296.430949)` | `color(display-p3 1 1 1 / 0.105)` |
| bg-control-pressed / dark | `oklch(0.37 0.011169 296.430949)` | `color(display-p3 1 1 1 / 0.134)` |
| primaryHover / dark | Not defined | `oklch(0.416261 0.180539 281.889752)` |
| primaryPressed / dark | Not defined | `oklch(0.340115 0.142751 281.889752)` |
| destructiveHover / dark | Not defined | `oklch(0.472183 0.179594 29.481957)` |
| destructivePressed / dark | Not defined | `oklch(0.385808 0.142005 29.481957)` |

## Added Definitions

| Definition | Before | After |
| --- | --- | --- |
| grey-light-1 | Not defined | `color(display-p3 0.988 0.988 0.988)` |
| grey-light-2 | Not defined | `color(display-p3 0.975 0.975 0.975)` |
| grey-light-3 | Not defined | `color(display-p3 0.939 0.939 0.939)` |
| grey-light-4 | Not defined | `color(display-p3 0.908 0.908 0.908)` |
| grey-light-5 | Not defined | `color(display-p3 0.88 0.88 0.88)` |
| grey-light-6 | Not defined | `color(display-p3 0.849 0.849 0.849)` |
| grey-light-7 | Not defined | `color(display-p3 0.807 0.807 0.807)` |
| grey-light-8 | Not defined | `color(display-p3 0.732 0.732 0.732)` |
| grey-light-9 | Not defined | `color(display-p3 0.553 0.553 0.553)` |
| grey-light-10 | Not defined | `color(display-p3 0.512 0.512 0.512)` |
| grey-light-11 | Not defined | `color(display-p3 0.392 0.392 0.392)` |
| grey-light-12 | Not defined | `color(display-p3 0.125 0.125 0.125)` |
| grey-light-a1 | Not defined | `color(display-p3 0 0 0 / 0.012)` |
| grey-light-a2 | Not defined | `color(display-p3 0 0 0 / 0.024)` |
| grey-light-a3 | Not defined | `color(display-p3 0 0 0 / 0.063)` |
| grey-light-a4 | Not defined | `color(display-p3 0 0 0 / 0.09)` |
| grey-light-a5 | Not defined | `color(display-p3 0 0 0 / 0.122)` |
| grey-light-a6 | Not defined | `color(display-p3 0 0 0 / 0.153)` |
| grey-light-a7 | Not defined | `color(display-p3 0 0 0 / 0.192)` |
| grey-light-a8 | Not defined | `color(display-p3 0 0 0 / 0.267)` |
| grey-light-a9 | Not defined | `color(display-p3 0 0 0 / 0.447)` |
| grey-light-a10 | Not defined | `color(display-p3 0 0 0 / 0.486)` |
| grey-light-a11 | Not defined | `color(display-p3 0 0 0 / 0.608)` |
| grey-light-a12 | Not defined | `color(display-p3 0 0 0 / 0.875)` |
| grey-dark-1 | Not defined | `color(display-p3 0.067 0.067 0.067)` |
| grey-dark-2 | Not defined | `color(display-p3 0.098 0.098 0.098)` |
| grey-dark-3 | Not defined | `color(display-p3 0.135 0.135 0.135)` |
| grey-dark-4 | Not defined | `color(display-p3 0.163 0.163 0.163)` |
| grey-dark-5 | Not defined | `color(display-p3 0.192 0.192 0.192)` |
| grey-dark-6 | Not defined | `color(display-p3 0.228 0.228 0.228)` |
| grey-dark-7 | Not defined | `color(display-p3 0.283 0.283 0.283)` |
| grey-dark-8 | Not defined | `color(display-p3 0.375 0.375 0.375)` |
| grey-dark-9 | Not defined | `color(display-p3 0.431 0.431 0.431)` |
| grey-dark-10 | Not defined | `color(display-p3 0.484 0.484 0.484)` |
| grey-dark-11 | Not defined | `color(display-p3 0.706 0.706 0.706)` |
| grey-dark-12 | Not defined | `color(display-p3 0.933 0.933 0.933)` |
| grey-dark-a1 | Not defined | `color(display-p3 0 0 0 / 0)` |
| grey-dark-a2 | Not defined | `color(display-p3 1 1 1 / 0.034)` |
| grey-dark-a3 | Not defined | `color(display-p3 1 1 1 / 0.071)` |
| grey-dark-a4 | Not defined | `color(display-p3 1 1 1 / 0.105)` |
| grey-dark-a5 | Not defined | `color(display-p3 1 1 1 / 0.134)` |
| grey-dark-a6 | Not defined | `color(display-p3 1 1 1 / 0.172)` |
| grey-dark-a7 | Not defined | `color(display-p3 1 1 1 / 0.231)` |
| grey-dark-a8 | Not defined | `color(display-p3 1 1 1 / 0.332)` |
| grey-dark-a9 | Not defined | `color(display-p3 1 1 1 / 0.391)` |
| grey-dark-a10 | Not defined | `color(display-p3 1 1 1 / 0.445)` |
| grey-dark-a11 | Not defined | `color(display-p3 1 1 1 / 0.685)` |
| grey-dark-a12 | Not defined | `color(display-p3 1 1 1 / 0.929)` |
| white-static | Not defined | `#fff` |
| black-static | Not defined | `#000` |
| neutral-shell-light | Not defined | `oklch(97.3% 0 0)` |
| neutral-page-dark | Not defined | `oklch(15% 0 0)` |
| neutral-raised-dark | Not defined | `oklch(25.2% 0 0)` |
| black-alpha-5 | Not defined | `color(display-p3 0 0 0 / .05)` |
| black-alpha-40 | Not defined | `color(display-p3 0 0 0 / .4)` |

## Mode Policy

Solid brand and destructive actions use static white foregrounds. Their fixed fills and state colors choose existing ramp stops with at least 4.5:1 contrast against white. Other semantic colors remain adaptive.
Physical brand stops, custom token names, type recipes, and saved source directions are retained.
The flat navbar consumes normal surface/foreground roles rather than inverse navigation roles.

Neutral scale copyright and permission are retained in `public/licenses/radix-colors.txt`. No dependency was added.
