import { initTheme } from './theme.js';
import { initAdminToken } from './admin/ui.js';
import { initAddStreamPanel } from './admin/add-stream-panel.js';
import { initIssuePanel, renderQuality } from './admin/issue-panel.js';
import { initMarkerPanel, openMarkerPanel } from './admin/marker-panel.js';
import { initMusicVideoPanel } from './admin/music-video-panel.js';
import { initNav, initSubtabs } from './admin/nav.js';
import { initRequestPanel, loadRequests, setRequestData } from './admin/request-panel.js';
import { initSongRequestPanel, loadSongRequests } from './admin/song-request-panel.js';
import { initSongPanel } from './admin/song-panel.js';
import { initStatusPanel, refreshPublished, refreshRegistered } from './admin/status-panel.js';
import { initStreamPanel, openStreamPanel } from './admin/stream-panel.js';

async function loadPublished() {
  const data = await refreshPublished();
  renderQuality(data);
  if (data) setRequestData(data);
}

initTheme();
initAdminToken();
initSubtabs();
initStatusPanel({ onRecheck: () => Promise.all([refreshRegistered(), loadPublished()]) });
initIssuePanel();
initRequestPanel();
initSongRequestPanel();
initAddStreamPanel({ onAdded: refreshRegistered });
initStreamPanel({ onChanged: refreshRegistered });
initMarkerPanel({ onSaved: loadRequests });
initSongPanel();
initMusicVideoPanel();

initNav({ overview: refreshRegistered, edit: openStreamPanel, marker: openMarkerPanel, 'song-requests': loadSongRequests });
loadPublished();
if (location.hash && location.hash !== '#overview') refreshRegistered();
