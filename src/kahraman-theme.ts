import type { ComponentProps } from 'astro/types';
import type { Code } from 'astro:components';

const ink = '#111111';
const quiet = '#5b6067';
const name = '#1a6b47';
const call = '#2438f5';

export const kahramanTheme = {
  name: 'kahraman-week',
  type: 'light',
  colors: { 'editor.background': '#ffffff', 'editor.foreground': ink },
  settings: [
    { settings: { foreground: ink, background: '#ffffff' } },
    { scope: ['comment', 'punctuation', 'meta.brace', 'punctuation.accessor', 'keyword', 'storage.type', 'storage.modifier', 'keyword.operator'], settings: { foreground: quiet, fontStyle: 'normal' } },
    { scope: ['entity.name.function', 'support.function', 'entity.name.type', 'support.type'], settings: { foreground: call } },
    { scope: ['string', 'string.quoted', 'string.regexp', 'punctuation.definition.string'], settings: { foreground: name } },
    { scope: ['variable', 'variable.other.readwrite', 'variable.other.property', 'variable.parameter', 'variable.language'], settings: { foreground: ink, fontStyle: 'normal' } },
  ],
} satisfies NonNullable<ComponentProps<typeof Code>['theme']>;
