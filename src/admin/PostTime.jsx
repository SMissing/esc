import { useEffect, useState } from 'react';
import { deleteEntry, postTime } from '../lib/data';
import { ROOMS, roomByKey } from '../lib/rooms';
import { HOUR, digitsToSeconds, formatDigits, formatTime } from '../lib/time';
import { recentPosts } from '../lib/standings';

const UNDO_MS = 15 * 60_000;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

function loadRoom() {
  try { return localStorage.getItem('esc.room') || 'Cabin'; } catch { return 'Cabin'; }
}

function ago(ms) {
  const min = Math.round(ms / 60_000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}

export default function PostTime({ rooms, latest, now, onEdit }) {
  const [room, setRoom] = useState(loadRoom);
  const [team, setTeam] = useState('');
  const [digits, setDigits] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }

  useEffect(() => { try { localStorage.setItem('esc.room', room); } catch { /* storage unavailable */ } }, [room]);

  const press = key => {
    setMessage(null);
    if (key === 'clear') setDigits('');
    else if (key === 'back') setDigits(d => d.slice(0, -1));
    else setDigits(d => (d.length < 4 ? d + key : d));
  };

  // A hardware keyboard works too, unless the team name box is being typed in.
  useEffect(() => {
    const onKey = e => {
      if (e.target instanceof HTMLInputElement) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('back');
      else if (e.key === 'Escape') press('clear');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const seconds = digitsToSeconds(digits);
  const name = team.trim();
  const overHour = seconds !== null && seconds > HOUR;

  let hint = { ok: false, text: 'Type the time as four digits, e.g. 4712 for 47:12.' };
  if (digits.length === 4 && seconds === null) hint = { ok: false, text: 'Seconds must be between 00 and 59.' };
  else if (seconds !== null) hint = { ok: true, text: overHour ? 'Over the hour: listed, but not ranked' : '✓ Valid time' };

  const canPost = !!name && seconds !== null && !busy;

  const submit = async e => {
    e.preventDefault();
    if (!canPost) return;
    setBusy(true);
    try {
      await postTime(room, name, seconds);
      setMessage({ ok: true, text: `Posted ${name} (${formatTime(seconds)}). It's on the TV now.` });
      setTeam('');
      setDigits('');
    } catch (err) {
      setMessage({ ok: false, text: `Couldn't post: ${err.message}` });
    } finally {
      setBusy(false);
    }
  };

  const recent = recentPosts(rooms, 5);
  const color = roomByKey[room].color;

  return (
    <div className="post" style={{ "--rc": color }}>
      <form className="post-form" onSubmit={submit}>
        <p className="lbl" id="room-lbl">Room</p>
        <div className="room-pick" role="radiogroup" aria-labelledby="room-lbl">
          {ROOMS.map(o => (
            <button key={o.key} type="button" role="radio" aria-checked={o.key === room}
              style={{ '--rc': o.color, fontFamily: o.font }} onClick={() => setRoom(o.key)}>{o.key}</button>
          ))}
        </div>

        <label className="lbl" htmlFor="team">Team name</label>
        <input id="team" className="input" value={team} maxLength={32} autoComplete="off"
          placeholder="e.g. The Night Shift" onChange={e => { setTeam(e.target.value); setMessage(null); }} />

        <p className="lbl">Escape time</p>
        <div className="timebox">
          <output className={digits ? '' : 'empty'} aria-live="polite">{digits ? formatDigits(digits) : 'MM:SS'}</output>
          <span className={hint.ok ? (overHour ? 'warn' : 'ok') : ''}>{hint.text}</span>
        </div>
        <div className="keys">
          {KEYS.map(k => (
            <button key={k} type="button" className={k.length > 1 ? 'k2' : ''} onClick={() => press(k)}
              aria-label={k === 'back' ? 'Delete last digit' : k === 'clear' ? 'Clear time' : k}>
              {k === 'back' ? '⌫ Delete' : k === 'clear' ? 'Clear' : k}
            </button>
          ))}
        </div>
        <button type="submit" className="go" style={{ '--rc': color }} disabled={!canPost}>
          {busy ? 'Posting…' : 'Post to TV'}
        </button>
        {message && <p className={`msg${message.ok ? ' ok' : ' bad'}`} role="status">{message.text}</p>}
      </form>

      <aside className="post-side">
        <p className="lbl">Recent posts</p>
        <ul className="recent">
          {recent.map((e, i) => {
            const canUndo = i === 0 && latest?.id === e.id && now - e.postedAt < UNDO_MS;
            return (
              <li key={`${e.room}/${e.id}`}>
                <span className="dot" style={{ background: roomByKey[e.room].color }} />
                <span className="t1">{e.team}<small>{e.room} · {ago(now - e.postedAt)}</small></span>
                <span className="t2">{e.seconds === null ? 'check' : formatTime(e.seconds)}</span>
                {canUndo
                  ? <button type="button" className="lk" onClick={() => deleteEntry(e.room, e.id, latest)}>Undo</button>
                  : <button type="button" className="lk" onClick={() => onEdit(e.room, e)}>Edit</button>}
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
