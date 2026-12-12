<script setup>
defineProps({
  id: { type: String, required: true },
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  intro: { type: String, default: '' },
  level: { type: Number, default: 2 },
})
</script>

<template>
  <header class="section-heading">
    <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
    <component :is="`h${level}`" :id="id" class="section__title">{{ title }}</component>
    <p v-if="intro" class="section__intro">{{ intro }}</p>
  </header>
</template>

<style scoped>
.section-heading {
  margin-bottom: var(--space-8);
}
</style>
