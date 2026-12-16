# Agent instructions

## Necessity before machinery

Prefer the smallest implementation that meets the requirement. Every retry,
wait, fallback, option, wrapper, check and test costs maintenance, and its
practical value must pay for it.

Before adding preventive code, name:

1. The concrete requirement or failure it addresses: a plausible failing input
   and the wrong result someone would see. For actor behavior, link where that
   input occurs: a spec, or the source of a library, product or test tool.
   `test/test-sources.test.ts` requires that link above each actor browser test.
2. Why types, lint, the formatter, library behavior or the current code do not
   already handle it.
3. The simplest alternative, including adding nothing.

A plausible regression from a likely edit counts as a failure. If you cannot
name a requirement or failure, or an existing mechanism already handles it, do
not build it. "Safer" or "more robust" is not a failure. A replacement for
unneeded code passes the same test.

Review findings follow the same rule: a reviewer's scenario is a claim until a
source shows it. Example: a review says a native select may add its options on
focus and asks `selectOption` to click the select before the lookup. No spec or
real source shows such a select, so the click is not built. Guards also cost
real cases: a check that the chosen option stays selected rejects a select that
returns to its placeholder after each choice.
