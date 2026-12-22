<script setup>
// Sample tenant maintenance call from shared/sample/sample-data.json, always
// labelled "Sample": English page shows sample-1, Spanish page sample-2, Portuguese page sample-3 (a
// call in that language). The property is a placeholder, never a real-looking name.
import { computed } from 'vue'
import sample from '@shared/sample/sample-data.json'
import { useCopy } from '@/i18n/index.js'

const { t, locale } = useCopy()

const call = computed(() => {
  const withTranscript = sample.calls.filter((c) => c.transcript?.length)
  return withTranscript.find((c) => c.language === locale.value) || withTranscript[0]
})
</script>

<template>
  <figure class="sample-call card" :lang="call.language">
    <div class="sample-call__head">
      <span class="badge-sample">{{ t('global.sampleBadge') }}</span>
      <dl class="sample-call__facts">
        <div>
          <dt>{{ t('home.sample.property') }}</dt>
          <dd>{{ call.property }}</dd>
        </div>
        <div>
          <dt>{{ t('home.sample.unit') }}</dt>
          <dd>{{ call.unit }} · {{ call.time }}</dd>
        </div>
        <div>
          <dt>{{ t('home.sample.request') }}</dt>
          <dd>
            {{ call.need }}
            <span class="tag" :class="`tag--${call.urgency}`">
              {{ t(`home.sample.urgency.${call.urgency}`) }}
            </span>
          </dd>
        </div>
        <div>
          <dt>{{ t('home.sample.outcome') }}</dt>
          <dd>{{ t(`home.sample.outcomes.${call.outcome}`) }}</dd>
        </div>
      </dl>
    </div>
    <ol class="sample-call__lines">
      <li
        v-for="(line, index) in call.transcript"
        :key="index"
        class="sample-call__line"
        :class="`sample-call__line--${line.speaker}`"
      >
        <span class="sample-call__speaker">{{ t(`home.sample.speakers.${line.speaker}`) }}</span>
        <span>{{ line.text }}</span>
      </li>
    </ol>
    <figcaption class="sample-call__caption">{{ t('home.sample.caption') }}</figcaption>
  </figure>
</template>

<style scoped>
.sample-call {
  display: grid;
  gap: var(--space-5);
}

.sample-call__head {
  display: grid;
  gap: var(--space-4);
  justify-items: start;
}

.sample-call__facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: var(--space-3) var(--space-5);
  width: 100%;
  margin: 0;
  font-size: var(--fs-14);
}

.sample-call__facts dt {
  color: var(--color-text-muted);
}

.sample-call__facts dd {
  margin: 0;
  font-weight: 600;
  color: var(--color-primary);
}

.sample-call__lines {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--space-3);
}

.sample-call__line {
  display: grid;
  gap: var(--space-1);
  max-width: 34rem;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius);
  background: var(--color-bg-alt);
}

.sample-call__line--caller {
  justify-self: end;
  background: var(--color-bg-warm);
}

.sample-call__speaker {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.sample-call__caption {
  font-size: var(--fs-14);
  color: var(--color-text-muted);
}
</style>
