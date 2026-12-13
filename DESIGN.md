# Fernline Medical Centre: design

A fictional walk-in family medical centre in Colombo, made by Compass Digital as a showcase concept.

## Direction
- **Product:** a family doctor's practice where people walk in, take a number and are seen in turn.
- **Character:** unhurried, plain-spoken, watchful.
- **World:** the queue. A paper number, the call display, the trace on an ECG strip.
- **Signature:** the queue number in Newsreader italic with a coral dot, counting down from 06 to 00 as you scroll.
- **Main action:** Request a visit.

## Lane (kept apart from every other Compass page)
- Display: Newsreader (italic for numbers and the wordmark). Body: IBM Plex Sans. Labels: IBM Plex Mono.
- Ground: very dark forest green `#0E2A24` (deep `#08201B`). Accent: coral `#FF6F59`. Card: pale `#F3F7F4`.
- Story: one patient's visit, told in the first person, counted down stop by stop: arrive, triage, doctor, tests, pharmacy, home, then "your turn" at the request card.
- Nav: folder tabs on the right edge (a row along the bottom on phones). The current stop slides out in coral; stops already passed get a grey mark.
- Form: a visit request card you turn over. Side 1: reason, day and time chips. Side 2: who it's for, name, phone, note. Then a summary stamped "Request, not confirmed" that goes to WhatsApp or email.

## 3D
- three.js scene (`src/scene.js`, bundled to `assets/js/scene.js`).
- A steel and coral stethoscope sits at the start. Its tubing becomes a coral ECG trace that runs away across an ECG-paper floor. One heartbeat is one chapter.
- In each chapter a photo card stands up out of the floor on a hinge. The camera follows the trace, squares up to the photo, then moves through it into the next beat.
- Drag in the hero to turn the stethoscope. The pointer adds a little parallax.
- The pointer also tilts the "Inside" light-box wall (CSS 3D), and the request card turns over in CSS 3D.

## Without WebGL or with reduced motion
The page stays a stacked story: each chapter shows its photo (which tips up into place), and an SVG ECG line draws down the left side as you scroll. Tabs, queue number and the request card work the same.
