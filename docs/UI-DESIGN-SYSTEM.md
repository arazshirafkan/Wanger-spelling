# Wanger Spelling visual system

The interface uses a restrained editorial learning-workspace direction rather than a generic dashboard.

## Visual principles

- A deep indigo-to-teal learning hero with a slow ambient light field and fine orbital rings.
- A quiet, high-contrast canvas with compact uppercase section labels, deliberate typography, and consistent 19–28px corner radii.
- Progress cards use tabular numerals, restrained color cues, and subtle depth instead of excessive gradients.
- Vocabulary list cards use a clear progress hierarchy, fine accent rails, and staggered entrance motion.
- Navigation uses a compact icon rail on desktop and a translucent, safe-area-aware dock on mobile.
- Buttons, cards, focus states, sheets, and toast messages have consistent interaction feedback.

## Motion language

- Page transitions are short and subtle.
- The hero ambient light and ring move slowly; list and metric cards enter with a small stagger.
- Quiz audio control has a restrained breathing glow to make the primary action easy to locate.
- Hover and press effects are small and never replace clear state changes.

## Accessibility and resilience

- `prefers-reduced-motion: reduce` disables the new motion effects.
- Keyboard focus remains visible on navigation, cards, and controls.
- Light, dark, and AMOLED themes share the same spacing and component hierarchy.
- Muted text contrast was increased in the light theme.
- Mobile and tablet browser tests check page-level horizontal overflow.
- The visual layer does not depend on remote fonts, animation libraries, or external image hosts.

## Verification

The browser E2E suite checks the signature hero motion, reduced-motion behavior, theme tokens, responsive navigation, and horizontal overflow at common mobile/tablet widths. The suite also retains existing learning-flow and persistence coverage.

## Latest verified result

- Commit: `35f042884a325f822f920b4810dcc2770c2e7b53`
- Browser E2E: 12/12 passed.
- Unit/smoke, Firestore rules, and Firestore emulator integration jobs: passed.
- Verified checks include signature motion, reduced-motion behavior, dark/AMOLED theme tokens, responsive navigation, and horizontal overflow at 360px, 390px, and 768px widths.
