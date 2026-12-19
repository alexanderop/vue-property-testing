<script setup lang="ts">
import { computed } from 'vue'
import { FileCode2 } from '@lucide/vue'
const props = defineProps<{ file: string; source: string }>()
// Display plain text only, including for strings that contain HTML selectors.
const parts = computed(() =>
  props.source
    .split(
      /(\/\/[^\n]*|'[^'\n]*'|\b(?:const|let|export|function|return|if|else|before|after|true|false|for|async|await|import|from|type|number|string|boolean)\b|\b\d+\b)/g,
    )
    .map((text, index) => ({
      text,
      kind:
        index % 2 === 0
          ? ''
          : text.startsWith('//')
            ? 'comment'
            : text.startsWith("'")
              ? 'str'
              : /^\d/.test(text)
                ? 'num'
                : 'key',
    })),
)
</script>
<template>
  <div class="source">
    <div class="filename"><FileCode2 :size="16" />{{ file }}</div>
    <pre
      :aria-label="file"
      tabindex="0"
    ><code><span v-for="(token,i) in parts" :key="i" :class="token.kind">{{token.text}}</span></code></pre>
  </div>
</template>
<style scoped>
.source {
  background: #12121e;
  border: 1px solid var(--line);
  border-radius: 11px;
  overflow: hidden;
}
.filename {
  padding: 10px 15px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #c3bddc;
  font: 12px var(--mono);
  border-bottom: 1px solid var(--line);
}
.filename svg {
  color: var(--purple);
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  tab-size: 2;
  margin: 0;
  padding: 16px;
  max-height: 27rem;
  overflow: auto;
}
pre:focus-visible {
  outline-offset: -3px;
}
code {
  font: 13px/1.65 var(--mono);
  font-variant-ligatures: none;
  color: #e2e3f7;
}
.key {
  color: #c6a9ff;
}
.str {
  color: #a7e6bd;
}
.num {
  color: #ffcb90;
}
.comment {
  color: #a0a6bc;
}
</style>
