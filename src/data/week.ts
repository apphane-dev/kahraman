// One test, one working week. The scene, the stills and the first example share this data.
export const file = 'SignIn.stories.ts';

export const steps = [
  "await I.see(heading('Sign in'))",
  "await I.fill(role('textbox', 'Email'), 'ada@example.com')",
  "await I.click(button('Continue'))",
  "await I.see(heading('Welcome, Ada').wait())",
];

const setup = `import type { Meta, StoryObj } from '@storybook/react-vite'
import { createActor, button, heading, role } from 'kahraman'
import { SignIn } from './SignIn'

const meta = { component: SignIn } satisfies Meta<typeof SignIn>
export default meta

const I = createActor()

export const SignsIn: StoryObj<typeof meta> = {
  play: async (context) => {
    I.init(context)`;

export const story = `${setup}
    ${steps.join('\n    ')}
  },
}`;

export const firstLine = setup.split('\n').length + 1;
export const failedLine = firstLine + 2;
export const missing = 'Unable to find an accessible element with the role "button" and name "Continue"';

export const brokenCaption = 'The test stops at that step. You get the line to look at, before anyone gets stuck.';

export const days = [
  {
    id: 'mon', name: 'Monday', title: 'Write the test', result: 'Pass',
    caption: 'You write one test. The actor plays your user and follows the steps.',
    still: { look: 1, page: 'welcome', at: 'welcome', mood: 'cheer' },
    say: 'I’m the user in your tests.',
  },
  {
    id: 'tue', name: 'Tuesday', title: 'Redesign the page', result: 'Pass',
    caption: 'The page gets a new layout, new colours and new class names. The test stays the same.',
    still: { look: 2, page: 'form', at: 'button', mood: 'point', typed: true },
    say: 'Same names. I know my way.',
  },
  {
    id: 'wed', name: 'Wednesday', title: 'Lose a button’s name', result: 'Fail',
    caption: 'The button becomes an arrow and loses its name. A screen reader now says only “button”.',
    still: { look: 2, page: 'form', at: 'button', mood: 'lost', typed: true, icon: true, fail: true },
    say: 'Where is “Continue”?',
  },
  {
    id: 'thu', name: 'Thursday', title: 'Name the button', result: 'Pass',
    caption: 'You add aria-label="Continue". It still looks like an arrow. Now it has a name again.',
    still: { look: 2, page: 'form', at: 'button', mood: 'point', typed: true, icon: true, named: true },
    say: 'There it is.',
  },
  {
    id: 'fri', name: 'Friday', title: 'Ship it', result: 'Live',
    caption: 'You ship it. On a Friday.',
    still: { look: 2, page: 'welcome', mood: 'cheer', live: true },
    say: 'See you Monday.',
  },
] as const;

export type DayId = (typeof days)[number]['id'];
