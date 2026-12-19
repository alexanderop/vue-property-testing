<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Plane,
  Plus,
  ChevronDown,
  Lock,
  LockOpen,
  RotateCcw,
  Undo2,
  Trash2,
  CloudUpload,
  RefreshCw,
  Check,
  Flag,
} from '@lucide/vue'
import {
  filters,
  priorities,
  visible,
  type State,
  type Action,
  type Bug,
  type Todo,
} from '../todos'
const props = defineProps<{ state: State; bug: Bug; busy: boolean; fixed: boolean }>()
const emit = defineEmits<{ act: [a: Action]; reset: [] }>()
const input = ref('')
const rows = computed(() => visible(props.state))
const left = computed(() => props.state.rows.filter((row) => !row.done).length)
function toggle(event: Event, row: Todo) {
  // The reducer may deliberately toggle a different checkbox. Render its actual result.
  if (event.target instanceof HTMLInputElement) event.target.checked = row.done
  emit('act', { type: 'check', id: row.id })
}
function submit() {
  if (!input.value.trim()) return
  emit('act', { type: 'add', title: input.value })
  input.value = ''
}
</script>
<template>
  <section
    class="list card"
    aria-label="Trip checklist"
    @keydown.esc="emit('act', { type: 'dismiss' })"
  >
    <header class="cardhead">
      <h2><Plane :size="24" />Trip checklist</h2>
      <div class="tools">
        <button
          class="tool"
          aria-label="Undo"
          title="Undo"
          :disabled="!state.history.length || state.locked || busy"
          @click="emit('act', { type: 'undo' })"
        >
          <Undo2 />
        </button>
        <button class="tool" title="Reset list" aria-label="Reset list" @click="emit('reset')">
          <RotateCcw />
        </button>
      </div>
    </header>
    <div class="controls">
      <div class="filters" role="group" aria-label="Show todos">
        <button
          v-for="filter in filters"
          :key="filter"
          :aria-pressed="state.filter === filter"
          :disabled="busy"
          @click="emit('act', { type: 'filter', filter })"
        >
          {{ filter }}
        </button>
      </div>
      <span class="remaining">{{ left }} left</span>
    </div>
    <div class="scenario-tools" v-if="['lock', 'sync', 'undo'].includes(bug)">
      <button
        v-if="bug === 'lock'"
        :disabled="busy"
        data-lock
        :aria-pressed="state.locked"
        @click="emit('act', { type: 'lock' })"
      >
        <Lock v-if="state.locked" /><LockOpen v-else />{{
          state.locked ? 'Unlock list' : 'Lock list'
        }}
      </button>
      <button
        v-if="bug === 'sync'"
        :disabled="busy"
        @click="emit('act', { type: state.pending ? 'finish' : 'start' })"
      >
        <CloudUpload />{{ state.pending ? 'Finish save' : 'Start save' }}
      </button>
      <button v-if="bug === 'undo'" :disabled="busy" @click="emit('act', { type: 'reload' })">
        <RefreshCw />Reload saved list
      </button>
      <small>{{
        bug === 'sync'
          ? state.pending
            ? 'Waiting for response'
            : 'Ready to save'
          : bug === 'lock'
            ? state.locked
              ? 'Read only'
              : 'Editing enabled'
            : 'In-memory storage'
      }}</small>
    </div>
    <ul>
      <li v-for="row in rows" :key="row.id" :data-row="row.id" :data-priority="row.priority">
        <label :class="{ completed: row.done }">
          <input
            type="checkbox"
            :checked="row.done"
            :disabled="busy || state.locked"
            @change="toggle($event, row)"
          />
          <span class="box"><Check v-if="row.done" :size="15" :stroke-width="3" /></span>
          <span>{{ row.title }}</span>
        </label>
        <div class="priority">
          <button
            class="badge"
            :class="row.priority"
            :aria-label="'Priority for ' + row.title + ', ' + row.priority"
            :aria-expanded="state.menu === row.id"
            :disabled="busy || state.locked"
            data-open
            @click="emit('act', { type: 'open', id: row.id })"
          >
            <Flag :size="13" fill="currentColor" />{{ row.priority }}<ChevronDown :size="13" />
          </button>
          <div
            class="options"
            v-if="state.menu === row.id"
            role="group"
            aria-label="Priority choices"
          >
            <button
              v-for="priority in priorities"
              :key="priority"
              :data-choose="priority"
              :disabled="busy || (fixed && state.locked)"
              @click="emit('act', { type: 'choose', priority })"
            >
              {{ priority }}<Check v-if="priority === row.priority" :size="14" />
            </button>
            <button @click="emit('act', { type: 'dismiss' })" :disabled="busy">Close</button>
          </div>
        </div>
        <button
          class="tool remove"
          :aria-label="'Delete ' + row.title"
          :disabled="busy || state.locked"
          @click="emit('act', { type: 'remove', id: row.id })"
        >
          <Trash2 />
        </button>
      </li>
    </ul>
    <p v-if="!rows.length" class="empty">
      No {{ state.filter === 'All' ? '' : state.filter.toLowerCase() }} todos here.
    </p>
    <form @submit.prevent="submit">
      <Plus :size="20" /><input
        aria-label="New todo"
        v-model="input"
        placeholder="Add a todo…"
        maxlength="64"
        :disabled="busy || state.locked"
      />
      <button :disabled="!input.trim() || busy || state.locked">Add</button>
    </form>
  </section>
</template>
