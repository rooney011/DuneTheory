'use client';

// The film's markup, rendered once from content/acts.ts. After mount the engine owns it:
// it rewrites text, attributes and styles directly every frame. This component never re-renders.

import { Fragment, useEffect, useRef } from 'react';
import { ABOUT, ACTS, END_CARD, TAGS, TITLE_CARD, UI, actName, type NoteBlock, type Notes } from '@/content/acts';
import { startFilm } from '@/lib/film/engine';

function NoteText({ text }: { text: NoteBlock['text'] }) {
  if (typeof text === 'string') return <p>{text}</p>;
  return <p>{text.map((line, i) => <Fragment key={i}>{i > 0 && <br />}{line}</Fragment>)}</p>;
}

function NotesSection({ n, title, notes }: { n: number; title: string; notes: Notes }) {
  return (
    <section data-n={n} hidden>
      <h3>{title}</h3>
      <p className="lead">{notes.lead}</p>
      {notes.blocks.map((b) => (
        <Fragment key={b.heading}>
          <h4 className="caps">{b.heading}</h4>
          <NoteText text={b.text} />
        </Fragment>
      ))}
    </section>
  );
}

export default function Film() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvas.current) return;
    return startFilm(canvas.current);
  }, []);

  return (
    <>
      <canvas ref={canvas} id="gl" role="img" aria-label={UI.canvasLabel} />
      <div id="reel" />

      <div className="bar t">
        <span className="caps">{UI.brand}</span>
        <span className="caps" id="actname" style={{ marginLeft: 'auto', marginRight: 20 }}>{UI.prologue}</span>
        <button type="button" className="caps nb" id="nopen">{UI.notes}</button>
      </div>
      <div className="bar b">
        <button id="play" type="button" className="caps" aria-pressed="false">
          <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path id="pico" d="M1 1L11 7L1 13Z" fill="currentColor" /></svg>
          <span id="plab">{UI.play}</span>
        </button>
        <button id="snd" type="button" className="caps" aria-pressed="false"><span id="slab">{UI.soundOff}</span></button>
        <span className="caps" id="tc">{UI.timecode}</span>
        <div id="ruler" aria-hidden="true"><div id="head" /></div>
        <span className="caps">{UI.hint}</span>
      </div>

      <div id="scrim" />
      <div className="card" id="title">
        <p className="caps">{TITLE_CARD.kicker}</p>
        <h1>{TITLE_CARD.title}</h1>
        <p>{TITLE_CARD.body}</p>
      </div>

      {ACTS.map((act, i) => (
        <div className="card" id={`c${i + 1}`} key={act.num}>
          <p className="num">{act.num}</p>
          <h2>{act.title}</h2>
          <p>{act.body}</p>
          <div className="data">
            {act.readouts.map((r) => (
              <Fragment key={r.label}>
                <span>{r.label}</span>
                <span id={r.id}>{r.value}</span>
              </Fragment>
            ))}
          </div>
          <button type="button" className="caps nb" data-open={i + 1}>{UI.readNotes}</button>
        </div>
      ))}

      <div className="card" id="end">
        <p className="caps">{END_CARD.kicker}</p>
        <p>{END_CARD.body}</p>
      </div>

      <aside id="notes" hidden aria-label={UI.notesLabel}>
        <div className="nhead">
          <div className="ntabs" role="group" aria-label={UI.chooseAct}>
            <button type="button" className="caps" data-tab={0} aria-label={ABOUT.title}>{UI.aboutTab}</button>
            {ACTS.map((act, i) => (
              <button type="button" className="caps" data-tab={i + 1} aria-label={actName(act)} key={act.num}>{act.num}</button>
            ))}
          </div>
          <button type="button" className="caps" id="nclose">{UI.close}</button>
        </div>
        <NotesSection n={0} title={ABOUT.title} notes={ABOUT.notes} />
        {ACTS.map((act, i) => <NotesSection key={act.num} n={i + 1} title={actName(act)} notes={act.notes} />)}
        <button type="button" className="caps" id="ngo">{UI.watchAct}</button>
      </aside>

      {TAGS.map((t) => <div className="tag caps" data-at={t.at} key={t.at}>{t.label}</div>)}
    </>
  );
}
