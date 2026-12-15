import { createTimeline, engine } from 'animejs'

// The renderer counts time in seconds, so anime.js does too.
engine.timeUnit = 's'

/**
 * A paused anime.js timeline for tweening plain values. Draw code builds one each
 * frame and seeks it to the frame's time, so preview and export get the exact same
 * values, and a slide whose settings just changed never uses an old timeline.
 */
export function pausedTimeline(ease: (x: number) => number) {
  return createTimeline({ autoplay: false, defaults: { ease } })
}
