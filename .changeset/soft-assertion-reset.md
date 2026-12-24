---
'kahraman': patch
---

`I.init` clears unreported `I.hopeThat` failures when a new story context object arrives. Composed play functions that share a context keep their failures until `I.hopeThat.noErrors()` reports them.
