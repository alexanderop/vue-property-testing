# Bug Hunt · One todo list, five bugs

[**Try the Vue playground**](https://alexanderop.github.io/vue-property-testing/) · [Jump to the locked dropdown](https://alexanderop.github.io/vue-property-testing/?bug=lock)

Switch to **Active** and check **Pack camera**. Why do you need to book train tickets again? Counting checkmarks passes. Checking *which* row changed catches the bug.

Each exercise runs the same Vue app with one deliberate mistake. **Play example** follows a short script. **Run 100 cases** uses fast-check in your browser to generate action sequences until a property fails or the run completes. Expand the shrink result to see the original failure. Switch to **Fixed** to replay the failing actions with the mistake removed.

Open [Inside the test](https://alexanderop.github.io/vue-property-testing/#inside) to compare expected and actual results step by step. **Generate cases** lets you inspect every case from the last run, including the original failure and the simpler replay. **Browser tests** shows the Playwright code and a recorded Bombadil failure. The code samples come from the test and app files in this repository.

| Exercise | Try this | Rule |
| --- | --- | --- |
| [Wrong checkbox](https://alexanderop.github.io/vue-property-testing/?bug=index) | Filter, then check an item | Only the clicked ID changes |
| [Duplicate titles](https://alexanderop.github.io/vue-property-testing/?bug=twins) | Delete one of two identically named items | Its twin survives |
| [Locked menu](https://alexanderop.github.io/vue-property-testing/?bug=lock) | Open priority, lock the list, choose a new value | A locked control can't change the priority |
| [Stale save](https://alexanderop.github.io/vue-property-testing/?bug=sync) | Start a save, edit, finish the save | An old response can't overwrite a newer edit |
| [Lost undo](https://alexanderop.github.io/vue-property-testing/?bug=undo) | Edit, undo, reload | The saved list matches the restored screen |

Save and reload use in-memory snapshots. The save buttons let you decide exactly when a simulated server responds. Refreshing the page starts over. No backend or account is required.

## Run the tests

Use Node 22.18+ and pnpm 10.23.0. The browser tests use Chromium.

```sh
git clone https://github.com/alexanderop/vue-property-testing.git
cd vue-property-testing
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm check
pnpm dev
```

`pnpm check` runs lint, type checking, a production build, Vitest and Playwright. The tests expect to catch each deliberate mistake and then verify the fix. Run `pnpm test` for the Vitest suites alone or `pnpm build && pnpm test:e2e` for the production browser journeys.

### Let Bombadil drive the dropdown

Install Chrome or Chromium on the host. The pinned Bombadil package ships binaries for Apple Silicon macOS and x64 or arm64 Linux. Run these commands separately after `pnpm build`.

```sh
pnpm test:bombadil buggy
pnpm exec bombadil browser inspect traces/buggy.bin
pnpm test:bombadil fixed
```

The buggy run is **supposed to fail** with `lockedPriorityIsStable` (exit 2). The fixed run should finish without violations. Each command serves the local build on a temporary loopback port and overwrites that mode's trace. Exploration is random. If it misses the bug, try `BOMBADIL_TIME=30s pnpm test:bombadil buggy`. CI runs the fixed version.

[The specification](bombadil/lock.ts) reads the priority labels from the DOM. Bombadil chooses among opening a menu, changing a priority and toggling the lock. A custom action calls the rendered button's `click()` method. If the list was locked, the labels must stay unchanged in the next snapshot. Playwright separately tests pointer interaction with the disabled option. The website itself runs only the TypeScript checks.

## Read the code in this order

1. [Start with an ordinary example and a weak rule](tests/properties.test.ts). A count can be right when the identity is wrong. The last test generates different lists with duplicate names.
2. [Read the rules](src/checks.ts) beside [the handlers](src/todos.ts). The check gets the requested ID from the action and compares before and after snapshots.
3. [Generate journeys](src/generate.ts). Each number chooses a currently available action. fast-check can remove or simplify numbers and recompute valid actions. The first run per exercise uses seed 42. A smaller failure is easier to debug, though it may not be the shortest possible failure.
4. [Try model-based testing](tests/model.test.ts). A separate Map tracks completion by ID across a generated sequence of edits, undos and reloads. Compare it with the application's array after every step.
5. [Check Vue in Chromium](tests/checklist.browser.ts), then [test the whole playground](e2e/lab.spec.ts) in desktop and phone layouts. Even a correct reducer can receive the wrong ID from a template.

The examples sample inputs and action sequences. A green run only covers the tested rules and cases.

The locked-menu exercise is an independent recreation of a problem described by [Antithesis](https://antithesis.com/blog/2026/reliable-ui/) and [fixed in Reka UI](https://github.com/unovue/reka-ui/pull/3127). Learn more in the [fast-check guide](https://fast-check.dev/docs/get-started/) and [Bombadil manual](https://antithesishq.github.io/bombadil/browser/1-introduction.html).
