import { CopyDecisions, Properties } from "./studio-properties";
import { useState } from "react";
import { Button } from "./button";
import { SingleSelect } from "./select";
import { cues, defaults, interactions, labels, levels, themes, type Choice, type Interaction } from "./sound-map";
import type { WorkbenchSounds } from "./sounds";
import s from "./sound-panel.module.css";

function title(text: string) {
  return text[0].toUpperCase() + text.slice(1);
}

function describe(choice: Choice | null) {
  return choice ? [choice.theme, title(choice.cue), title(choice.emphasis)].join(" · ") : "Off";
}

export function SoundPanel({ sounds, active }: { sounds: WorkbenchSounds; active: boolean }) {
  const [key, setKey] = useState<Interaction>("navigate");
  const [candidate, setCandidate] = useState<Choice | null>(sounds.map[key]);
  const [level, setLevel] = useState<Choice["emphasis"]>(candidate?.emphasis ?? "subtle");
  const [temporary, setTemporary] = useState(false);
  const current = sounds.map[key];
  const changed = describe(candidate) !== describe(current);

  function select(next: Interaction) {
    if (key === next) return;
    setKey(next);
    setCandidate(sounds.map[next]);
    setLevel(sounds.map[next]?.emphasis ?? "subtle");
  }
  function audition(choice: Choice) {
    setCandidate(choice);
    sounds.preview(choice);
  }
  function apply(choice: Choice | null) {
    setTemporary(!sounds.assign(key, choice));
    setCandidate(choice);
    if (choice) setLevel(choice.emphasis);
  }

  return (
    <div className={s.panel}>
      <header className={s.bar}>
        <div>
          <h2>UI sounds</h2>
          <p>{sounds.recording ? "Previews pause during dictation" : sounds.enabled
            ? "Sounds are on in this browser" : "Sounds are off. You can still preview them"}</p>
        </div>
        <Button variant="outline" onClick={sounds.toggle}>{sounds.enabled ? "Turn off" : "Turn on"}</Button>
      </header>
      <div className={s.layout}>
        {active && <CopyDecisions read={() => ({ sounds: sounds.map, enabled: sounds.enabled, interaction: key, candidate })} />}
        {active && <Properties>
            <SingleSelect label="Emphasis" options={levels} format={title} value={level} change={emphasis => {
              setLevel(emphasis);
              if (candidate) audition({ ...candidate, emphasis });
            }} />
          <div className={s.list} role="group" aria-label="Interactions">
            {interactions.map(id => (
              <button key={id} aria-pressed={id === key} onClick={() => select(id)}>
                {labels[id]}<small>{describe(sounds.map[id])}</small>
              </button>
            ))}
          </div>
        </Properties>}
        <div className={s.editor}>
          <div className={s.bar}>
            <div>
              <div className={s.mobile}>
                <SingleSelect label="Interaction" options={interactions} value={key} change={select} format={id => labels[id]} />
              </div>
              <h2 className={s.desktop}>{labels[key]}</h2>
              <p aria-live="polite">Current sound · {describe(current)}</p>
            </div>
          </div>
          <table className={s.grid} aria-label="Preview sounds">
            <thead><tr><th scope="col">Sound</th>{themes.map(theme => <th key={theme} scope="col">{theme}</th>)}</tr></thead>
            <tbody>{cues.map(cue => (
              <tr key={cue}>
                <th scope="row">{title(cue)}</th>
                {themes.map(theme => (
                  <td key={theme}>
                    <button type="button" disabled={sounds.recording}
                      aria-label={`Preview ${theme} ${cue}, ${level}`}
                      aria-pressed={candidate?.theme === theme && candidate.cue === cue}
                      onClick={() => audition({ cue, theme, emphasis: level })}>
                      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16">
                        <path fill="currentColor" d="M4 3.6Q4 2 5.4 2.8L13 7.2Q14.4 8 13 8.8L5.4 13.2Q4 14 4 12.4Z" />
                      </svg>
                    </button>
                  </td>
                ))}
              </tr>
            ))}</tbody>
          </table>
          <footer className={s.bar}>
            <Button disabled={!current} onClick={() => apply(null)}>Mute interaction</Button>
            <Button disabled={describe(defaults[key]) === describe(current) && !changed}
              onClick={() => apply(defaults[key])}>Reset</Button>
            <Button variant="solid" disabled={!changed} onClick={() => apply(candidate)}>Apply sound</Button>
          </footer>
          {temporary && <p role="status">This browser couldn’t save your choices. They’ll last until you reload</p>}
        </div>
      </div>
    </div>
  );
}
