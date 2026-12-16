---
'kahraman': patch
---

The `kahraman-storybook-testing` skill says that `selectOption` matches a native option's accessible name, not its `value`, and that `fill` presses Tab, so text that must keep focus goes through `I.clear` and `userEvent.type`. It lists hover and double click as raw `userEvent` calls, says that locators search the document body by default, and has a shorter description that says when to load it.
