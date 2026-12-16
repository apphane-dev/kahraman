---
'kahraman': patch
---

`I.selectOption` on a native `<select>` waits for the option, selects it once, and returns. Since 0.5.0 it also clicked the select first when the option was missing, repeated the selection when focus replaced the select or option, and waited for the option to stay selected. It does none of these now. A select that goes back to its placeholder after each choice, such as a preset picker, works with `I.selectOption`. When the app applies the value later, check it with `waitFor` after the step. A disabled select or option, including one inside a disabled fieldset or optgroup, fails the step.
