<script setup>
// The 90-second film, one file per language. Only the poster loads with the page: the video
// (about 9 MB, imported so it gets a hashed name in /assets/, cached for a year) is fetched
// when the visitor presses play. Captions exist but stay off until the visitor turns them on.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useCopy } from '@/i18n/index.js'
import { setView } from '@/lib/views.js'
import SectionHeading from '@/components/SectionHeading.vue'
import poster from '@/media/same-night-poster.webp?url'
import videoEn from '@/media/same-night-en.mp4?url'
import videoEs from '@/media/same-night-es.mp4?url'
import videoPt from '@/media/same-night-pt.mp4?url'
import captionsEn from '@/media/same-night-en.vtt?url'
import captionsEs from '@/media/same-night-es.vtt?url'
import captionsPt from '@/media/same-night-pt.vtt?url'

const FILMS = {
  en: { video: videoEn, captions: captionsEn, label: 'English' },
  es: { video: videoEs, captions: captionsEs, label: 'Español' },
  pt: { video: videoPt, captions: captionsPt, label: 'Português' },
}

const { t, locale } = useCopy()
const film = computed(() => FILMS[locale.value] || FILMS.en)

// Big play button over the poster, gone after the first play (native controls take over).
const player = ref(null)
const started = ref(false)
watch(film, () => (started.value = false))
// While it plays, the sample call counts as viewed (lib/views.js).
function onPlay() {
  started.value = true
  setView('sample_call', true)
}
const onStop = () => setView('sample_call', false)
onBeforeUnmount(onStop)
function play() {
  // A refused play() leaves the poster and the native controls in place.
  player.value?.play()?.catch(() => {})
}
</script>

<template>
  <section class="section" aria-labelledby="film-title">
    <div class="container film">
      <SectionHeading
        id="film-title"
        :eyebrow="t('home.film.eyebrow')"
        :title="t('home.film.title')"
        :intro="t('home.film.intro')"
      />
      <figure class="film__figure">
        <div class="film__frame">
          <video
            ref="player"
            :key="film.video"
            class="film__video"
            :src="film.video"
            :poster="poster"
            :aria-label="t('home.film.label')"
            width="1280"
            height="720"
            preload="none"
            controls
            playsinline
            @play="onPlay"
            @pause="onStop"
            @ended="onStop"
          >
            <track kind="captions" :src="film.captions" :srclang="locale" :label="film.label" />
          </video>
          <button
            v-if="!started"
            type="button"
            class="film__play"
            :aria-label="t('home.film.play')"
            @click="play"
          >
            <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true">
              <path d="M8 5v14l11-7z" fill="currentColor" />
            </svg>
          </button>
        </div>
        <figcaption class="film__notice">{{ t('home.film.notice') }}</figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.film {
  max-width: 1000px;
}
.film__figure {
  margin: 0;
}
.film__frame {
  position: relative;
}
.film__play {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  place-items: center;
  width: clamp(56px, 10vw, 80px);
  aspect-ratio: 1;
  padding: 0;
  color: var(--color-on-accent);
  background: var(--color-accent);
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  transform: translate(-50%, -50%);
}
.film__play:hover {
  background: var(--color-accent-dark);
}
.film__video {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  background: var(--color-navy-950);
  border-radius: var(--radius);
}
.film__notice {
  margin-top: var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--fs-14);
}
</style>
