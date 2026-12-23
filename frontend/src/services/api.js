const API_BASE = '/api';

export async function searchLocations(query) {
  if (!query || query.trim().length < 2) return [];
  const res = await fetch(`${API_BASE}/location/search?q=${encodeURIComponent(query.trim())}`);
  if (!res.ok) throw new Error('Location lookup failed');
  const data = await res.json();
  return data.results || [];
}

export async function reverseLocate(lat, lon) {
  const res = await fetch(`${API_BASE}/location/reverse?lat=${lat}&lon=${lon}`);
  if (!res.ok) throw new Error('GPS lookup failed');
  return res.json();
}

export async function uploadSoilDocument(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/soil/parse`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error('Could not parse soil document');
  return res.json();
}

export async function getRecommendation(payload) {
  const res = await fetch(`${API_BASE}/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Recommendation request failed');
  }
  return res.json();
}

export async function getVoiceStatus() {
  const res = await fetch(`${API_BASE}/voice/status`);
  if (!res.ok) return { gemini_configured: false, model: null };
  return res.json();
}

export async function voiceChat(payload) {
  const res = await fetch(`${API_BASE}/voice/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Voice chat failed');
  return res.json();
}
