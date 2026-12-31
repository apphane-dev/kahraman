# Does a tap still reach the same button?

Run `pnpm exec vp build examples/stable-target` from the repository root.
Open `.var/stable-target/index.html` in a browser. The file works offline.
Choose **Сдвиг и возврат** to see a button move for 450 ms and return before the click.

```ts
const I = createActor().extend(withStableTarget)
I.init(context)

await I.seeStableTarget(button('New messages'), async () => {
	await I.click(button('Add reaction'))
	await I.see(text('Done').wait())
})
```

The callback sets the observation window. Wait for a visible sign that the transition
has ended. The actor checks the center of the button's intersection with the viewport
before the callback, on animation frames and at completion. The first miss survives
a return to the original position. A callback error takes precedence and stops sampling.

The button can grow or move while the point still hits the original DOM node or a
descendant. An overlay can intercept the point even if the button stays still.
Changes between samples can go undetected.

Run `pnpm run test:browser test/stable-target.browser.ts` to check the extension.
