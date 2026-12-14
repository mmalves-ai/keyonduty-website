<script setup>
// FAQ items as native <details> disclosures (work without JS).
// A link to /faq#<item-id> opens that item (client only: the hash is never
// read during prerender).
import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import RichText from './RichText.js'
import { useCopy } from '@/i18n/index.js'

const props = defineProps({
  items: { type: Array, required: true },
})

const { lp } = useCopy()
const route = useRoute()

function openFromHash(hash) {
  const target = String(hash || '').slice(1)
  if (!target || !props.items.some((item) => item.id === target)) return
  const el = document.getElementById(decodeURIComponent(target))
  if (el && el.tagName === 'DETAILS') el.open = true
}

onMounted(() => {
  openFromHash(route.hash)
  watch(
    () => route.hash,
    (hash) => openFromHash(hash),
  )
})
</script>

<template>
  <div class="faq-list">
    <details v-for="item in items" :id="item.id" :key="item.id" class="faq-list__item">
      <summary>{{ item.q }}</summary>
      <div class="faq-list__answer">
        <RichText tag="p" :text="item.a" :localize="lp" />
        <slot :name="item.id" />
      </div>
    </details>
  </div>
</template>

<style scoped>
.faq-list {
  display: grid;
  gap: var(--space-3);
}

.faq-list__item {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-white);
}

.faq-list__item summary {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 48px;
  padding: var(--space-4) var(--space-5);
  font-weight: 700;
  color: var(--color-primary);
  cursor: pointer;
  list-style: none;
}

.faq-list__item summary::-webkit-details-marker {
  display: none;
}

.faq-list__item summary::after {
  content: '+';
  font-size: 1.25rem;
  line-height: 1;
  /* Navy, not amber: the open/closed marker needs 3:1 (amber on white is 2.4:1). */
  color: var(--color-primary);
}

.faq-list__item[open] summary::after {
  content: '−';
}

.faq-list__answer {
  display: grid;
  gap: var(--space-4);
  padding: 0 var(--space-5) var(--space-5);
  color: var(--color-text-muted);
}
</style>
