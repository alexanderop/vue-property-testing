<script setup lang="ts">
import { ref, computed, shallowRef } from 'vue'
import {
  ArrowUpRight,
  CircleHelp,
  Bug as BugIcon,
  CircleCheck,
  CircleX,
  CodeXml,
  Dices,
  Play,
  RotateCw,
  Lightbulb,
  Terminal,
  X,
  BookOpen,
  ChevronDown,
  ArrowRight,
} from '@lucide/vue'
import TestWalkthrough from './components/TestWalkthrough.vue'
import Checklist from './components/Checklist.vue'
import { initial, type Action, type Bug } from './todos'
import { lessons, bugs } from './scenarios'
import { takeStep, type Step } from './properties'
import { runChecks } from './generate'
const base = import.meta.env.BASE_URL
const repo = 'https://github.com/alexanderop/vue-property-testing'
const params = new URLSearchParams(location.search)
const bug = ref<Bug>(bugs.find((id) => id === params.get('bug')) ?? 'index')
const fixed = ref(params.get('mode') === 'fixed')
const lesson = computed(() => lessons[bug.value])
const mode = computed(() => (fixed.value ? 'fixed' : bug.value))
const state = shallowRef(initial(bug.value))
const help = ref<HTMLDialogElement>()
const busy = ref(false)
const seed = ref(42)
const result = shallowRef<ReturnType<typeof runChecks>>()
const moves = shallowRef<Step[]>([])
const failure = computed(() => moves.value.at(-1)?.error)
const replay = shallowRef<Action[]>()
const countCheck = ref<boolean>()
const checklistKey = ref(0)
let version = 0
function clear() {
  version++
  checklistKey.value++
  countCheck.value = undefined
  busy.value = false
  moves.value = []
  state.value = initial(bug.value)
  result.value = undefined
  replay.value = undefined
}
function select(newBug: Bug, isFixed: boolean, requested?: Action[]) {
  const last =
    newBug === bug.value
      ? (requested ??
        replay.value ??
        (failure.value ? moves.value.map((m) => m.action) : undefined))
      : undefined
  clear()
  if (newBug !== bug.value) seed.value = 42
  bug.value = newBug
  fixed.value = isFixed
  history.replaceState(null, '', '?bug=' + newBug + '&mode=' + (isFixed ? 'fixed' : 'buggy'))
  if (last) void play(last)
}
function step(action: Action) {
  const move = takeStep(state.value, action, mode.value)
  const { before, after } = move
  countCheck.value = undefined
  if (action.type === 'check') {
    const difference =
      after.rows.filter((r) => r.done).length - before.rows.filter((r) => r.done).length
    countCheck.value = Math.abs(difference) === 1
  }
  moves.value = [...moves.value, move]
  state.value = after
}
function manual(action: Action) {
  if (busy.value) return
  replay.value = undefined
  result.value = undefined
  step(action)
}
async function play(actions: Action[], report?: ReturnType<typeof runChecks>) {
  clear()
  const current = version
  replay.value = actions
  result.value = report
  busy.value = true
  for (const action of actions) {
    await new Promise((resolve) =>
      setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 550),
    )
    if (version !== current) return
    step(action)
    if (failure.value) break
  }
  busy.value = false
}
function run() {
  const report = runChecks(bug.value, mode.value, seed.value++)
  if (report.failure) void play(report.failure, report)
  else {
    clear()
    result.value = report
  }
}
</script>

<template>
  <nav>
    <div class="wrap">
      <a class="brand" href="./"
        ><img :src="base + 'bug.svg'" alt="" width="34" height="34" />Bug Hunt</a
      >
      <div class="navlinks">
        <button @click="help?.showModal()"><CircleHelp :size="17" />How it works</button>
        <a :href="repo" target="_blank" rel="noopener">GitHub <ArrowUpRight :size="17" /></a>
      </div>
    </div>
  </nav>
  <main class="wrap">
    <div class="hero">
      <div>
        <div class="kicker"><span></span>Vue + TypeScript playground</div>
        <h1>One todo list. <em>Five bugs.</em></h1>
        <p>Pick a bug, run the tests and see which action breaks the rule.</p>
      </div>
      <img class="mascot" src="./hunt.svg" alt="" width="245" height="147" />
    </div>
    <div class="tabs" role="group" aria-label="Bug to investigate">
      <button
        v-for="(id, i) in bugs"
        :key="id"
        @click="select(id, false)"
        :aria-pressed="id === bug"
      >
        <span>0{{ i + 1 }}</span
        >{{ lessons[id].title }}
      </button>
    </div>
    <div class="workspace">
      <Checklist
        :key="checklistKey"
        :state="state"
        :busy="busy"
        :bug="bug"
        :fixed="fixed"
        @act="manual"
        @reset="clear"
      />
      <section class="runner card" aria-label="Test runner">
        <header class="cardhead">
          <h2><Terminal :size="22" />Test runner</h2>
          <div class="modes" role="group" aria-label="Implementation">
            <button :aria-pressed="!fixed" @click="select(bug, false)">
              <BugIcon :size="15" />Buggy
            </button>
            <button :aria-pressed="fixed" @click="select(bug, true)">
              <CircleCheck :size="15" />Fixed
            </button>
          </div>
        </header>
        <div class="kicker">Property to check</div>
        <h3>{{ lesson.rule }}</h3>
        <div class="log" role="status" aria-live="polite">
          <template v-if="moves.length || result || busy">
            <div v-if="result" class="meta">
              Seed {{ result.seed }} · {{ result.runs }}
              {{ result.runs === 1 ? 'case' : 'cases' }} · {{ result.shrinks }} shrinks
            </div>
            <div v-if="moves.length > 4" class="meta">… {{ moves.length - 4 }} earlier actions</div>
            <div v-for="(m, i) in moves.slice(-4)" :key="i" class="step" :class="{ red: m.error }">
              <span>{{ String(Math.max(0, moves.length - 4) + i + 1).padStart(2, '0') }}</span>
              {{ m.label }}
            </div>
            <div v-if="bug === 'index' && countCheck && !busy" class="green status">
              <CircleCheck />Count changed by one
            </div>
            <div v-if="busy" class="status">Replaying actions…</div>
            <div v-else-if="failure" class="status red"><CircleX />{{ failure }}</div>
            <div v-else class="status green">
              <CircleCheck />{{
                result ? '100 cases passed' : replay ? 'Example passed' : 'Last action passed'
              }}
            </div>
          </template>
          <template v-else>
            <div class="ready"><span></span>Ready to test</div>
            <div class="hint"><Lightbulb :size="18" />{{ lesson.hint }}</div>
          </template>
        </div>
        <details v-if="result?.failure && !busy" class="shrink">
          <summary>
            <span v-if="result.original.length > moves.length"
              >Shrunk from {{ result.original.length }} actions to {{ moves.length }}.</span
            >
            <span v-else>See the original case.</span>
            <ChevronDown :size="16" />
          </summary>
          <ol>
            <li v-for="(label, index) in result.original" :key="index">{{ label }}</li>
          </ol>
          <p>
            fast-check tries simpler inputs and keeps ones that still break the rule. The replay
            shows its final example.
          </p>
        </details>
        <div v-if="failure && !busy" class="retry">Switch to Fixed to retry the same actions.</div>
        <div class="runbuttons">
          <button class="primary" @click="run" :disabled="busy">
            <Dices :size="20" />Run 100 cases
          </button>
          <button
            class="secondary"
            :disabled="busy"
            @click="play(replay ?? lesson.example, result?.failure ? result : undefined)"
          >
            <RotateCw v-if="replay" :size="17" /><Play v-else :size="16" />{{
              replay ? 'Replay' : 'Play example'
            }}
          </button>
        </div>
        <div class="runner-note">
          <small>fast-check stops at the first failure.</small>
          <a href="#inside"><CodeXml :size="16" />See the test</a>
        </div>
      </section>
    </div>
    <TestWalkthrough
      :key="bug"
      :bug="bug"
      :mode="mode"
      :moves="moves"
      :report="result"
      :busy="busy"
      @run="run"
      @compare="select(bug, !fixed, $event)"
    />
    <details :key="'fix-' + bug" class="details card">
      <summary>
        <CodeXml :size="22" />What went wrong?<ChevronDown class="chevron" :size="20" />
      </summary>
      <div class="inside">
        <p>{{ lesson.explanation }}</p>
        <div class="diff">
          <code>− {{ lesson.broken }}</code
          ><code>+ {{ lesson.fixed }}</code>
        </div>
        <a :href="repo + '/blob/main/src/todos.ts'" target="_blank" rel="noopener"
          >See the implementation <ArrowUpRight :size="16"
        /></a>
      </div>
    </details>
    <footer>
      <span>Made by <a href="https://alexop.dev">Alexander Opalic</a></span
      ><a :href="repo + '#run-the-tests'"
        ><BookOpen :size="16" />Run the tests locally <ArrowRight :size="16"
      /></a>
    </footer>
  </main>
  <dialog ref="help" aria-labelledby="guide-title">
    <div class="cardhead">
      <h2 id="guide-title">How it works</h2>
      <button class="tool" aria-label="Close guide" @click="help?.close()"><X /></button>
    </div>
    <p>
      A property is a rule that should hold for every valid input. Here we compare the list before
      and after each action.
    </p>
    <ol>
      <li>
        <b>Pick a bug.</b> Use the checklist or play the example. Reset starts the experiment over.
      </li>
      <li>
        <b>Run 100 cases.</b> fast-check generates sequences from a fresh list. If a sequence breaks
        the rule, it tries to shorten it. We replay the smaller example here.
      </li>
      <li>
        <b>See the test.</b> Use the arrows to compare each step with the rule. Explore the
        generated inputs and the separate browser tests below.
      </li>
      <li>
        <b>Switch to Fixed.</b> The same example runs against the corrected code. Run more cases to
        explore different sequences.
      </li>
    </ol>
    <p>
      Even 100 passing examples can miss a bug. The in-page tests exercise the TypeScript logic. The
      repository also tests the rendered Vue app with Playwright and Bombadil.
    </p>
    <a :href="repo + '#run-the-tests'">Explore the tests <ArrowUpRight :size="16" /></a>
  </dialog>
</template>
