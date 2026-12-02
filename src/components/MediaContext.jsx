import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';

// Media is referenced by ID in content; this cache resolves IDs to thumbnails,
// names and alt text for every media/relationship control on screen.
const MediaCtx = createContext(null);

export function MediaProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await api.listMedia();
      setItems(res.items);
    } catch { /* surfaced on the Media screen */ } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const value = useMemo(
    () => ({ items, loaded, refresh, byId: (id) => items.find((m) => m.id === id) }),
    [items, loaded, refresh],
  );
  return <MediaCtx.Provider value={value}>{children}</MediaCtx.Provider>;
}

export const useMedia = () => useContext(MediaCtx);
