import { useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { onValue, ref } from 'firebase/database';
import { db } from '../firebase';
import { closeReveal, revealState, useLatest, useRooms, useServerNow } from '../lib/data';
import PostTime from './PostTime';
import Standings from './Standings';
import EditDialog from './EditDialog';
import './admin.css';

function useConnected() {
  const [connected, setConnected] = useState(true);
  useEffect(() => onValue(ref(db, '.info/connected'), s => setConnected(!!s.val())), []);
  return connected;
}

export default function Admin() {
  const { rooms, loaded } = useRooms();
  const latest = useLatest();
  const now = useServerNow(1000);
  const connected = useConnected();
  const { showReveal, highlight } = revealState(latest, now);
  const [editing, setEditing] = useState(null); // { room, entry }

  useEffect(() => { document.title = 'ESC Admin'; }, []);

  const shared = { rooms, loaded, latest, now, highlight, onEdit: (room, entry) => setEditing({ room, entry }) };

  return (
    <div className="admin">
      <header className="topbar">
        <div className="topbar-left">
          <span className="brand">ESC Admin</span>
          <nav className="seg" aria-label="Admin sections">
            <NavLink to="/admin" end>Post a time</NavLink>
            <NavLink to="/admin/standings">Standings</NavLink>
          </nav>
        </div>
        <div className="topbar-right">
          <span className={`status${connected ? '' : ' off'}`}>
            {connected ? (showReveal ? 'TV is showing the reveal' : 'TV showing the leaderboard') : 'Offline, reconnecting…'}
          </span>
          <button type="button" className="btn" onClick={closeReveal} disabled={!showReveal}>Close reveal</button>
        </div>
      </header>

      <main className="admin-main">
        <Routes>
          <Route index element={<PostTime {...shared} />} />
          <Route path="standings" element={<Standings {...shared} />} />
        </Routes>
      </main>

      {editing && <EditDialog {...editing} latest={latest} onClose={() => setEditing(null)} />}
    </div>
  );
}
