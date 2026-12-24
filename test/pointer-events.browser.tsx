import { test } from 'vitest'
import { renderContext, actor } from './kits/react'
import { button, role, text } from '../src/index'
import { useState } from 'react'
import { expect } from 'storybook/test'
// Clicks on targets that do not take pointer events: one that turns them off
// itself, as Vuetify's select input does, and one inside a container that
// turns them off, as an overlay does during its open transition.

const blockMs = 200

const PassThroughCombobox = () => {
	const [open, setOpen] = useState(false)
	const [value, setValue] = useState('')
	return (
		<>
			{/* The field, not the input, opens the listbox. */}
			<div onClick={() => setOpen(true)}>
				<input
					role="combobox"
					aria-label="Fruit"
					aria-expanded={open}
					value={value}
					readOnly
					style={{ pointerEvents: 'none' }}
				/>
			</div>
			{open && (
				<ul role="listbox" aria-label="Fruits">
					<li role="option" aria-selected={value === 'Apple'} onClick={() => setValue('Apple')}>
						Apple
					</li>
				</ul>
			)}
		</>
	)
}

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/pointer-events.stories.tsx
test('selectOption clicks the field under the input', async () => {
	const context = renderContext(<PassThroughCombobox />)
	const I = actor(context)
	const fruit = role('combobox', 'Fruit')
	await I.selectOption(fruit, 'Apple')
	await I.seeInField(fruit, 'Apple')
})

const BlockedContainer = ({ permanent = false }: { permanent?: boolean }) => {
	const [blocked, setBlocked] = useState(permanent)
	const [clicks, setClicks] = useState(0)
	const block = () => {
		setBlocked(true)
		setTimeout(() => setBlocked(permanent), blockMs)
	}
	return (
		<>
			<button onClick={block}>Block briefly</button>
			<div style={{ pointerEvents: blocked ? 'none' : 'auto' }}>
				<button onClick={() => setClicks((n) => n + 1)}>Inside</button>
			</div>
			<p>Clicked {clicks}</p>
		</>
	)
}

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/pointer-events.stories.tsx
test('click waits while the container turns pointer events off', async () => {
	const context = renderContext(<BlockedContainer />)
	const I = actor(context)
	await I.click(button('Block briefly'))
	await I.click(button('Inside'))
	await I.see(text('Clicked 1'))
})

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/pointer-events.stories.tsx
test('click fails on a target a user cannot reach', async () => {
	const context = renderContext(<BlockedContainer permanent />)
	const I = actor(context, { actionTimeout: 100 })
	await expect(I.click(button('Inside'))).rejects.toThrow(
		'Unable to perform pointer interaction as the element',
	)
	await I.see(text('Clicked 0'))
})

const CoveredField = () => {
	const [fieldClicks, setFieldClicks] = useState(0)
	const [coverClicks, setCoverClicks] = useState(0)
	return (
		<>
			<div
				style={{ position: 'relative', width: 320, height: 120 }}
				onClick={() => setFieldClicks((n) => n + 1)}
			>
				<input
					aria-label="Covered field"
					readOnly
					style={{ pointerEvents: 'none', width: 120, height: 40 }}
				/>
				<button
					style={{ position: 'absolute', inset: 0 }}
					onClick={(event) => {
						event.stopPropagation()
						setCoverClicks((n) => n + 1)
					}}
				>
					Covering control
				</button>
			</div>
			<p>Field clicks {fieldClicks}</p>
			<p>Cover clicks {coverClicks}</p>
		</>
	)
}

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/pointer-events.stories.tsx
test('click never redirects through an overlapping control', async () => {
	const context = renderContext(<CoveredField />)
	const I = actor(context, { actionTimeout: 100 })
	await expect(I.click(role('textbox', 'Covered field'))).rejects.toThrow(
		'Unable to perform pointer interaction as the element',
	)
	await I.see(text('Field clicks 0'))
	await I.see(text('Cover clicks 0'))
})

const OffsetField = () => {
	const [clicks, setClicks] = useState(0)
	return (
		<>
			<div
				style={{ position: 'relative', width: 400, height: 120 }}
				onClick={() => setClicks((n) => n + 1)}
			>
				<input
					aria-label="Offset field"
					readOnly
					style={{
						position: 'absolute',
						left: 0,
						top: 0,
						width: 100,
						height: 40,
						pointerEvents: 'none',
					}}
				/>
				<button style={{ position: 'absolute', right: 0, top: 0, width: 250, height: 120 }}>
					Parent center is covered
				</button>
			</div>
			<p>Offset clicks {clicks}</p>
		</>
	)
}

// Seen in: https://github.com/apphane-dev/kahraman/blob/700c4d558342e532469751fffa97a00406a25bff/conformance/kits/react-aria/regressions/pointer-events.stories.tsx
test('fallback hit testing uses the original target, not the parent center', async () => {
	const context = renderContext(<OffsetField />)
	const I = actor(context)
	await I.click(role('textbox', 'Offset field'))
	await I.see(text('Offset clicks 1'))
})
