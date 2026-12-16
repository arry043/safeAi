---
name: design-system-frty2-ai-inspections-by-video-call-without-field
description: Creates implementation-ready design-system guidance with tokens, component behavior, and accessibility standards. Use when creating or updating UI rules, component specifications, or design-system documentation.
---

<!-- TYPEUI_SH_MANAGED_START -->

# frty2 · AI inspections by video call, without field visits

## Mission
Deliver implementation-ready design-system guidance for frty2 · AI inspections by video call, without field visits that can be applied consistently across content site interfaces.

## Brand
- Product/brand: frty2 · AI inspections by video call, without field visits
- URL: https://frty2.ai/#wawm
- Audience: readers and knowledge seekers
- Product surface: content site

## Style Foundations
- Visual style: structured, accessible, implementation-first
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
concise, confident, implementation-focused

## Rules: Do
- Use semantic tokens, not raw hex values in component guidance.
- Every component must define required states: default, hover, focus-visible, active, disabled, loading, error.
- Responsive behavior and edge-case handling should be specified for every component family.
- Accessibility acceptance criteria must be testable in implementation.

## Rules: Don't
- Do not allow low-contrast text or hidden focus indicators.
- Do not introduce one-off spacing or typography exceptions.
- Do not use ambiguous labels or non-descriptive actions.

## Guideline Authoring Workflow
1. Restate design intent in one sentence.
2. Define foundations and tokens.
3. Define component anatomy, variants, and interactions.
4. Add accessibility acceptance criteria.
5. Add anti-patterns and migration notes.
6. End with QA checklist.

## Required Output Structure
- Context and goals
- Design tokens and foundations
- Component-level rules (anatomy, variants, states, responsive behavior)
- Accessibility requirements and testable acceptance criteria
- Content and tone standards with examples
- Anti-patterns and prohibited implementations
- QA checklist

## Component Rule Expectations
- Include keyboard, pointer, and touch behavior.
- Include spacing and typography token requirements.
- Include long-content, overflow, and empty-state handling.

## Quality Gates
- Every non-negotiable rule must use "must".
- Every recommendation should use "should".
- Every accessibility rule must be testable in implementation.
- Prefer system consistency over local visual exceptions.

<!-- TYPEUI_SH_MANAGED_END -->
