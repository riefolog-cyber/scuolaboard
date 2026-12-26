// useOnlineStatus.ts · ScuolaBoard · stato rete reattivo (online/offline)
import { useEffect, useState } from 'react';

function readOnline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false ? false : true;
}

export function useOnlineStatus(): boolean {
  var [online, setOnline] = useState<boolean>(readOnline);

  useEffect(function () {
    if (typeof window === 'undefined') return;
    function onOnline() {
      setOnline(true);
    }
    function onOffline() {
      setOnline(false);
    }
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return function () {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return online;
}
