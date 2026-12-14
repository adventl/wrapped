import { useShallow } from 'zustand/react/shallow'
import { useStory } from '../store'

/** Settings for the optional intro and outro cards. */
export function StoryCards() {
  const { intro, outro, setIntro, setOutro } = useStory(
    useShallow((s) => ({ intro: s.project.intro, outro: s.project.outro, setIntro: s.setIntro, setOutro: s.setOutro })),
  )

  return (
    <div className="cards">
      <details>
        <summary>Intro card {intro.enabled ? '(on)' : '(off)'}</summary>
        <div className="form">
          <label className="check">
            <input type="checkbox" checked={intro.enabled} onChange={(e) => setIntro({ enabled: e.target.checked })} />
            Show an intro card before the slides
          </label>
          <div className="row">
            <label>
              Title
              <input value={intro.title} onChange={(e) => setIntro({ title: e.target.value })} />
            </label>
            <label>
              Year
              <input value={intro.year} inputMode="numeric" onChange={(e) => setIntro({ year: e.target.value })} />
            </label>
          </div>
          <label>
            Subtitle
            <input value={intro.subtitle} onChange={(e) => setIntro({ subtitle: e.target.value })} />
          </label>
          <label>
            Handle
            <input value={intro.handle} placeholder="@yourhandle" onChange={(e) => setIntro({ handle: e.target.value })} />
          </label>
        </div>
      </details>
      <details>
        <summary>Outro card {outro.enabled ? '(on)' : '(off)'}</summary>
        <div className="form">
          <label className="check">
            <input type="checkbox" checked={outro.enabled} onChange={(e) => setOutro({ enabled: e.target.checked })} />
            Show an outro card after the slides
          </label>
          <label>
            Closing line
            <input value={outro.line} onChange={(e) => setOutro({ line: e.target.value })} />
          </label>
          <label>
            Handle
            <input value={outro.handle} placeholder="@yourhandle" onChange={(e) => setOutro({ handle: e.target.value })} />
          </label>
        </div>
      </details>
    </div>
  )
}
