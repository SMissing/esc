import { useState } from 'react';
import { ROOMS, roomByKey } from '../lib/rooms';
import { formatTime } from '../lib/time';

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: '2-digit' });
const dateOf = ms => (ms ? dateFmt.format(new Date(ms)) : '');

function Row({ e, place, isNew, onClick, muted }) {
  return (
    <li className={`tr${isNew ? ' hl' : ''}${muted ? ' over' : ''}`}>
      <button type="button" onClick={onClick} aria-label={`Edit ${e.team}`}>
        <span className={`c1${typeof place === 'number' && place <= 3 ? ` m${place}` : ''}`}>{place}</span>
        <span className="c2">{e.team}</span>
        <span className="c3">{e.seconds === null ? '—' : formatTime(e.seconds)}</span>
        <span className="c4">{dateOf(e.postedAt)}</span>
      </button>
    </li>
  );
}

export default function Standings({ rooms, loaded, latest, highlight, onEdit }) {
  const [room, setRoom] = useState(() => {
    try { return localStorage.getItem('esc.room') || 'Cabin'; } catch { return 'Cabin'; }
  });
  const [query, setQuery] = useState('');
  const r = rooms[room];
  const q = query.trim().toLowerCase();
  const match = e => !q || e.team.toLowerCase().includes(q);
  const ranked = r.ranked.filter(match);
  const over = r.over.filter(match);
  const invalid = r.invalid.filter(match);
  const isNew = e => highlight && latest?.room === room && latest?.id === e.id;
  const record = r.ranked[0];

  return (
    <div className="standings" style={{ '--rc': roomByKey[room].color }}>
      <div className="rtabs" role="tablist">
        {ROOMS.map(o => (
          <button key={o.key} type="button" role="tab" aria-selected={o.key === room}
            style={{ '--rc': o.color, fontFamily: o.font }} onClick={() => setRoom(o.key)}>{o.key}</button>
        ))}
      </div>

      <div className="stats">
        <div><small>Average escape</small><b>{r.average ? formatTime(r.average) : '--:--'}</b></div>
        <div><small>Ranked teams</small><b>{r.ranked.length}</b></div>
        <div><small>Room record</small><b>{record ? formatTime(record.seconds) : '--:--'}</b>{record && <span> {record.team}</span>}</div>
        <div><small>Over the hour</small><b>{r.over.length}</b></div>
        <input className="search" type="search" placeholder="Find a team" aria-label="Find a team"
          value={query} onChange={e => setQuery(e.target.value)} />
      </div>

      <div className="thead" aria-hidden="true"><span className="c1">Place</span><span className="c2">Team</span><span className="c3">Time</span><span className="c4">Date</span></div>
      <ol className="tbody">
        {!loaded && <li className="empty">Loading…</li>}
        {loaded && !ranked.length && !over.length && !invalid.length && <li className="empty">{q ? 'No teams match that search.' : 'No escapes yet.'}</li>}
        {ranked.map(e => <Row key={e.id} e={e} place={e.place} isNew={isNew(e)} onClick={() => onEdit(room, e)} />)}
        {over.length > 0 && <li className="divider">Over the hour: not ranked, not in the average ({over.length})</li>}
        {over.map(e => <Row key={e.id} e={e} place="–" muted isNew={isNew(e)} onClick={() => onEdit(room, e)} />)}
        {invalid.length > 0 && <li className="divider warn">Time needs checking ({invalid.length}). Tap to fix.</li>}
        {invalid.map(e => <Row key={e.id} e={e} place="?" muted onClick={() => onEdit(room, e)} />)}
      </ol>
    </div>
  );
}
