---
'kahraman': minor
---

Add `I.seeFocused(locator)`, `I.focus(locator)`, and `I.tab({ shift })`. `seeFocused` waits until the target has focus. `focus` waits for its target like `click` and fails if the element cannot take focus. `tab` calls the context's `userEvent.tab`.
