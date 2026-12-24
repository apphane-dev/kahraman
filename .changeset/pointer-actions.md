---
'kahraman': minor
---

`I.hover(locator)` and `I.doubleClick(locator)` wait for their target like `click` and appear in the step trace.

**Breaking (types):** `UserEvent` requires `hover` and `dblClick`. Storybook contexts and `userEvent.setup()` already have them. A hand-built `userEvent` object must add both.
