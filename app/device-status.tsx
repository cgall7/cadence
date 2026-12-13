'use client';

import { useEffect, useState } from 'react';
import { activatePwaUpdate, prepareOffline, subscribeOfflineStatus, type OfflineStatus } from '../lib/pwa';

export default function DeviceStatus() {
  const [offline, setOffline] = useState<OfflineStatus>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => subscribeOfflineStatus(setOffline), []);

  async function prepare() {
    setBusy(true);
    setError(false);
    try {
      if (offline?.updateAvailable) {
        await activatePwaUpdate();
        window.location.reload();
      } else {
        setOffline(await prepareOffline());
      }
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  return <details className="db-card db-progress-tools">
    <summary>This device{offline?.updateAvailable && ' · Update available'}</summary>
    <div className="db-device">
      <p>Practices, check-ins and reflections stay on this device. Clearing site data or removing Cadence can erase them.</p>
      <p>Cadence uses the U.S. Catholic calendar. Days change at midnight Eastern.</p>
      {offline?.supported && <>
        <p role="status">{error ? 'Couldn’t finish. Reconnect and try again.' : offline.updateAvailable ? 'An update is ready. Applying it reloads Cadence.' :
          offline.ready ? 'Ready for offline use.' : busy || offline.installing ? 'Preparing offline access…' : offline.error || 'Open online to prepare offline access.'}</p>
        {(offline.updateAvailable || !offline.ready) && <button className="db-progress-primary" type="button"
          disabled={busy || offline.installing} onClick={prepare}>{offline.updateAvailable ? 'Apply update' : 'Prepare offline'}</button>}
      </>}
    </div>
  </details>;
}
