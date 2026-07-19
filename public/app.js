// ═══════════════════════════════════════════════════════════
//  CloudVault — Frontend Application Logic
// ═══════════════════════════════════════════════════════════

const API_BASE = '';
let currentMediaUserId = null;

// ─── INITIALIZATION ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initPhotoUpload();
  initNavScrollSpy();
  checkServerHealth();
  loadUsers();
  loadStorageInfo();
});

// ─── BACKGROUND PARTICLES ──────────────────────────────────
function initParticles() {
  const container = document.getElementById('bgParticles');
  for (let i = 0; i < 15; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 200 + 80;
    p.style.cssText = `
      width: ${size}px; height: ${size}px;
      left: ${Math.random() * 100}%; top: ${Math.random() * 100}%;
      animation-delay: ${Math.random() * -20}s;
      animation-duration: ${Math.random() * 15 + 15}s;
    `;
    container.appendChild(p);
  }
}

// ─── PHOTO UPLOAD PREVIEW ───────────────────────────────────
function initPhotoUpload() {
  const area = document.getElementById('photoUploadArea');
  const input = document.getElementById('photoInput');
  const preview = document.getElementById('photoPreview');

  area.addEventListener('click', () => input.click());
  area.addEventListener('dragover', e => { e.preventDefault(); preview.style.borderColor = 'var(--accent)'; });
  area.addEventListener('dragleave', () => { preview.style.borderColor = ''; });
  area.addEventListener('drop', e => {
    e.preventDefault();
    preview.style.borderColor = '';
    if (e.dataTransfer.files.length) { input.files = e.dataTransfer.files; showPreview(input.files[0]); }
  });
  input.addEventListener('change', () => { if (input.files[0]) showPreview(input.files[0]); });
}

function showPreview(file) {
  const preview = document.getElementById('photoPreview');
  const reader = new FileReader();
  reader.onload = e => {
    preview.innerHTML = `<img src="${e.target.result}" alt="Preview" />`;
  };
  reader.readAsDataURL(file);
}

// ─── NAV SCROLL SPY ─────────────────────────────────────────
function initNavScrollSpy() {
  const links = document.querySelectorAll('.nav-link[data-section]');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(l => l.classList.remove('active'));
        const active = document.querySelector(`.nav-link[data-section="${entry.target.id}"]`);
        if (active) active.classList.add('active');
      }
    });
  }, { threshold: 0.3 });
  document.querySelectorAll('section[id], .hero-section[id]').forEach(s => observer.observe(s));
}

// ─── SERVER HEALTH CHECK ────────────────────────────────────
async function checkServerHealth() {
  const dot = document.querySelector('.status-dot');
  const text = document.querySelector('.status-text');
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (res.ok) {
      dot.classList.add('connected');
      text.textContent = 'Connected';
    }
  } catch {
    dot.classList.remove('connected');
    text.textContent = 'Offline';
  }
}

// ─── FORM SUBMISSION ────────────────────────────────────────
document.getElementById('uploadForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('submitBtn');
  const loader = document.getElementById('btnLoader');

  btn.disabled = true;
  loader.classList.add('active');

  const formData = new FormData();
  formData.append('fullName', document.getElementById('fullName').value);
  formData.append('email', document.getElementById('email').value);
  formData.append('phone', document.getElementById('phone').value);
  formData.append('bio', document.getElementById('bio').value);

  const photoFile = document.getElementById('photoInput').files[0];
  if (photoFile) formData.append('photo', photoFile);

  try {
    const res = await fetch(`${API_BASE}/api/users`, { method: 'POST', body: formData });
    const data = await res.json();
    if (res.ok) {
      showToast('User uploaded successfully!', 'success');
      document.getElementById('uploadForm').reset();
      document.getElementById('photoPreview').innerHTML = `
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        <span>Click or drag to upload photo</span>
        <span class="photo-hint">JPEG, PNG, GIF, WebP • Max 10MB</span>`;
      loadUsers();
      loadStorageInfo();
    } else {
      showToast(data.error || 'Upload failed', 'error');
    }
  } catch (err) {
    showToast('Network error: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    loader.classList.remove('active');
  }
});

// ─── LOAD USERS ─────────────────────────────────────────────
async function loadUsers() {
  try {
    const res = await fetch(`${API_BASE}/api/users`);
    const users = await res.json();
    const grid = document.getElementById('usersGrid');

    document.getElementById('statUsers').textContent = users.length;
    let totalFiles = 0;
    users.forEach(u => { if (u.photoKey) totalFiles++; totalFiles += (u.media || []).length; });
    document.getElementById('statFiles').textContent = totalFiles;

    if (!users.length) {
      grid.innerHTML = `<div class="empty-state"><div class="empty-icon"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div><h3>No users yet</h3><p>Upload your first user profile to get started!</p></div>`;
      return;
    }

    grid.innerHTML = users.map(u => `
      <div class="user-card">
        <div class="user-card-header"></div>
        <div class="user-avatar">
          ${u.photoUrl ? `<img src="${u.photoUrl}" alt="${u.fullName}" />` : `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`}
        </div>
        <div class="user-card-body">
          <div class="user-name">${escapeHtml(u.fullName)}</div>
          <div class="user-email">${escapeHtml(u.email)}</div>
          ${u.bio ? `<div class="user-bio">${escapeHtml(u.bio)}</div>` : ''}
          <div class="user-meta">
            ${u.phone ? `<span class="user-meta-tag">📞 ${escapeHtml(u.phone)}</span>` : ''}
            <span class="user-meta-tag">📅 ${new Date(u.createdAt).toLocaleDateString()}</span>
          </div>
          ${(u.media && u.media.length) ? `<div class="user-media-grid">${u.media.map(m => `<div class="media-thumb"><img src="${m.url}" alt="media" /></div>`).join('')}</div>` : ''}
        </div>
        <div class="user-card-actions">
          <button class="card-action-btn" onclick="openMediaModal('${u.id}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            Add Media
          </button>
          <button class="card-action-btn danger" onclick="deleteUser('${u.id}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            Delete
          </button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Load users error:', err);
  }
}

// ─── DELETE USER ────────────────────────────────────────────
async function deleteUser(userId) {
  if (!confirm('Are you sure you want to delete this user and all their files?')) return;
  try {
    const res = await fetch(`${API_BASE}/api/users/${userId}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('User deleted successfully', 'success');
      loadUsers();
      loadStorageInfo();
    } else {
      const data = await res.json();
      showToast(data.error || 'Delete failed', 'error');
    }
  } catch (err) {
    showToast('Network error: ' + err.message, 'error');
  }
}

// ─── MEDIA MODAL ────────────────────────────────────────────
function openMediaModal(userId) {
  currentMediaUserId = userId;
  const modal = document.getElementById('mediaModal');
  modal.classList.add('active');
  document.getElementById('mediaPreviewImg').style.display = 'none';
  document.getElementById('modalUploadBtn').disabled = true;

  const dropZone = document.getElementById('modalDropZone');
  const fileInput = document.getElementById('mediaFileInput');

  dropZone.onclick = () => fileInput.click();
  dropZone.ondragover = e => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
  dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
  dropZone.ondrop = e => {
    e.preventDefault(); dropZone.style.borderColor = '';
    if (e.dataTransfer.files.length) { fileInput.files = e.dataTransfer.files; previewMediaFile(fileInput.files[0]); }
  };
  fileInput.onchange = () => { if (fileInput.files[0]) previewMediaFile(fileInput.files[0]); };
}

function previewMediaFile(file) {
  const reader = new FileReader();
  reader.onload = e => {
    const img = document.getElementById('mediaPreviewImg');
    img.src = e.target.result;
    img.style.display = 'block';
    document.getElementById('modalUploadBtn').disabled = false;
  };
  reader.readAsDataURL(file);
}

function closeMediaModal() {
  document.getElementById('mediaModal').classList.remove('active');
  document.getElementById('mediaFileInput').value = '';
  currentMediaUserId = null;
}

async function uploadMedia() {
  const file = document.getElementById('mediaFileInput').files[0];
  if (!file || !currentMediaUserId) return;

  const formData = new FormData();
  formData.append('media', file);

  try {
    document.getElementById('modalUploadBtn').disabled = true;
    const res = await fetch(`${API_BASE}/api/users/${currentMediaUserId}/media`, { method: 'POST', body: formData });
    if (res.ok) {
      showToast('Media uploaded!', 'success');
      closeMediaModal();
      loadUsers();
      loadStorageInfo();
    } else {
      const data = await res.json();
      showToast(data.error || 'Upload failed', 'error');
    }
  } catch (err) {
    showToast('Network error: ' + err.message, 'error');
  }
}

// ─── STORAGE INFO ───────────────────────────────────────────
async function loadStorageInfo() {
  try {
    const res = await fetch(`${API_BASE}/api/storage`);
    const data = await res.json();

    document.getElementById('totalObjects').textContent = data.totalObjects;
    const images = data.objects.filter(o => /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(o.key));
    document.getElementById('totalImages').textContent = images.length;

    const totalBytes = data.objects.reduce((sum, o) => sum + (o.size || 0), 0);
    document.getElementById('statStorage').textContent = (totalBytes / (1024 * 1024)).toFixed(2);

    if (data.warning) {
      document.getElementById('bucketName').textContent = 'No Permission';
      console.warn('S3 Warning:', data.warning);
    } else {
      document.getElementById('bucketName').textContent = 'Connected';
    }

    const tbody = document.getElementById('storageTableBody');
    if (!data.objects.length) {
      tbody.innerHTML = '<tr><td colspan="3" class="table-empty">No objects in storage yet.</td></tr>';
    } else {
      tbody.innerHTML = data.objects.map(o => `
        <tr>
          <td>${escapeHtml(o.key)}</td>
          <td>${formatBytes(o.size)}</td>
          <td>${new Date(o.lastModified).toLocaleString()}</td>
        </tr>
      `).join('');
    }
  } catch {
    document.getElementById('totalObjects').textContent = '—';
    document.getElementById('totalImages').textContent = '—';
    document.getElementById('bucketName').textContent = '—';
  }
}

// ─── TOAST NOTIFICATIONS ───────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const icons = {
    success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `${icons[type] || icons.info}<span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100%)'; setTimeout(() => toast.remove(), 300); }, 4000);
}

// ─── UTILITIES ──────────────────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
