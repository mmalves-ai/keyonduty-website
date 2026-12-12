<script setup>
// <picture> with AVIF + WebP sources (800w and 1600w, 3:2) from public/img.
// The hero image loads eagerly with high fetch priority; every other image is lazy.
import { computed } from 'vue'

const props = defineProps({
  /** Base name in /img, e.g. "hero-night" or "request-leak". */
  name: { type: String, required: true },
  alt: { type: String, required: true },
  eager: { type: Boolean, default: false },
  sizes: { type: String, default: '(min-width: 1024px) 50vw, 100vw' },
})

const srcset = (ext) => `/img/${props.name}-800.${ext} 800w, /img/${props.name}-1600.${ext} 1600w`
const avif = computed(() => srcset('avif'))
const webp = computed(() => srcset('webp'))
</script>

<template>
  <picture class="responsive-image">
    <source type="image/avif" :srcset="avif" :sizes="sizes" />
    <source type="image/webp" :srcset="webp" :sizes="sizes" />
    <img
      :src="`/img/${name}-800.webp`"
      :alt="alt"
      width="800"
      height="533"
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="eager ? 'high' : undefined"
      decoding="async"
    />
  </picture>
</template>

<style scoped>
.responsive-image img {
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 2;
  object-fit: cover;
  border-radius: var(--radius);
}
</style>
