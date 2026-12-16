import { useEffect, useRef, useState } from 'react';
import { deleteEntry, editEntry } from '../lib/data';
import { roomByKey } from '../lib/rooms';
import { digitsToSeconds, formatDigits, formatTime } from '../lib/time';

export default function EditDialog({ room, entry, latest, onClose }) {
  const dialog = useRef(null);
  const [team, setTeam] = useState(entry.team);
  const [digits, setDigits] = useState(entry.seconds ? formatTime(entry.seconds).replace(':', '') : '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const d = dialog.current;
    d.showModal();
    return () => d.close();
  }, []);

  const seconds = digitsToSeconds(digits);
  const name = team.trim();
  const valid = !!name && seconds !== null;

  const run = async fn => {
    try { await fn(); onClose(); } catch (err) { setError(err.message); }
  };

  return (
    <dialog ref={dialog} className="dialog" onClose={onClose} style={{ '--rc': roomByKey[room].color }}>
      <form method="dialog" onSubmit={e => { e.preventDefault(); if (valid) run(() => editEntry(room, entry.id, name, seconds, latest)); }}>
        <h3>Edit entry <small>{room}</small></h3>
        <label className="lbl" htmlFor="edit-team">Team name</label>
        <input id="edit-team" className="input" value={team} maxLength={32} onChange={e => setTeam(e.target.value)} />
        <label className="lbl" htmlFor="edit-time">Escape time</label>
        <input id="edit-time" className="input time-input" inputMode="numeric" placeholder="MM:SS"
          value={formatDigits(digits)} onChange={e => setDigits(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        {digits.length === 4 && seconds === null && <p className="msg bad">Seconds must be between 00 and 59.</p>}
        {error && <p className="msg bad">{error}</p>}
        <div className="dialog-actions">
          {confirmDelete
            ? <button type="button" className="btn danger" onClick={() => run(() => deleteEntry(room, entry.id, latest))}>Yes, delete it</button>
            : <button type="button" className="btn ghost" onClick={() => setConfirmDelete(true)}>Delete…</button>}
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={!valid}>Save</button>
        </div>
      </form>
    </dialog>
  );
}
