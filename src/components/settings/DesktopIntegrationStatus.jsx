import { useEffect, useState } from 'react';
import { getDesktopCapabilities } from '../../api/windows.js';

function describeLayer(capabilities) {
  if (capabilities.desktopLayer) return 'Supported';
  if (capabilities.backend === 'x11' && capabilities.stackingRequests) {
    return 'Below-window stacking requested; Show Desktop behavior depends on the window manager.';
  }
  return 'Unavailable on this backend.';
}

export default function DesktopIntegrationStatus() {
  const [capabilities, setCapabilities] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getDesktopCapabilities()
      .then((value) => { if (active) setCapabilities(value); })
      .catch((cause) => { if (active) setError(String(cause)); });
    return () => { active = false; };
  }, []);

  return (
    <section className="settings-section">
      <h3>Desktop integration</h3>
      {error ? (
        <p role="status">Could not read desktop capabilities: {error}</p>
      ) : capabilities ? (
        <>
          <dl className="desktop-capability-list">
            <div><dt>Backend</dt><dd>{capabilities.backend}</dd></div>
            <div><dt>Move and resize</dt><dd>{capabilities.nativeDrag && capabilities.nativeResize ? 'Native gestures available' : 'Unavailable'}</dd></div>
            <div><dt>Global positioning</dt><dd>{capabilities.globalPosition ? 'Available' : 'Unavailable'}</dd></div>
            <div><dt>Stacking requests</dt><dd>{capabilities.stackingRequests ? 'Available' : 'Unavailable'}</dd></div>
            <div><dt>Desktop layer</dt><dd>{describeLayer(capabilities)}</dd></div>
            <div><dt>All workspaces</dt><dd>{capabilities.stickyWorkspaces ? 'Requested' : 'Unavailable'}</dd></div>
          </dl>
          {capabilities.backend === 'wayland' && (
            <p className="settings-note">The compositor controls whether move, resize, and stacking requests are honored.</p>
          )}
        </>
      ) : (
        <p role="status">Detecting desktop capabilities…</p>
      )}
    </section>
  );
}
