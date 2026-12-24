# kahraman

## 0.6.0

### Minor Changes

- c599cf6: `I.fill(locator, value, { tab: false })` leaves the focus in the field. Without the option, `fill` still presses Tab.
- e3cd328: `I.hover(locator)` and `I.doubleClick(locator)` wait for their target like `click` and appear in the step trace.
  
  **Breaking (types):** `UserEvent` requires `hover` and `dblClick`. Storybook contexts and `userEvent.setup()` already have them. A hand-built `userEvent` object must add both.
- 666a3db: `I.retryTo` takes a description as its fourth argument. The step trace shows `I.retryTo(…, 3, 200, "export is ready")`.

### Patch Changes

- d96ded9: Actions wait for a missing target when `parameters.kahraman.getElementError` returns a custom error. They failed at once, and `I.seeNumberOfElements(locator, 0)` failed on an absent element.
- c599cf6: `I.fill` clicks the field once. It used to click twice, which closed a popup that toggles on click.
- a2d97b2: `I.init` clears unreported `I.hopeThat` failures when a new story context object arrives. Composed play functions that share a context keep their failures until `I.hopeThat.noErrors()` reports them.
- 60e22c5: The step trace marks a call that was still running when an inner step failed with `▶`. It showed a failed page-actor method as `✔`.

## 0.5.3

### Patch Changes

- 7d2ff7f: The `kahraman-storybook-testing` skill says that `selectOption` matches a native option's accessible name, not its `value`, and that `fill` presses Tab, so text that must keep focus goes through `I.clear` and `userEvent.type`. It lists hover and double click as raw `userEvent` calls, says that locators search the document body by default, and has a shorter description that says when to load it.

## 0.5.2

### Patch Changes

- 4a3c51a: `I.selectOption` on a native `<select>` waits for the option, selects it once, and returns. Since 0.5.0 it also clicked the select first when the option was missing, repeated the selection when focus replaced the select or option, and waited for the option to stay selected. It does none of these now. A select that goes back to its placeholder after each choice, such as a preset picker, works with `I.selectOption`. When the app applies the value later, check it with `waitFor` after the step. A disabled select or option, including one inside a disabled fieldset or optgroup, fails the step.

## 0.5.1

### Patch Changes

- 72def76: Stop publishing the `brand/` images, which cut the install size by about 153 kB.

## 0.5.0

### Minor Changes

- 68e8003: `I.click`, `I.fill`, `I.clear`, and the trigger of `I.selectOption` wait for their locator to match, up to Testing Library's `asyncUtilTimeout`, so an action right after an overlay opens or closes finds a target the overlay hid for a moment. Only a missing element is retried: an ambiguous or invalid locator fails at once, and the action runs once. `createActor({ actionTimeout })` sets the wait for one actor; `0` disables it. Actions use immediate role/text lookups for explicit waiting locators and their scopes, keeping the action deadline in control. Polling stops at that deadline, after one last lookup in case a long task delayed the poll. `I.see` and `I.dontSee` add no wait themselves; an explicitly waiting locator can still wait before `I.see` asserts.
- 89c172d: **Breaking:** locators search the story document's body by default, so they find dialogs, menus, popovers, and toasts a UI kit portals out of `canvasElement`. `.within('global')` is removed. Stories that share a document, as on a docs page, share that scope.
  
  To migrate `.within('global')`, omit it only when no actor scope is active. Inside `I.within(...)`, omitting it keeps the locator in that scope; use `.within(context.canvasElement.ownerDocument.body)` to escape to the document body and find portalled content. `.within(context.canvasElement)` deliberately limits the query to the canvas and excludes content portalled outside it.
  
  Actors exclude `script, style, .sb-wrapper, .sb-wrapper *` from text queries by default, since Storybook's placeholder text ("No Preview", an args table) would otherwise match. `createActor({ textIgnore })` replaces the selector for that actor, including when user content uses `.sb-wrapper`; `false` disables filtering. A query's `.options({ ignore })` overrides the actor setting. Role queries are unchanged.
- ebf938a: Add `I.seeFocused(locator)`, `I.focus(locator)`, and `I.tab({ shift })`. `seeFocused` waits until the target has focus. `focus` waits for its target like `click` and fails if the element cannot take focus. `tab` calls the context's `userEvent.tab`.
- fefe357: `I.selectOption` on a native `<select>` picks the option through user-event's `selectOptions`, so the value changes and `change` fires. A hand-built `StoryContext` must now provide `userEvent.selectOptions`; Storybook's context already does.
  
  Native option lookup also waits within `optionTimeout`. Trigger resolution and the native/custom branch choice happen after `clickDelay`, so a replacement during that delay is not missed.
- fefe357: Add an `optionTimeout` actor option: how long `selectOption` waits for the option after opening the trigger. Unset, it follows Testing Library's `asyncUtilTimeout`.
- 68e8003: `I.click` and `I.selectOption` handle a target with `pointer-events: none`. When the target turned it off itself and the browser hits its parent at the target's center, as with Vuetify's select input, they click the parent; a covering control is never clicked instead. Otherwise the action waits within `actionTimeout`, as during an overlay's open transition, then user-event reports why it cannot click.

### Patch Changes

- 68e8003: `I.selectOption` looks up the option in every element the trigger's `aria-controls` names, and needs it to be unique there, so another open listbox with an option of the same name no longer makes the lookup ambiguous. Each try looks up the trigger and its popup again, since opening may replace the trigger's node, and a named popup that has not mounted yet is waited for. A trigger without `aria-controls` still needs the option to be unique in the document. `optionTimeout` covers both finding the option and waiting until it takes clicks.
- fefe357: `selectOption` waits for the option to appear after opening the trigger, up to Testing Library's `asyncUtilTimeout` (1 s by default), so it works with listboxes that fill late: lazy mounting, open transitions, or options loaded on open. Based on #10.
- 92180ca: `I.fill` and `I.clear` accept a `<textarea>` as well as an `<input>`.
  
  `I.fill` treats braces and brackets as literal text instead of keyboard commands.
  For textareas, CRLF and CR line endings are normalized to LF and each line break
  is typed as Enter, so the application's Enter handlers can handle or prevent it.
  
  An empty `I.fill(field, '')` clears either kind of field and keeps fill's blur behavior.

## 0.4.1

### Patch Changes

- e37a036: Accept the `userEvent` imported from `storybook/test` in `I.init` under `exactOptionalPropertyTypes`. Its `type()` options are stricter than the `userEvent.setup()` instance's, so the context failed to typecheck.

## 0.4.0

### Minor Changes

- 86e3c77: `I.init(context)` accepts a Storybook `StoryContext`, whose `userEvent` is a `userEvent.setup()` instance, as well as a context carrying the direct `userEvent` API.
  
  **Breaking (types):** the exported `UserEvent` types only the methods the actor calls (`clear`, `click`, `keyboard`, `tab`, `type`) and each returns `Promise<unknown>`. Code that used the resolved value of `UserEvent['keyboard']` as `System` must narrow or cast it.
- 41dc85e: Support Storybook 11 and its prereleases while retaining Storybook 9 and 10 compatibility. Add an opt-in default addon factory for CSF Next (`addons: [kahraman()]`) with typed diagnostics parameters. Existing named exports and the `kahraman/preview` annotation remain available.
  
  Raise the minimum Node.js version to 22.12 to match Storybook 11.

## 0.3.1

### Patch Changes

- 5e0f70c: Upgrade @changesets/cli 2.31.0 to 3.0.1 (major). Release workflow moved to changesets/action@v2 as required by CLI v3; the v1 action is incompatible with it.

## 0.3.0

### Minor Changes

- f2ad958: Report every actor call as a Storybook Interactions-panel step.

  When the story context provides `context.step` (it does on any Storybook story
  context, including the one loaders receive), each `I.*` call is now reported
  through it. The Interactions panel shows codecept-style, collapsible step
  groups — `I.see(heading "Quarterly report")`, `I.retry()` — with the raw
  Testing-Library / userEvent calls nested inside, instead of a flat stream of
  low-level instrumented calls. Contexts without `step` (portable stories, plain
  Vitest) keep working unchanged.

  Page-actor methods added via `I.extend(...)` are now tracked too: they appear
  in the Interactions panel and in the failure step trace with their inner base
  calls indented one level deeper. As part of this, extension methods are
  wrapped in an async tracker, so they always return a `Promise` — declare them
  `async` (returning a promise), which page actors in practice already do.

## 0.2.1

### Patch Changes

- 3bdbd6c: docs(readme): add the launch video — a 48-second tour of the actor flow, the
  accessibility-first locator DSL, and the step-trace diagnostics, linked from a
  "See it in motion" section with landscape, vertical, and square cuts.

## 0.2.0

### Minor Changes

- e4577c9: Add an opt-in `clickDelay` actor option for pacing interactions during manually played Storybook stories without slowing automated tests by default.

## 0.1.1

### Patch Changes

- c3f0cb0: Accept Storybook 9 and 10.4 story contexts whose `userEvent.setup` signature differs from the version used to build kahraman.

## 0.1.0

### Minor Changes

- f51c100: Initial release: accessibility-first, codecept-style test actor (`createActor`) and locator DSL (`role`, `text`, `heading`, `button`, `link`) for Storybook portable stories and Vitest browser mode, plus an opt-in `kahraman/preview` diagnostics annotation.
