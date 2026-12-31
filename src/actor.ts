import type { AnyLocator, ArrayLocator, Canvas, DefiniteLocator, FluentLocator } from './loc'
import type { StoryContext, UserEvent } from './context'

import { expect, getConfig, waitFor, within as withinElement } from 'storybook/test'

import { isMissingElementError } from './diagnostics'
import { invariant } from './invariant'
import { createErrorAugmenter, stepLabel, type Step } from './steps'

type MaybePromise<T> = T | Promise<T>

// Internal-frame detection and stack retargeting are computed relative to THIS
// module's own URL, so kahraman strips its own frames and surfaces the
// consumer's story / page-actor call site — no hardcoded app paths.
const augmentActorError = createErrorAugmenter(import.meta.url)

// `VITE_TEST_STEPS=true` opts into live per-step logging. It is CONSUMER config
// (a Vite/Vitest define); guarded so the package is safe to import under plain
// Node where `import.meta.env` is undefined.
const liveStepLogging = (): boolean =>
	(import.meta as { env?: Record<string, string | undefined> }).env?.['VITE_TEST_STEPS'] === 'true'

type TrackedCallback = (...args: unknown[]) => Promise<unknown>

/** Wraps an actor method so the call is recorded as a step (trace + Storybook). */
type Track = (name: string, callback: TrackedCallback) => TrackedCallback

const trackBaseMethods = <T extends object>(methods: T, track: Track) =>
	Object.fromEntries(
		Object.entries(methods).map(([name, method]) => [
			name,
			name === 'resolveLocator' || name === 'hopeThat' || typeof method !== 'function'
				? method
				: track(name, method as (...args: unknown[]) => Promise<unknown>),
		]),
	) as T

export interface HopeThat {
	(callback: () => MaybePromise<unknown>): Promise<boolean>
	noErrors(): void
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)))

const sleep = (ms: number) => new Promise((resolve) => globalThis.setTimeout(resolve, ms))

// Testing Library's waitFor polls at the same interval.
const targetPollInterval = 50

const blocksPointer = (el: Element) => getComputedStyle(el).pointerEvents === 'none'

// Hit-test only the visible part of the original target, never the center of
// its potentially much larger parent. An off-screen target has no hit point.
const visibleCenter = (el: HTMLElement) => {
	const rect = el.getBoundingClientRect()
	const viewport = el.ownerDocument.documentElement
	const left = Math.max(0, rect.left)
	const right = Math.min(viewport.clientWidth, rect.right)
	const top = Math.max(0, rect.top)
	const bottom = Math.min(viewport.clientHeight, rect.bottom)
	return right > left && bottom > top ? { x: (left + right) / 2, y: (top + bottom) / 2 } : null
}

function describeHit(element: Element | null) {
	if (!element) {
		return 'no element'
	}
	const id = element.id ? `#${element.id}` : ''
	const label = element.getAttribute('aria-label')
	return element.localName + id + (label ? ` "${label}"` : '')
}

// A limited fallback for self-disabled inputs such as VSelect: redirect only
// when the immediate parent really receives a hit at the target's center.
// Never turn a covering sibling/overlay into a successful parent click.
const pointerTarget = (el: HTMLElement) => {
	if (!blocksPointer(el)) {
		return el
	}
	const parent = el.parentElement
	if (!parent || blocksPointer(parent)) {
		return null
	}
	const point = visibleCenter(el)
	return point && el.ownerDocument.elementFromPoint(point.x, point.y) === parent ? parent : null
}

const assertValidMaxTries = (maxTries: number) => {
	invariant(
		Number.isInteger(maxTries) && maxTries > 0,
		'retryTo maxTries must be a positive integer',
	)
}

const retryAfterFailure = async <T>(
	error: unknown,
	callback: (tryNumber: number) => MaybePromise<T>,
	maxTries: number,
	pollInterval: number,
	tryNumber: number,
): Promise<T> => {
	if (tryNumber >= maxTries) {
		throw toError(error)
	}
	await sleep(pollInterval)
	return attemptRetry(callback, maxTries, pollInterval, tryNumber + 1)
}

const attemptRetry = async <T>(
	callback: (tryNumber: number) => MaybePromise<T>,
	maxTries: number,
	pollInterval: number,
	tryNumber: number,
): Promise<T> => {
	try {
		return await callback(tryNumber)
	} catch (error) {
		return retryAfterFailure(error, callback, maxTries, pollInterval, tryNumber)
	}
}

// Storybook's hidden wrappers contain placeholder text that would otherwise
// match document-wide queries. Keep this policy at the actor boundary.
const storybookChrome = 'script, style, .sb-wrapper, .sb-wrapper *'

const withTextIgnore = (
	canvas: Canvas,
	ignore: NonNullable<ActorOptions['textIgnore']>,
): Canvas => ({
	...canvas,
	getByText: <T extends HTMLElement = HTMLElement>(
		...[value, options]: Parameters<Canvas['getByText']>
	) => canvas.getByText<T>(value, { ignore, ...options }),
	queryByText: <T extends HTMLElement = HTMLElement>(
		...[value, options]: Parameters<Canvas['queryByText']>
	) => canvas.queryByText<T>(value, { ignore, ...options }),
	findByText: <T extends HTMLElement = HTMLElement>(
		...[value, options, waitOptions]: Parameters<Canvas['findByText']>
	) => canvas.findByText<T>(value, { ignore, ...options }, waitOptions),
	getAllByText: <T extends HTMLElement = HTMLElement>(
		...[value, options]: Parameters<Canvas['getAllByText']>
	) => canvas.getAllByText<T>(value, { ignore, ...options }),
	queryAllByText: <T extends HTMLElement = HTMLElement>(
		...[value, options]: Parameters<Canvas['queryAllByText']>
	) => canvas.queryAllByText<T>(value, { ignore, ...options }),
	findAllByText: <T extends HTMLElement = HTMLElement>(
		...[value, options, waitOptions]: Parameters<Canvas['findAllByText']>
	) => canvas.findAllByText<T>(value, { ignore, ...options }, waitOptions),
})

// Actions own their polling budget; fluent role/text .wait() locators must not
// start a second Testing Library wait inside an action or its locator scopes.
const immediateQueries = (canvas: Canvas): Canvas => ({
	...canvas,
	findByRole: async <T extends HTMLElement = HTMLElement>(
		...[value, options]: Parameters<Canvas['findByRole']>
	) => canvas.getByRole<T>(value, options),
	findByText: async <T extends HTMLElement = HTMLElement>(
		...[value, options]: Parameters<Canvas['findByText']>
	) => canvas.getByText<T>(value, options),
	findAllByRole: async <T extends HTMLElement = HTMLElement>(
		...[value, options]: Parameters<Canvas['findAllByRole']>
	) => canvas.getAllByRole<T>(value, options),
	findAllByText: async <T extends HTMLElement = HTMLElement>(
		...[value, options]: Parameters<Canvas['findAllByText']>
	) => canvas.getAllByText<T>(value, options),
})

type ResolutionMode = 'normal' | 'action'

// Inspired by codecept.js — see https://codecept.io/blog/codeceptjs-4/ for the
// actor API this mirrors (selectOption, hopeThat soft assertions, retryTo, etc.)
function createBase(
	ctx: () => StoryContext,
	track: Track,
	actorOptions: ActorOptions,
	softErrors: Error[],
): BaseActor {
	const scopeStack: HTMLElement[] = []

	// The story document's body, so overlays portalled out of the canvas are found.
	function rootCanvas() {
		return withinElement(ctx().canvasElement.ownerDocument.body)
	}

	// aria-controls may name several elements and gives none priority, so
	// search every mounted one and require a single match.
	function popupOption(trigger: HTMLElement, name: string | RegExp) {
		const controls = trigger.getAttribute('aria-controls')?.trim()
		if (!controls) {
			return rootCanvas().getByRole('option', { name })
		}
		const popups = controls
			.split(/\s+/)
			.map((id) => trigger.ownerDocument.getElementById(id))
			.filter((el) => el !== null)
		invariant(popups.length > 0, `Controlled popup "${controls}" has not mounted`)
		const options = new Set(
			popups.flatMap((popup) => withinElement(popup).queryAllByRole('option', { name })),
		)
		const [option] = options
		if (option && options.size === 1) {
			return option
		}
		const found = option ? 'Found multiple elements' : 'Unable to find an accessible element'
		throw getConfig().getElementError(
			`${found} with the role "option" and name "${String(name)}" in "${controls}"`,
			popups[0]!,
		)
	}

	function activeCanvas() {
		const scope = scopeStack.at(-1)
		return scope ? withinElement(scope) : rootCanvas()
	}

	async function resolveScopeLocator(
		scopeLocator: DefiniteLocator,
		resolvingScopes: Set<DefiniteLocator>,
		mode: ResolutionMode,
	): Promise<HTMLElement> {
		if (resolvingScopes.has(scopeLocator)) {
			throw new Error('Circular locator scope detected in .within(...)')
		}
		resolvingScopes.add(scopeLocator)
		try {
			const result = await resolveLocator(scopeLocator, resolvingScopes, mode)
			invariant(
				result instanceof HTMLElement,
				'Expected .within(locator) to resolve to an HTMLElement',
			)
			return result
		} finally {
			resolvingScopes.delete(scopeLocator)
		}
	}

	async function canvasFor(
		locator: AnyLocator,
		resolvingScopes: Set<DefiniteLocator>,
		mode: ResolutionMode,
	): Promise<Canvas> {
		// __within is part of every locator type via LocatorMeta — no cast needed
		const explicitScope = locator.__within
		if (!explicitScope) {
			return activeCanvas()
		}
		if (explicitScope instanceof HTMLElement) {
			return withinElement(explicitScope)
		}
		return withinElement(await resolveScopeLocator(explicitScope, resolvingScopes, mode))
	}

	async function resolveLocator(
		locator: AnyLocator,
		resolvingScopes: Set<DefiniteLocator> = new Set(),
		mode: ResolutionMode = 'normal',
	): Promise<HTMLElement | HTMLElement[] | null> {
		const canvas = withTextIgnore(
			await canvasFor(locator, resolvingScopes, mode),
			actorOptions.textIgnore ?? storybookChrome,
		)
		return await locator(mode === 'action' ? immediateQueries(canvas) : canvas)
	}

	const elementFrom = async (
		locator: DefiniteLocator,
		message = 'Expected locator to resolve to an HTMLElement',
		mode: ResolutionMode = 'normal',
	) => {
		const el = await resolveLocator(locator, new Set(), mode)
		invariant(el instanceof HTMLElement, message)
		return el
	}

	const elementsFrom = async (locator: AnyLocator, options?: { missingAsEmpty?: boolean }) => {
		try {
			const result = await resolveLocator(locator)
			if (Array.isArray(result)) {
				return result
			}
			return result ? [result] : []
		} catch (error) {
			if (options?.missingAsEmpty === true && isMissingElementError(error)) {
				return []
			}
			throw error
		}
	}

	// Repeats only the lookup, and only while nothing matches: an overlay can
	// hide the target for a moment. An ambiguous or invalid locator fails at once.
	const waitForTarget = async (
		locator: DefiniteLocator,
		message: string | undefined,
		deadline: number,
	): Promise<HTMLElement> => {
		try {
			return await elementFrom(locator, message, 'action')
		} catch (error) {
			const remaining = deadline - Date.now()
			if (!isMissingElementError(error) || remaining <= 0) {
				throw error
			}
			// A long task can delay this timer past the deadline while the target
			// renders, so always look once more after sleeping.
			await sleep(Math.min(targetPollInterval, remaining))
			return waitForTarget(locator, message, deadline)
		}
	}

	const actionDeadline = () =>
		Date.now() + (actorOptions.actionTimeout ?? getConfig().asyncUtilTimeout)

	const actionTarget = (locator: DefiniteLocator, message?: string) =>
		waitForTarget(locator, message, actionDeadline())

	// Waits while the target cannot take a click yet, as during an overlay's
	// open transition. At the deadline it returns the target, so user-event
	// reports why it cannot click it.
	const reachable = async (
		resolve: () => Promise<HTMLElement>,
		deadline: number,
	): Promise<HTMLElement> => {
		const el = await resolve()
		const target = pointerTarget(el)
		if (target || Date.now() >= deadline) {
			return target ?? el
		}
		await sleep(targetPollInterval)
		return reachable(resolve, deadline)
	}

	const clickTarget = (locator: DefiniteLocator, deadline: number) =>
		reachable(() => waitForTarget(locator, undefined, deadline), deadline)

	const afterClickDelay = async <T>(resolve: () => Promise<T>): Promise<T> => {
		if (actorOptions.clickDelay && actorOptions.clickDelay > 0) {
			await sleep(actorOptions.clickDelay)
		}
		return resolve()
	}

	const clickElement = async (resolve: () => Promise<HTMLElement>) => {
		await ctx().userEvent.click(await afterClickDelay(resolve))
	}

	const click = (locator: DefiniteLocator) =>
		clickElement(() => clickTarget(locator, actionDeadline()))

	const editInput = async (
		locator: DefiniteLocator,
		expectedValue: string,
		action: (
			el: HTMLInputElement | HTMLTextAreaElement,
			userEvent: UserEvent,
			value: string,
		) => Promise<void>,
	) => {
		const { userEvent } = ctx()
		const message = 'Expected locator to resolve to an <input> or <textarea>'
		const el = await actionTarget(locator, message)
		invariant(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement, message)
		const value =
			el instanceof HTMLTextAreaElement ? expectedValue.replace(/\r\n?/g, '\n') : expectedValue
		await userEvent.click(el)
		await action(el, userEvent, value)
		await waitFor(() => expect(el.value).toBe(value))
		return userEvent
	}

	const seeStableTarget: BaseActor['seeStableTarget'] = async (locator, during) => {
		const target = await elementFrom(locator)
		const name = locator.__label ?? describeHit(target)
		const point = visibleCenter(target)
		invariant(point, `${name} has no point inside the viewport`)

		const { x, y } = point
		const doc = target.ownerDocument
		const view = doc.defaultView!
		const start = view.performance.now()
		function miss(phase: string) {
			const hit = doc.elementFromPoint(x, y)
			if (!target.contains(hit)) {
				const ms = Math.round(view.performance.now() - start)
				return new Error(
					`${name} missed at (${x}, ${y})\nFirst miss at ${phase} (+${ms} ms) → ${describeHit(hit)}`,
				)
			}
		}

		const initial = miss('start')
		if (initial) {
			throw initial
		}

		let firstMiss: Error | undefined
		let frame = 0
		function sample() {
			firstMiss = miss(`frame ${++frame}`)
			if (!firstMiss) {
				pending = view.requestAnimationFrame(sample)
			}
		}
		let pending = view.requestAnimationFrame(sample)
		try {
			await during()
		} finally {
			view.cancelAnimationFrame(pending)
		}
		const failure = firstMiss ?? miss('end')
		if (failure) {
			throw failure
		}
	}

	const scope = async <T>(locator: DefiniteLocator, callback: () => MaybePromise<T>) => {
		const element = await elementFrom(
			locator,
			'Expected scope locator to resolve to an HTMLElement',
		)
		scopeStack.push(element)
		try {
			return await callback()
		} finally {
			scopeStack.pop()
		}
	}

	const retryTo = async <T>(
		callback: (tryNumber: number) => MaybePromise<T>,
		maxTries: number,
		pollInterval = 200,
	) => {
		assertValidMaxTries(maxTries)
		return attemptRetry(callback, maxTries, pollInterval, 1)
	}

	const hopeThat = Object.assign(
		async (callback: () => MaybePromise<unknown>) => {
			try {
				await callback()
				return true
			} catch (error) {
				softErrors.push(toError(error))
				return false
			}
		},
		{
			noErrors: () => {
				if (softErrors.length === 0) {
					return
				}
				const errors = softErrors.splice(0)
				throw new AggregateError(
					errors,
					`${errors.length} soft assertion(s) failed:\n${errors
						.map((error, index) => `${index + 1}) ${error.message}`)
						.join('\n')}`,
				)
			},
		},
	) satisfies HopeThat

	// The browser draws a native select's options outside the page, so pick
	// one the way its picker does. selectOptions clicks the select itself.
	// Choices can arrive after the select renders, so wait for the option.
	const selectNativeOption = async (locator: DefiniteLocator, value: string | RegExp) => {
		const option = await waitForTarget(
			async () => {
				const select = await elementFrom(locator, undefined, 'action')
				invariant(select instanceof HTMLSelectElement, 'Expected a native select')
				return withinElement(select).getByRole('option', { name: value })
			},
			undefined,
			Date.now() + (actorOptions.optionTimeout ?? getConfig().asyncUtilTimeout),
		)
		const select = option.closest('select')
		invariant(option instanceof HTMLOptionElement && select, 'Expected a native option')
		// selectOptions silently skips a disabled select or option. :disabled also
		// covers a disabled fieldset or optgroup around them.
		invariant(
			!select.matches(':disabled') && !option.matches(':disabled'),
			'Expected an enabled select and option',
		)
		await ctx().userEvent.selectOptions(select, option)
	}

	const selectPopupOption = async (
		locator: DefiniteLocator,
		value: string | RegExp,
		deadline: number,
	) => {
		// reachable resolves the trigger before anything reads it.
		let trigger: HTMLElement
		await ctx().userEvent.click(
			await reachable(async () => {
				trigger = await waitForTarget(locator, undefined, deadline)
				return trigger
			}, deadline),
		)
		// Options sit in a portalled listbox even inside I.within(...), and may
		// render after the open: lazy mounting, a transition, or remote data.
		// The trigger's aria-controls names the popup it opened, so an option
		// in another open listbox is never chosen. Without it, the option must
		// be unique in the document. One optionTimeout budget covers finding the
		// option and waiting until it takes clicks.
		const optionDeadline = Date.now() + (actorOptions.optionTimeout ?? getConfig().asyncUtilTimeout)
		await clickElement(() =>
			reachable(
				() =>
					waitFor(
						async () => {
							try {
								trigger = await elementFrom(locator, undefined, 'action')
							} catch (error) {
								// A modal popup can hide its original, still-connected
								// trigger from role queries. Never reuse a detached one.
								if (!trigger.isConnected || !isMissingElementError(error)) {
									throw error
								}
							}
							return popupOption(trigger, value)
						},
						{ timeout: Math.max(0, optionDeadline - Date.now()) },
					),
				optionDeadline,
			),
		)
	}

	const methods = {
		resolveLocator,
		see: async (locator: AnyLocator) => {
			const [el] = await elementsFrom(locator)
			expect(el).toBeInTheDocument()
			invariant(el instanceof HTMLElement, 'Expected locator to resolve to an HTMLElement')
			return el
		},
		seeStableTarget,
		dontSee: async (locator: FluentLocator) => {
			expect(await resolveLocator(locator.maybe())).toBeNull()
		},
		waitExit: async (locator: FluentLocator) => {
			await waitFor(async () => void expect(await resolveLocator(locator.maybe())).toBeNull())
		},
		seeInField: async (locator: DefiniteLocator, value: string | number) => {
			expect(await elementFrom(locator)).toHaveValue(value)
		},
		dontSeeInField: async (locator: DefiniteLocator, value: string | number) => {
			expect(await elementFrom(locator)).not.toHaveValue(value)
		},
		seeChecked: async (locator: DefiniteLocator) => {
			expect(await elementFrom(locator)).toBeChecked()
		},
		// Focus often moves in an effect after the action, so wait for it.
		seeFocused: async (locator: DefiniteLocator) => {
			await waitFor(async () => expect(await elementFrom(locator)).toHaveFocus())
		},
		dontSeeChecked: async (locator: DefiniteLocator) => {
			expect(await elementFrom(locator)).not.toBeChecked()
		},
		seeDisabled: async (locator: DefiniteLocator) => {
			expect(await elementFrom(locator)).toBeDisabled()
		},
		dontSeeDisabled: async (locator: DefiniteLocator) => {
			expect(await elementFrom(locator)).not.toBeDisabled()
		},
		seeAttribute: async (locator: DefiniteLocator, name: string, value?: string | RegExp) => {
			const el = await elementFrom(locator)
			if (value === undefined) {
				expect(el).toHaveAttribute(name)
			} else {
				expect(el).toHaveAttribute(name, value)
			}
		},
		dontSeeAttribute: async (locator: DefiniteLocator, name: string) => {
			expect(await elementFrom(locator)).not.toHaveAttribute(name)
		},
		seeNumberOfElements: async (locator: AnyLocator, count: number) => {
			expect(await elementsFrom(locator, { missingAsEmpty: count === 0 })).toHaveLength(count)
		},
		grabTextFrom: async (locator: DefiniteLocator) =>
			(await elementFrom(locator)).textContent ?? '',
		grabTextFromAll: async (locator: ArrayLocator) =>
			(await elementsFrom(locator)).map((el) => el.textContent ?? ''),
		grabValueFrom: async (locator: DefiniteLocator) => {
			const el = await elementFrom(locator)
			invariant('value' in el, 'Expected locator to resolve to a value-bearing element')
			return String(el.value)
		},
		click,
		fill: async (locator: DefiniteLocator, value: string, { tab = true }: FillOptions = {}) => {
			if (value === '') {
				await methods.clear(locator)
				if (tab) {
					await ctx().userEvent.tab()
				}
				return
			}
			// oxlint-disable-next-line no-shadow
			const userEvent = await editInput(locator, value, async (el, userEvent, textValue) => {
				// fill takes literal text, not user-event's keyboard descriptor syntax.
				const literal = textValue.replaceAll('{', '{{').replaceAll('[', '[[')
				const keys = el instanceof HTMLTextAreaElement ? literal.replace(/\n/g, '{Enter}') : literal
				await userEvent.type(el, keys, {
					// editInput already clicked the field.
					skipClick: true,
					initialSelectionStart: 0,
					initialSelectionEnd: el.value.length,
				})
			})
			if (tab) {
				await userEvent.tab()
			}
		},
		selectOption: async (locator: DefiniteLocator, value: string | RegExp) => {
			const resolved = await afterClickDelay(async () => {
				const deadline = actionDeadline()
				return { trigger: await waitForTarget(locator, undefined, deadline), deadline }
			})
			if (resolved.trigger instanceof HTMLSelectElement) {
				return selectNativeOption(locator, value)
			}
			return selectPopupOption(locator, value, resolved.deadline)
		},
		clear: async (locator: DefiniteLocator) => {
			await editInput(locator, '', async (el, userEvent) => {
				await userEvent.clear(el)
			})
		},
		press: async (key: string) => {
			await ctx().userEvent.keyboard(key)
		},
		focus: async (locator: DefiniteLocator) => {
			const el = await actionTarget(locator)
			el.focus()
			expect(el).toHaveFocus()
		},
		tab: async (options?: { shift?: boolean }) => {
			await ctx().userEvent.tab(options)
		},
		doubleClick: async (locator: DefiniteLocator) => {
			const el = await afterClickDelay(() => clickTarget(locator, actionDeadline()))
			await ctx().userEvent.dblClick(el)
		},
		hover: async (locator: DefiniteLocator) => {
			await ctx().userEvent.hover(await clickTarget(locator, actionDeadline()))
		},
		scope,
		within: scope,
		say: async (message: string) => {
			console.info(message)
		},
		tryTo: async (callback: () => MaybePromise<unknown>) => {
			try {
				await callback()
				return true
			} catch {
				return false
			}
		},
		retryTo,
		hopeThat,
	} satisfies BaseActor

	return trackBaseMethods(methods, track)
}

export interface FillOptions {
	/** Press Tab after typing, so the field loses focus. Defaults to true. */
	tab?: boolean
}

export interface BaseActor {
	resolveLocator(locator: AnyLocator): Promise<HTMLElement | HTMLElement[] | null>
	see(locator: AnyLocator): Promise<HTMLElement>
	/** Check that the original visible center hits the same node or a descendant throughout the callback. */
	seeStableTarget(locator: DefiniteLocator, during: () => MaybePromise<unknown>): Promise<void>
	dontSee(locator: FluentLocator): Promise<void>
	waitExit(locator: FluentLocator): Promise<void>
	seeInField(locator: DefiniteLocator, value: string | number): Promise<void>
	dontSeeInField(locator: DefiniteLocator, value: string | number): Promise<void>
	seeChecked(locator: DefiniteLocator): Promise<void>
	seeFocused(locator: DefiniteLocator): Promise<void>
	dontSeeChecked(locator: DefiniteLocator): Promise<void>
	seeDisabled(locator: DefiniteLocator): Promise<void>
	dontSeeDisabled(locator: DefiniteLocator): Promise<void>
	seeAttribute(locator: DefiniteLocator, name: string, value?: string | RegExp): Promise<void>
	dontSeeAttribute(locator: DefiniteLocator, name: string): Promise<void>
	seeNumberOfElements(locator: AnyLocator, count: number): Promise<void>
	grabTextFrom(locator: DefiniteLocator): Promise<string>
	grabTextFromAll(locator: ArrayLocator): Promise<string[]>
	grabValueFrom(locator: DefiniteLocator): Promise<string>
	click(locator: DefiniteLocator): Promise<void>
	fill(locator: DefiniteLocator, value: string, options?: FillOptions): Promise<void>
	selectOption(locator: DefiniteLocator, value: string | RegExp): Promise<void>
	clear(locator: DefiniteLocator): Promise<void>
	press(key: string): Promise<void>
	focus(locator: DefiniteLocator): Promise<void>
	tab(options?: { shift?: boolean }): Promise<void>
	doubleClick(locator: DefiniteLocator): Promise<void>
	hover(locator: DefiniteLocator): Promise<void>
	scope<T>(locator: DefiniteLocator, callback: () => MaybePromise<T>): Promise<T>
	within<T>(locator: DefiniteLocator, callback: () => MaybePromise<T>): Promise<T>
	say(message: string): Promise<void>
	tryTo(callback: () => MaybePromise<unknown>): Promise<boolean>
	retryTo<T>(
		callback: (tryNumber: number) => MaybePromise<T>,
		maxTries: number,
		pollInterval?: number,
		/** Shown in the step trace and the Interactions panel. */
		description?: string,
	): Promise<T>
	hopeThat: HopeThat
}

/**
 * Extension methods are wrapped in an async tracker at runtime, so every one
 * returns a `Promise`. Mirror that in the types: each function's return type
 * becomes `Promise<Awaited<R>>` (already-async methods are unchanged), while
 * non-function properties pass through untouched.
 */
type Promisified<U> = {
	[K in keyof U]: U[K] extends (...args: infer A) => infer R
		? (...args: A) => Promise<Awaited<R>>
		: U[K]
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export type Actor<T extends {} = {}> = BaseActor &
	T & {
		init(context: StoryContext): void
		// eslint-disable-next-line @typescript-eslint/no-empty-object-type
		extend<U extends {}>(extension: (current: BaseActor & T) => U): Actor<T & Promisified<U>>
	}

// Extension (page-actor) methods are tracked like base methods, so
// `I.seeDetailError()` shows up in the step trace and the Interactions panel
// with its inner base calls nested one level deeper. Extra own properties on a
// function (e.g. a `hopeThat`-style hybrid) are carried over onto the wrapper.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
const trackExtensionMethods = <U extends {}>(extension: U, track: Track): Promisified<U> =>
	Object.fromEntries(
		Object.entries(extension).map(([name, value]) => [
			name,
			typeof value === 'function'
				? Object.assign(track(name, value as TrackedCallback), value)
				: value,
		]),
	) as Promisified<U>

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
function makeActor<M extends {}>(
	methods: BaseActor & M,
	initFn: (context: StoryContext) => void,
	track: Track,
) {
	return Object.assign({}, methods, {
		init: initFn,
		// eslint-disable-next-line @typescript-eslint/no-empty-object-type
		extend<U extends {}>(ext: (current: BaseActor & M) => U) {
			const extra = trackExtensionMethods(ext(methods), track)
			return makeActor<M & Promisified<U>>({ ...methods, ...extra }, initFn, track)
		},
	}) as Actor<M>
}

export interface ActorOptions {
	/**
	 * CSS selector excluded from this actor's text queries. Defaults to
	 * 'script, style, .sb-wrapper, .sb-wrapper *'. A custom selector replaces
	 * the default; false disables filtering. A query's ignore option wins.
	 */
	textIgnore?: NonNullable<Parameters<Canvas['getByText']>[1]>['ignore']
	/**
	 * Milliseconds selectOption waits for the option: in a native select until it
	 * exists, in a popup after opening the trigger until it is found and takes
	 * clicks. Defaults to Testing Library's asyncUtilTimeout (1000 unless configured).
	 */
	optionTimeout?: number
	/**
	 * Milliseconds click, doubleClick, hover, fill, clear, and selectOption's
	 * trigger wait for their locator to match. Only a missing element is
	 * retried, and the action runs once. 0 disables the wait. Defaults to
	 * Testing Library's asyncUtilTimeout.
	 */
	actionTimeout?: number
	/**
	 * Milliseconds to wait before each click. Useful for making interactions
	 * observable when stories are played manually. Defaults to no delay.
	 */
	clickDelay?: number
}

/**
 * Create a fresh actor. Call `I.init(storyContext)` inside a story `play` /
 * test before using any actor method, then drive the UI declaratively:
 *
 * ```ts
 * const I = createActor()
 * I.init(context)
 * await I.see(heading('Dashboard'))
 * await I.click(button('Save'))
 * ```
 */
export const createActor = (options: ActorOptions = {}): Actor => {
	let _ctx: StoryContext | null = null

	function ctx() {
		invariant(_ctx !== null, 'I.init(ctx) must be called before using I methods')
		return _ctx
	}

	const softErrors: Error[] = []
	const steps: Step[] = []
	// Shared nesting counter for step indentation. Correct for the normal
	// sequential-await flow (page-actor methods and scope callbacks nest their
	// inner base calls one level deeper). Interleaved concurrent chains — e.g.
	// `await Promise.all([I.click(a), I.click(b)])` — can read each other's depth
	// and mis-indent the trace; per-chain accuracy would need AsyncLocalStorage,
	// which is not appropriate in the browser test runtime. Best-effort by design:
	// it only affects trace indentation, never control flow or pass/fail.
	let depth = 0

	const track: Track =
		(name, callback) =>
		async (...args) => {
			const step = {
				label: stepLabel(name, args),
				status: 'running' as Step['status'],
				// Clamp so a reset mid-flight (see `invoke`) never yields a negative
				// indent, which would make `'  '.repeat` throw.
				depth: Math.max(0, depth),
			} satisfies Step
			// Captured before any await so the stack still holds the caller frames.
			const callSite = new Error('actor call site')
			steps.push(step)
			if (liveStepLogging()) {
				console.info(`${'  '.repeat(step.depth)}${step.label}`)
			}
			// Nested actor calls (inside a page-actor method or a scope callback)
			// indent one level deeper in the trace.
			const invoke = async () => {
				depth += 1
				try {
					return await callback(...args)
				} finally {
					depth = Math.max(0, depth - 1)
				}
			}
			try {
				// When Storybook provides `context.step` (it is on the story context
				// the loader/play receives), report the call through it so the
				// Interactions panel shows this label as a collapsible step group.
				const storyContext = _ctx
				let result: unknown
				if (storyContext?.step) {
					// Call `step` as a member so a `this`-dependent implementation keeps
					// its receiver (real Storybook's `context.step` needs no `this`). The
					// callback awaits `invoke()` so Storybook nests the inner calls inside
					// this step group; we also capture the promise and await it afterwards
					// so the result is still assigned — and the flow still waits — even if
					// a `step` returns void without awaiting its callback.
					let invocation: Promise<unknown> | undefined
					await storyContext.step(step.label, async () => {
						invocation = invoke()
						await invocation
					})
					result = await invocation
				} else {
					result = await invoke()
				}
				step.status = 'pass'
				return result
			} catch (error) {
				step.status = 'fail'
				if (error instanceof Error) {
					augmentActorError(error, steps, callSite)
				}
				throw error
			}
		}

	return makeActor(
		createBase(ctx, track, options, softErrors),
		(context) => {
			// Composed play functions can initialize the actor with the same context.
			if (context !== _ctx) {
				softErrors.length = 0
			}
			_ctx = context
			steps.length = 0
			depth = 0
		},
		track,
	)
}
