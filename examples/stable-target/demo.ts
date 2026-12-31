import { userEvent } from 'storybook/test'
import { createActor } from '../../src/actor'
import { button, text } from '../../src/loc'
import { withStableTarget } from './actor'

const mode = document.querySelector<HTMLSelectElement>('#mode')!
const run = document.querySelector<HTMLButtonElement>('#run')!
const stage = document.querySelector<HTMLElement>('#stage')!
const messages = document.querySelector<HTMLButtonElement>('#messages')!
const toast = document.querySelector<HTMLButtonElement>('#toast')!
const status = document.querySelector<HTMLElement>('#status')!
const click = document.querySelector<HTMLElement>('#click')!
const result = document.querySelector<HTMLElement>('#result')!
const error = document.querySelector<HTMLElement>('#error')!

function reset() {
	delete stage.dataset.mode
	toast.hidden = true
}

document.querySelector('#reaction')!.addEventListener('click', async () => {
	if (!run.disabled) {
		void play()
		return
	}
	stage.dataset.mode = mode.value
	toast.hidden = false
	status.textContent = 'Реакция добавлена'
	if (mode.value === 'brief') {
		await new Promise((resolve) => setTimeout(resolve, 450))
		reset()
	}
	await new Promise(requestAnimationFrame)
	status.textContent = 'Готово'
})
toast.addEventListener('click', () => {
	reset()
	status.textContent = 'Уведомление закрыто'
})
messages.addEventListener('click', () => {
	stage.dataset.clicked = ''
	const { x, width } = messages.getBoundingClientRect()
	const point = document.querySelector('#point')!.getBoundingClientRect()
	const shift = Math.round(x + width / 2 - point.x - point.width / 2)
	click.textContent = shift ? `Нажата · центр +${shift} px` : 'Кнопка нажата'
	click.dataset.ok = 'true'
})

async function play(event?: Event) {
	run.disabled = mode.disabled = true
	reset()
	delete stage.dataset.clicked
	delete result.dataset.ok
	delete click.dataset.ok
	result.textContent = 'Проверка…'
	click.textContent = 'Ожидание'
	error.textContent = ''
	status.textContent = 'До реакции'

	if (event) {
		await new Promise((resolve) => setTimeout(resolve, 600))
	}

	const I = createActor().extend(withStableTarget)
	I.init({ canvasElement: stage, userEvent: userEvent.setup() })
	try {
		await I.seeStableTarget(button('Новые сообщения'), async () => {
			await I.click(button('Добавить реакцию'))
			await I.see(text('Готово').wait())
		})
		result.textContent = 'Точка на кнопке'
		result.dataset.ok = 'true'
	} catch (cause) {
		result.textContent = String(cause).includes('First miss') ? 'Промах' : 'Ошибка'
		result.dataset.ok = 'false'
		error.textContent = String(cause).split('\n\n')[0]!
	}
	await I.click(button('Новые сообщения'))
	run.disabled = mode.disabled = false
}

mode.addEventListener('change', play)
run.addEventListener('click', play)
void play()
