# Flow Recipe

A P2P collaborative cooking app with structured recipe modelling and algorithmic scheduling.

Goals: 
* Enable people to cook together without stress and planning
* Create a format for describing cooking and baking recipes in a structured and accurate manner in order to enable 
    programmatic scheduling and adaptation. 

## Demo

Open `/demo` in the client (for example `http://localhost:3000/demo#buns,tiramisu` with `yarn dev`, or add `?mock=1`
to run without a server) to watch simulated participants cook several recipes at once. Pick the recipes and their
serve times, the number of cooks, the inventory (4 or 2 baking sheets), the cleaning policy and a seed, press
**Plan** to see the draft plan (dish lateness, fairness, diagnostics, lanes), then **Play**, **Step** or **Reset** the
simulation: the scheduler runs in the browser, re-plans live as the simulated cooks run early, late or get
interrupted by timers, and the page shows the lanes with the simulated clock, each participant's current task, the
dish status, metrics and the event log. The same seed gives the same run. The CLI alternative is
`yarn workspace @flow-recipe/scheduler demo --recipes buns,tiramisu --participants 3 --seed 7`.

## GitHub Pages and pull request previews

Two workflows build and publish the static client. Pushes to `master` publish the main site; opening, updating or reopening a PR publishes `/previews/pr-<number>/` beneath it. Closing or merging a PR removes its preview. Production updates preserve other previews. The publish run's summary contains the preview URL.

Enable this once under **Settings → Pages → Build and deployment → Source: GitHub Actions**. Both workflows must first be merged into the default branch: the publisher uses `workflow_run` and runs only trusted default-branch code. Afterwards, run **Build Pages site** manually on `master` for the initial deployment, or push a change. The `github-pages` environment must allow deployments from the default branch. The workflows use `GITHUB_TOKEN`; no personal access token is needed. The `gh-pages` branch stores the combined site between deployments; keep Pages configured for **GitHub Actions**, rather than publishing that branch directly.

Fork PRs build with read-only permissions and no deployment credentials. A separate publisher downloads their static artifact and validates its GitHub PR metadata before adding it to Pages. GitHub may require maintainer approval for a first-time contributor's build. Superseded builds and closed PRs are skipped.

Pages cannot run the Node server. By default, these builds use the app's mock/demo mode. To use a deployed backend instead, set the repository variable `REACT_APP_SERVER_URL` to its public HTTPS URL and rebuild; the backend must permit the Pages origin via CORS. Do not put API keys or other secrets in build variables. You can explicitly select demo mode with `?mock=1` or live mode with `?mock=0`.

Repository subpaths and PR asset paths are configured during each build; `/demo/`, `/import/` and `/graph/` have direct entry points. For a custom domain served at its root, set the repository variable `PAGES_BASE_PATH` to `/` (and configure the domain in Pages settings). Previews share the Pages origin and browser storage with production.

---

# Client tooling

The client (`packages/client`) is built with [Vite](https://vite.dev) and tested with [Vitest](https://vitest.dev).
Node 22.22.2 or newer in the 22 line is required. Run these with `yarn workspace client <script>` or
`npm run <script> --workspace=client`:

- `start`: development server on http://localhost:3000
- `test`: run the tests once
- `lint`: ESLint, also run by the Pages build
- `build`: production build into `packages/client/build` (or `BUILD_PATH`)

The build reads `PUBLIC_URL`, `REACT_APP_SERVER_URL` and `REACT_APP_PAGES` from the environment or `.env` files.

Both `package-lock.json` (used by CI) and `yarn.lock` (used by the Railway build) are committed; update both when
changing dependencies.
