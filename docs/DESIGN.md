# frty2 · AI inspections by video call, without field visits

## Mission
Create implementation-ready, token-driven UI guidance for frty2 · AI inspections by video call, without field visits that is optimized for consistency, accessibility, and fast delivery across content site.

## Brand
- Product/brand: frty2 · AI inspections by video call, without field visits
- URL: https://frty2.ai/#wawm
- Audience: readers and knowledge seekers
- Product surface: content site

## Style Foundations
- Visual style: structured, tokenized, content-first
- Main font style: `font.family.primary=ui-sans-serif`, `font.family.stack=ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif`, `font.size.base=17px`, `font.weight.base=400`, `font.lineHeight.base=26.35px`
- Typography scale: `font.size.xs=10.5px`, `font.size.sm=11px`, `font.size.md=12px`, `font.size.lg=12.5px`, `font.size.xl=13px`, `font.size.2xl=13.33px`, `font.size.3xl=14px`, `font.size.4xl=15px`
- Color palette: `color.text.primary=#17140f`, `color.text.secondary=#2e2a22`, `color.text.tertiary=#5d564a`, `color.text.inverse=#f3efe6`, `color.surface.base=#000000`, `color.surface.muted=#fbf8f1`, `color.surface.raised=#ee7a5f`, `color.surface.strong=#ffffff`
- Spacing scale: `space.1=1px`, `space.2=2px`, `space.3=3px`, `space.4=4px`, `space.5=7px`, `space.6=8px`, `space.7=10px`, `space.8=11px`
- Radius/shadow/motion tokens: `shadow.1=rgb(23, 20, 15) 3px 3px 0px 0px`, `shadow.2=rgb(23, 20, 15) 4px 4px 0px 0px` | `motion.duration.instant=120ms`, `motion.duration.fast=600ms`

## Accessibility
- Target: WCAG 2.2 AA
- Keyboard-first interactions required.
- Focus-visible rules required.
- Contrast constraints required.

## Writing Tone
Concise, confident, implementation-focused.

## Rules: Do
- Use semantic tokens, not raw hex values, in component guidance.
- Every component must define states for default, hover, focus-visible, active, disabled, loading, and error.
- Component behavior should specify responsive and edge-case handling.
- Interactive components must document keyboard, pointer, and touch behavior.
- Accessibility acceptance criteria must be testable in implementation.

## Rules: Don't
- Do not allow low-contrast text or hidden focus indicators.
- Do not introduce one-off spacing or typography exceptions.
- Do not use ambiguous labels or non-descriptive actions.
- Do not ship component guidance without explicit state rules.

## Guideline Authoring Workflow
1. Restate design intent in one sentence.
2. Define foundations and semantic tokens.
3. Define component anatomy, variants, interactions, and state behavior.
4. Add accessibility acceptance criteria with pass/fail checks.
5. Add anti-patterns, migration notes, and edge-case handling.
6. End with a QA checklist.

## Required Output Structure
- Context and goals.
- Design tokens and foundations.
- Component-level rules (anatomy, variants, states, responsive behavior).
- Accessibility requirements and testable acceptance criteria.
- Content and tone standards with examples.
- Anti-patterns and prohibited implementations.
- QA checklist.

## Component Rule Expectations
- Include keyboard, pointer, and touch behavior.
- Include spacing and typography token requirements.
- Include long-content, overflow, and empty-state handling.
- Include known page component density: links (33), lists (7), buttons (4), cards (4), navigation (3), inputs (2).


## Quality Gates
- Every non-negotiable rule must use "must".
- Every recommendation should use "should".
- Every accessibility rule must be testable in implementation.
- Teams should prefer system consistency over local visual exceptions.
