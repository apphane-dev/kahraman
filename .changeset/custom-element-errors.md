---
'kahraman': patch
---

Actions wait for a missing target when `parameters.kahraman.getElementError` returns a custom error. They failed at once, and `I.seeNumberOfElements(locator, 0)` failed on an absent element.
