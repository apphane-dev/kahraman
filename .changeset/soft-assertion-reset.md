---
'kahraman': patch
---

`I.init` clears failures collected by `I.hopeThat`. When a story stopped before `I.hopeThat.noErrors()`, the next story that shared the actor reported its failures.
