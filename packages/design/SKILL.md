---
name: choose-interface-controls
description: Choose and review components and variants in Ajinkya’s interfaces. Use when building a UI, deciding between controls or checking a proposed interaction against the design system.
---

Start with the task the user wants to complete. Write down what should happen after interaction and what needs to stay visible.

Read the relevant entries in [usage.json](usage.json). Run `node guide.js` from this directory to list purposes or supply a component name to see it beside its alternative. Use [the selection steps](README.md#choosing-a-control) to choose the component and variant. Project requirements and approved decisions outrank draft examples. When guidance is missing, explain the local choice and leave shared guidance unchanged until reviewed.

For example, setting the destination to Discord should leave Discord visible. Compare Select with Menu. If choosing Discord immediately sends the file instead, revisit that decision. Verify the actual outcome before treating a control as correct.

Reuse the host product's existing implementation. Only Kbd is currently available directly from this package. Check the rendered interaction with pointer and keyboard, narrow and wide layouts and applicable appearances. Include failures and cancellation. If a proposal conflicts with a reviewed rule, report the conflict and its effect.
