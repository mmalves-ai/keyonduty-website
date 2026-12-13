// Test helpers: a memory router with the real route table, so components see
// the same route meta (locale, basePath) as in the prerendered site.
import { createMemoryHistory, createRouter } from 'vue-router'
import { mount, flushPromises } from '@vue/test-utils'
import { createHead } from '@unhead/vue/client'
import { routes } from '../src/router/routes.js'
import { loadRouteCopy } from '../src/i18n/index.js'

export async function mountAt(component, path = '/', options = {}) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.beforeEach(async (to) => {
    await loadRouteCopy(to)
    return true
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(component, {
    attachTo: document.body,
    // A head instance too, so whole pages (usePageHead) can be mounted.
    global: { plugins: [router, createHead()] },
    ...options,
  })
  await flushPromises()
  return wrapper
}

/** fetch stub returning a JSON response. */
export function jsonResponse(status, body) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

/** Every string in a nested copy object, with its dotted key. */
export function collectStrings(node, prefix = '', out = []) {
  if (typeof node === 'string') out.push([prefix, node])
  else if (Array.isArray(node)) node.forEach((v, i) => collectStrings(v, `${prefix}[${i}]`, out))
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) collectStrings(v, prefix ? `${prefix}.${k}` : k, out)
  }
  return out
}
