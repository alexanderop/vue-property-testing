<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, ChevronDown, CodeXml, Dices } from '@lucide/vue'
import { comparison, examples, guides } from '../walkthrough'
import { lessons } from '../scenarios'
import { trace, type Step } from '../properties'
import type { Action, Bug, Mode } from '../todos'
import type { runChecks } from '../generate'
import SourceBlock from './SourceBlock.vue'

const props = defineProps<{
  bug: Bug
  mode: Mode
  moves: Step[]
  report?: ReturnType<typeof runChecks>
  busy: boolean
}>()
defineEmits<{ run: []; compare: [actions: Action[]] }>()
const tabs = ['Follow a case', 'Generate cases', 'Browser tests'] as const
const tab = ref<(typeof tabs)[number]>('Follow a case')
const guide = computed(() => guides[props.bug])
const selectedCase = ref<number>()
const selectedStep = ref<number>()
const steps = computed(() => {
  if (selectedCase.value !== undefined) {
    const actions = props.report?.cases[selectedCase.value] ?? []
    return trace(props.bug, props.mode, actions).steps
  }
  if (props.moves.length || props.busy) return props.moves
  return trace(props.bug, props.mode, lessons[props.bug].example).steps
})
const index = computed(() => selectedStep.value ?? steps.value.length - 1)
const step = computed(() => steps.value[index.value])
const facts = computed(() => step.value && comparison(step.value))
const label = computed(() => {
  if (selectedCase.value !== undefined) return 'Generated case ' + (selectedCase.value + 1)
  if (props.report?.failure) return 'Shrunk example'
  return props.moves.length ? 'Runner actions' : 'Guided example'
})
watch(
  () => props.report,
  (report) => {
    selectedCase.value = report && !report.failure ? 0 : undefined
  },
)
watch(steps, () => {
  selectedStep.value = undefined
})
function navigate(to: (typeof tabs)[number]) {
  tab.value = to
  document.getElementById('inside')?.focus()
}
function inspect() {
  navigate('Follow a case')
  selectedStep.value = 0
}
</script>

<template>
  <section class="card walkthrough" aria-label="Inside the test" id="inside" tabindex="-1">
    <header>
      <h2><CodeXml :size="23" />Inside the test</h2>
      <div role="group" aria-label="Test walkthrough">
        <button
          v-for="(title, i) in tabs"
          :key="title"
          :aria-pressed="tab === title"
          @click="tab = title"
        >
          <span>0{{ i + 1 }}</span
          >{{ title }}
        </button>
      </div>
    </header>

    <div v-if="tab === 'Follow a case'" class="columns">
      <div>
        <div class="kicker">
          {{ lessons[bug].title }} · {{ mode === 'fixed' ? 'Fixed' : 'Buggy' }}
        </div>
        <h3>{{ lessons[bug].rule }}</h3>
        <p>{{ guide.point }}</p>
        <div class="inspection" v-if="step && facts">
          <div class="controls">
            <span>{{ label }} · {{ index + 1 }} / {{ steps.length }}</span>
            <div class="arrows">
              <button
                aria-label="Previous step"
                :disabled="index === 0 || busy"
                @click="selectedStep = index - 1"
              >
                <ArrowLeft :size="17" />
              </button>
              <button
                aria-label="Next step"
                :disabled="index === steps.length - 1 || busy"
                @click="selectedStep = index + 1"
              >
                <ArrowRight :size="17" />
              </button>
            </div>
          </div>
          <div aria-live="polite">
            <b>{{ step.label }}</b>
            <p v-if="facts.note">{{ facts.note }}</p>
            <template v-else>
              <div class="before">Before · {{ facts.before }}</div>
              <dl>
                <div>
                  <dt>Expected · {{ facts.measure }}</dt>
                  <dd>{{ facts.expected }}</dd>
                </div>
                <div :class="step.error ? 'bad' : 'good'">
                  <dt>Actual · {{ step.error ? 'Failed' : 'Passed' }}</dt>
                  <dd>{{ facts.actual }}</dd>
                </div>
              </dl>
            </template>
            <p v-if="step.error" class="message">{{ step.error }}</p>
            <button
              class="next"
              v-if="!busy && index === steps.length - 1"
              @click="
                $emit(
                  'compare',
                  steps.map((s) => s.action),
                )
              "
            >
              {{ mode === 'fixed' ? 'Retry with the bug' : 'Retry with the fix' }}
              <ArrowRight :size="16" />
            </button>
          </div>
        </div>
      </div>
      <div>
        <div class="kicker">The check running in this page</div>
        <p class="lead">
          A <b>property</b> is a rule that should hold for every case. This function checks the list
          before and after the action. It returns <code>false</code> if the rule breaks.
        </p>
        <SourceBlock file="src/checks.ts" :source="examples.rule(bug)" />
        <details>
          <summary>What does same() compare?<ChevronDown :size="16" /></summary>
          <p>Every task has to match in order, ID, title, completion and priority.</p>
          <SourceBlock file="src/checks.ts" :source="examples.helper" />
        </details>
        <button class="next" @click="navigate('Generate cases')">
          How does fast-check find this? <ArrowRight :size="16" />
        </button>
      </div>
    </div>

    <div v-else-if="tab === 'Generate cases'" class="columns">
      <div>
        <div class="kicker">fast-check · Runs here</div>
        <h3>How does fast-check pick a case?</h3>
        <p>
          An example test follows steps you choose. In property-based testing, you give fast-check a
          rule and let it pick the steps. Here it tries 1 to 20 actions for each fresh list.
        </p>
        <p class="choices">{{ guide.choices }}</p>
        <p>
          <code>trace</code> tries each action and checks the result. A case that breaks the rule is
          a <b>counterexample</b>. fast-check then tries to simplify it while keeping the failure.
          That’s <b>shrinking</b>.
        </p>
        <button class="primary run" @click="$emit('run')" :disabled="busy">
          <Dices :size="18" />Generate up to 100 cases
        </button>
        <div class="inspection" v-if="report">
          <b>{{
            report.failure
              ? 'Case ' + report.runs + ' broke the rule'
              : report.runs + ' cases passed'
          }}</b>
          <p>
            Seed {{ report.seed }} sets the starting point for the generator. Each run advances the
            seed.
          </p>
          <select aria-label="Inspect generated case" v-model="selectedCase">
            <option v-if="report.failure" :value="undefined">
              After shrinking · {{ report.shrinks }} simplifications
            </option>
            <option v-for="(_, i) in report.cases" :key="i" :value="i">
              Case {{ i + 1 }} ·
              {{ report.failure && i === report.cases.length - 1 ? 'Original failure' : 'Passed' }}
            </option>
          </select>
          <ol>
            <li v-for="(s, i) in steps" :key="i" :class="{ red: s.error }">{{ s.label }}</li>
          </ol>
          <button class="next" :disabled="busy" @click="inspect">
            Step through this case <ArrowRight :size="16" />
          </button>
        </div>
      </div>
      <div>
        <div class="kicker">The property test</div>
        <p class="lead">
          <code>fc.property</code> pairs the actions from <code>journeys</code> with a rule.
          <code>fc.check</code> tries up to 100 cases and stops searching at the first failure.
        </p>
        <SourceBlock file="src/generate.ts" :source="examples.property" />
        <details>
          <summary>How are cases recorded?<ChevronDown :size="16" /></summary>
          <p>
            The runner keeps the first failing sequence in <code>original</code>. Later attempts
            simplify that failure, so they don’t count as new cases.
          </p>
          <SourceBlock file="src/generate.ts" :source="examples.run" />
        </details>
        <details>
          <summary>How are actions picked?<ChevronDown :size="16" /></summary>
          <p>
            Each number picks from the actions available at that moment. After a deletion, the
            generator recalculates those choices so it can’t click a missing task.
          </p>
          <SourceBlock
            file="src/generate.ts"
            :source="examples.generate + '\n\n' + examples.choices"
          />
        </details>
        <details>
          <summary>What happens inside trace()?<ChevronDown :size="16" /></summary>
          <p>Apply an action, check for a violation and stop at the first one.</p>
          <SourceBlock file="src/properties.ts" :source="examples.trace" />
        </details>
        <details v-if="bug === 'undo'">
          <summary>How can I check a whole history?<ChevronDown :size="16" /></summary>
          <p>
            The local Vitest suite tracks completion in a separate Map. Every edit runs on the model
            and the real list. Comparing them after each step is called model-based testing.
          </p>
          <SourceBlock file="tests/model.test.ts" :source="examples.model" />
        </details>
        <button class="next" @click="navigate('Browser tests')">
          What if Vue sends the wrong action? <ArrowRight :size="16" />
        </button>
      </div>
    </div>
    <div v-else class="columns">
      <div>
        <div class="kicker">Playwright · Runs locally and in CI</div>
        <h3>Click the real controls</h3>
        <p>
          The in-page generator calls TypeScript directly. It could pass even if Vue wired a button
          to the wrong handler. A browser test checks what a user sees.
        </p>
        <p>{{ guide.why }}</p>
        <p class="choices">
          From a project checkout, install the dependencies and Chromium, then run
          <code>pnpm check</code>.
        </p>
      </div>
      <SourceBlock file="e2e/lab.spec.ts" :source="examples.playwright(bug)" />
      <div>
        <div class="kicker">Bombadil · Locked menu only</div>
        <h3>Let the browser explore</h3>
        <p>
          Bombadil picks actions on the rendered menu and lock button. It can open a menu, lock the
          list and then try an option. That order exposed a
          <a
            class="inline-link"
            href="https://github.com/unovue/reka-ui/pull/3127"
            target="_blank"
            rel="noopener"
            >real bug in Reka UI</a
          >.
        </p>
        <p>
          Read <code>always</code> as “check every step”. If the list is locked <code>now</code>,
          the priority labels must still match in the <code>next</code> snapshot.
        </p>
        <p>
          Run <code>pnpm test:bombadil buggy</code> after building to look for the failure. Use
          <code>pnpm test:bombadil fixed</code> to explore the fix. These commands start a separate
          browser.
        </p>
        <a v-if="bug !== 'lock'" class="next" href="?bug=lock"
          >Try the locked menu <ArrowRight :size="16"
        /></a>
      </div>
      <div>
        <SourceBlock file="bombadil/lock.ts" :source="examples.bombadil" />
        <div class="inspection">
          <b>One recorded Bombadil failure</b>
          <p>
            In a local run, the last three clicks opened priority for #4, locked the list and
            selected High.
          </p>
          <dl>
            <div>
              <dt>Expected · #4</dt>
              <dd>Medium</dd>
            </div>
            <div class="bad">
              <dt>Actual · Failed</dt>
              <dd>High</dd>
            </div>
          </dl>
        </div>
        <details>
          <summary>Which buttons can Bombadil click?<ChevronDown :size="16" /></summary>
          <p>
            The full test only offers enabled priority buttons, choices and the lock. It reads the
            labels from the DOM independently of the app’s own checks.
          </p>
          <SourceBlock file="bombadil/lock.ts" :source="examples.fullBombadil" />
        </details>
      </div>
    </div>
  </section>
</template>
<style scoped>
.inline-link {
  display: inline;
  color: var(--purple);
  text-decoration: underline;
}

.walkthrough {
  margin-top: 20px;
  scroll-margin-top: 16px;
}
header,
[role='group'],
.arrows {
  display: flex;
  align-items: center;
  gap: 6px;
}
header {
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--line);
  padding-bottom: 18px;
  margin-bottom: 23px;
}
[role='group'] {
  flex-wrap: wrap;
}
[role='group'] button,
.arrows button {
  padding: 9px 13px;
  border-radius: 8px;
  color: var(--muted);
  font-size: 14px;
}
[role='group'] span {
  font: 12px var(--mono);
  color: var(--purple);
}
button[aria-pressed='true'] {
  color: var(--ink);
  background: var(--tint);
}
button:not(.primary):enabled:hover {
  background: var(--raised);
  color: var(--ink);
}
.columns {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 30px;
}
.columns > div {
  min-width: 0;
}
h3 {
  font-size: 22px;
  max-width: none;
  margin-bottom: 12px;
}
p,
li {
  font-size: 15px;
  line-height: 1.55;
  color: #d0cfdf;
  overflow-wrap: anywhere;
}
p + p,
.lead {
  margin-top: 12px;
}
.lead {
  margin-bottom: 13px;
}
p code {
  color: #d8cbff;
  font: 13px var(--mono);
  overflow-wrap: anywhere;
}
.choices {
  border-left: 3px solid var(--purple);
  padding-left: 12px;
}
.inspection {
  background: #141421;
  border: 1px solid var(--line);
  padding: 16px;
  border-radius: 11px;
  margin-top: 18px;
  overflow-wrap: anywhere;
}
.controls {
  margin-bottom: 10px;
  font: 12px var(--mono);
  color: #c1b6ec;
}
.arrows button {
  padding: 7px;
  color: var(--ink);
  border: 1px solid #52506a;
}
.inspection p {
  margin-top: 9px;
}
.before {
  color: var(--muted);
  font: 13px var(--mono);
  margin-top: 8px;
}
dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
  margin: 14px 0 0;
}
dl div {
  padding: 10px;
  background: #282839;
  border-radius: 7px;
}
dt {
  font-size: 13px;
  font-weight: 600;
}
dd {
  font: 600 16px var(--mono);
  margin: 5px 0 0;
}
.good {
  background: var(--success-bg);
  color: var(--success);
}
.bad {
  background: var(--danger-bg);
  color: var(--danger);
}
.message {
  color: var(--danger);
}
.run {
  padding: 10px 15px;
  border-radius: 8px;
  margin-top: 14px;
}
select {
  max-width: 100%;
  margin-top: 12px;
  width: 100%;
  font: inherit;
  border: 1px solid #66607a;
  border-radius: 7px;
  background: var(--surface);
  padding: 9px;
}
ol {
  margin: 12px 0 0;
  padding-left: 22px;
}
ol li::marker {
  font: 12px var(--mono);
  color: var(--muted);
}
summary {
  justify-content: space-between;
  margin-top: 10px;
  padding: 9px 0;
  color: #d2cced;
  font-size: 15px;
}
details p {
  margin-bottom: 12px;
}
details[open] svg {
  transform: rotate(180deg);
}
.next {
  color: var(--purple);
  margin-top: 14px;
  text-align: left;
  font-size: 15px;
  font-weight: 660;
  justify-content: flex-start;
}
@media (max-width: 820px) {
  .columns {
    grid-template-columns: minmax(0, 1fr);
    gap: 22px;
  }
  header {
    align-items: flex-start;
    flex-direction: column;
  }
  [role='group'] {
    width: 100%;
    gap: 3px;
    flex-wrap: nowrap;
  }
  [role='group'] button {
    flex: 1;
    padding: 8px 5px;
  }
  [role='group'] span {
    display: none;
  }
}
@media (max-width: 520px) {
  [role='group'] button {
    font-size: 13px;
  }
  .inspection {
    padding: 12px;
  }
  .arrows button {
    padding: 9px;
  }
  .controls {
    font-size: 11px;
  }
}
</style>
