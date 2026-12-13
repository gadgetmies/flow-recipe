# Kitchen simulation (development tool)

An isometric, animated view of a simulated cooking session next to its progress (clock, dish progress against serve
times, per-cook lanes with a "now" line, each cook's share of the hands-on work, tasks done/remaining), with play/pause, speed, scrubbing and a session picker
(recipes, cooks, mise en place, seed). Not part of the app's views.

    node packages/client/scripts/build-kitchen.mjs     # → packages/client/kitchen/dist/kitchen.html

The output is one self-contained HTML file (recipes, catalogue, scheduler and four pre-computed sessions embedded);
other sessions are simulated in the browser. The URL hash keeps the session and time, e.g.
`kitchen.html#recipes=buns,negroni&cooks=2&mise=1&seed=1&t=3600`. Scene logic lives in
`packages/scheduler/src/viz/` (tested); `iso.js` draws it, `app.js` is the page.
