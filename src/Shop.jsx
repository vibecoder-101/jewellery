import { useState, useEffect, useCallback, useRef } from 'react';
import { readSnapshot } from './data/catalog';
import { Context } from './useShop';
export default function Shop({ children }) {
  const [data, setData] = useState(null);
  const [offline, setOffline] = useState(false);
  const latest = useRef(0);
  const tag = useRef(null);
  const refresh = useCallback(async () => {
    const version = ++latest.current;
    try {
      const result = await readSnapshot('shop', tag.current);
      if (version === latest.current) {
        if (result) {
          tag.current = result.tag;
          setData(result.data);
        }
        setOffline(false);
      }
    } catch {
      if (version === latest.current) setOffline(true);
    }
  }, []);
  useEffect(() => {
    const init = setTimeout(refresh, 0);
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 6000);
    window.addEventListener('focus', refresh);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);
  if (!data)
    return (
      <main className="page-block">
        {offline ? (
          <button onClick={refresh}>Store unavailable. Retry</button>
        ) : (
          'Loading Aabharana Closet…'
        )}
      </main>
    );
  return (
    <Context.Provider value={{ ...data, refresh }}>
      {offline && (
        <div role="alert" className="offline">
          Availability may be out of date. Reconnecting…
        </div>
      )}
      {children}
    </Context.Provider>
  );
}
