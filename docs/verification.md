# Intent and verification

Start with the outcome in ordinary language. The agent should supply candidate rules and counterexamples so the author can judge the product decision without enumerating the logic.

## A worked example

Keep nested corners concentric while there is room. A linked child radius plus the actual distance between edges must equal the parent radius. When the distance reaches or exceeds the radius, the child is square. Distance includes the parent border.

A rule that only forbids negative values would allow every corner to be square. A rule that always forces concentricity would erase manual edits. An explicit zero is a manual edit. Relinking removes the override.

Run `node --test --test-name-pattern="Linked corners|Explicit radii" tests/design-system.test.mjs`. The linked check covers 49 frame radii, 21 values for each inset and four borders, or 86,436 integer inputs. A separate check varies each override from 0 to 48 at three parent sizes with default insets. Neither checks browser rendering, persistence or every combination of overrides.

## Working agreement

1. Identify the relevant existing product decision. State the domain, the rule and the exceptions. Look for a plausible wrong implementation that would pass.
2. Test the real code using an independent relationship where possible. Include boundaries and state transitions. For generated inputs record the seed and retain the smallest failing example.
3. Try a deliberate fault in an isolated copy when practical. A check that accepts the fault needs a stronger property or a narrower claim.
4. Report examples, exhaustive finite checks and machine-checked proofs separately. Include assumptions and anything that could not run.

## What the corner checks caught

The linked checks caught an omitted border and a function that always returned zero. They still passed when the implementation treated a zero override as missing. The override check caught that fault because it tests a separate product decision.

The local Rattle experiment is paused. Workbench web changes belong in the primary Next.js checkout only. Keep credentials and live user data out of experimental checkouts.
