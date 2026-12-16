import { useEffect, useLayoutEffect, useState } from 'react';
import { revealState, useLatest, useRooms, useServerNow } from '../lib/data';
import { REVEAL_MS, ROOMS, roomByKey } from '../lib/rooms';
import { formatTime } from '../lib/time';
import { ordinal } from '../lib/standings';
import './tv.css';

const W = 1920;
const H = 1080;

// Lays the board out on a fixed 1920×1080 frame and scales it to the screen,
// so it never overflows the TV whatever its resolution.
function Stage({ children }) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return (
    <div className="tv-viewport">
      <div className="tv-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>{children}</div>
    </div>
  );
}

function Board({ rooms, latest, highlight }) {
  return (
    <div className="board">
      {ROOMS.map(room => {
        const r = rooms[room.key];
        const top = r.ranked.slice(0, 10);
        const more = r.ranked.length - top.length;
        return (
          <section className="board-col" key={room.key} style={{ '--rc': room.color }}>
            <div className="board-glow" />
            <h2 className="board-title" style={{ fontFamily: room.font }}>{room.key}</h2>
            <p className="board-avg">Average escape<b>{r.average ? formatTime(r.average) : '--:--'}</b></p>
            <ol className="board-rows">
              {top.map(e => {
                const isNew = highlight && latest?.room === room.key && latest?.id === e.id;
                return (
                  <li key={e.id} className={`board-row${e.place <= 3 ? ` medal m${e.place}` : ''}${isNew ? ' is-new' : ''}`}>
                    <span className="pl">{e.place}</span>
                    <span className="nm">{e.team}{isNew && <span className="tag">Just escaped</span>}</span>
                    <span className="tm">{formatTime(e.seconds)}</span>
                  </li>
                );
              })}
              {top.length === 0 && <li className="board-empty">No escapes yet</li>}
            </ol>
            {more > 0 && <p className="board-more">and {more} more escape{more === 1 ? '' : 's'}</p>}
          </section>
        );
      })}
      <div className="vignette" />
    </div>
  );
}

function useCountUp(target, ms = 2200) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [value, setValue] = useState(reduced ? target : 0);
  useEffect(() => {
    if (reduced) return;
    let frame;
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, ms, reduced]);
  return value;
}

function Reveal({ latest, rooms, revealLeft }) {
  const room = roomByKey[latest.room];
  const r = rooms[latest.room];
  const shown = useCountUp(latest.seconds);
  if (!room || !r) return null;
  const entry = r.ranked.find(e => e.id === latest.id);
  const diff = r.average ? r.average - latest.seconds : null;
  return (
    <div className="reveal" style={{ '--rc': room.color }}>
      <h2 className="reveal-title" style={{ fontFamily: room.font }}>{room.key}</h2>
      <p className="reveal-team">{latest.team}</p>
      <p className="reveal-time">{formatTime(shown)}</p>
      <p className="reveal-place">
        {entry ? `${ordinal(entry.place)} fastest of ${r.ranked.length}` : 'Over the hour'}
        {entry && diff !== null && (
          <> · <b>{formatTime(Math.abs(diff))}</b> {diff >= 0 ? 'faster' : 'slower'} than average</>
        )}
      </p>
      <div className="reveal-bar"><i style={{ transform: `scaleX(${revealLeft / REVEAL_MS})` }} /></div>
      <p className="reveal-close">Closing in {Math.ceil(revealLeft / 1000)}s</p>
      <div className="vignette" />
    </div>
  );
}

export default function Tv() {
  const { rooms, loaded } = useRooms();
  const latest = useLatest();
  const now = useServerNow(500);
  const { showReveal, highlight, revealLeft } = revealState(latest, now);

  useEffect(() => { document.title = 'ESC Leaderboard'; }, []);

  return (
    <Stage>
      {loaded && <Board rooms={rooms} latest={latest} highlight={highlight} />}
      {loaded && showReveal && <Reveal key={`${latest.room}/${latest.id}`} latest={latest} rooms={rooms} revealLeft={revealLeft} />}
    </Stage>
  );
}
