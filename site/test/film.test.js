import { statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import FilmSection from '../src/components/FilmSection.vue'
import { mountAt } from './helpers.js'

const media = (name) => join(process.cwd(), 'src/media', name)
const MB = 1024 * 1024

describe('home page film', () => {
  for (const [path, lang] of [
    ['/', 'en'],
    ['/es', 'es'],
    ['/pt', 'pt'],
  ]) {
    it(`${path} plays the ${lang} film and downloads nothing before play`, async () => {
      const wrapper = await mountAt(FilmSection, path)
      const video = wrapper.get('video')
      expect(video.attributes('src')).toContain(`same-night-${lang}`)
      expect(video.attributes('preload')).toBe('none')
      expect(video.attributes('autoplay')).toBeUndefined()
      const track = wrapper.get('track')
      expect(track.attributes('src')).toContain(`same-night-${lang}`)
      expect(track.attributes('srclang')).toBe(lang)
      expect(track.attributes('default')).toBeUndefined()
      wrapper.unmount()
    })

    it(`the ${lang} film stays light for the web`, () => {
      expect(statSync(media(`same-night-${lang}.mp4`)).size).toBeLessThan(10 * MB)
    })
  }

  it('the big play button starts the film and leaves once it plays', async () => {
    const wrapper = await mountAt(FilmSection, '/')
    const video = wrapper.get('video')
    video.element.play = vi.fn(() => Promise.resolve())
    await wrapper.get('button').trigger('click')
    expect(video.element.play).toHaveBeenCalledOnce()
    await video.trigger('play')
    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.unmount()
  })

  it('the poster, the only file loaded with the page, is under 80 KB', () => {
    expect(statSync(media('same-night-poster.webp')).size).toBeLessThan(80 * 1024)
  })
})
