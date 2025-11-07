// Frontend JS that talks to backend APIs
const BASE_URL = ""; // empty so relative paths work when served by backend

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
}

function showLogin() {
  document.getElementById('signupCard').style.display = 'none';
  document.getElementById('loginCard').style.display = 'block';
}

function showSignup() {
  document.getElementById('loginCard').style.display = 'none';
  document.getElementById('signupCard').style.display = 'block';
}

async function signupUser() {
  const username = document.getElementById('signupUsername').value.trim();
  const password = document.getElementById('signupPassword').value.trim();

  if (!username || !password) return alert('Please fill in all fields!');
  if (password.length < 6) return alert('Password must be at least 6 characters long!');

  const res = await fetch('/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  alert(data.message);
  if (data.status === 'success') showLogin();
}

async function loginUser() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value.trim();

  const res = await fetch('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  alert(data.message);
  if (data.status === 'success') {
    document.getElementById('loggedUsername').textContent = username;
    showPage('mainPage');
  }
}

function logoutUser() {
  if (confirm('Are you sure you want to logout?')) {
    showPage('authPage');
    document.getElementById('loginUsername').value = '';
    document.getElementById('loginPassword').value = '';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('analyzeBtn').style.display = 'none';
    document.getElementById('resultsSection').style.display = 'none';
    alert('👋 Logged out successfully!');
  }
}

// Upload logic
document.addEventListener('DOMContentLoaded', () => {
  const uploadZone = document.querySelector('.upload-zone');
  if (uploadZone) {
    uploadZone.addEventListener('dragover', function(e) { e.preventDefault(); uploadZone.style.backgroundColor = '#f0f8ff'; });
    uploadZone.addEventListener('dragleave', function(e) { e.preventDefault(); uploadZone.style.backgroundColor = ''; });
    uploadZone.addEventListener('drop', function(e) {
      e.preventDefault(); uploadZone.style.backgroundColor = '';
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const file = files[0];
        if (file.type.startsWith('image/')) {
          if (file.size > 10 * 1024 * 1024) { alert('File size must be less than 10MB!'); return; }
          const reader = new FileReader();
          reader.onload = function(ev) {
            const preview = document.getElementById('imagePreview');
            preview.src = ev.target.result;
            preview.style.display = 'block';
            document.getElementById('analyzeBtn').style.display = 'inline-block';
            // store file in input for analyze
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            document.getElementById('fileInput').files = dataTransfer.files;
          };
          reader.readAsDataURL(file);
        } else { alert('Please upload an image file (JPG, PNG, WEBP)'); }
      }
    });
  }
});

function handleFileSelect(event) {
  const file = event.target.files[0];
  if (file) {
    if (file.size > 10 * 1024 * 1024) { alert('File size must be less than 10MB!'); return; }
    const reader = new FileReader();
    reader.onload = function(e) {
      const preview = document.getElementById('imagePreview');
      preview.src = e.target.result;
      preview.style.display = 'block';
      document.getElementById('analyzeBtn').style.display = 'inline-block';
    };
    reader.readAsDataURL(file);
  }
}

async function analyzeStyle() {
  const file = document.getElementById('fileInput').files[0];
  if (!file) { alert('Please upload an image first!'); return; }
  const form = new FormData();
  form.append('image', file);

  document.getElementById('loadingSection').style.display = 'block';
  document.getElementById('resultsSection').style.display = 'none';

  try {
    const res = await fetch('/analyze', { method: 'POST', body: form });
    const data = await res.json();
    document.getElementById('loadingSection').style.display = 'none';
    if (data.status !== 'success') { alert('Error analyzing image'); return; }

    const colorPalette = document.getElementById('colorPalette'); colorPalette.innerHTML = '';
    data.colors.forEach(c => {
      const sw = document.createElement('div'); sw.className = 'color-swatch'; sw.style.backgroundColor = c; sw.title = c; colorPalette.appendChild(sw);
    });

    const recommendationsList = document.getElementById('recommendationsList'); recommendationsList.innerHTML = '';
    data.outfits.forEach(o => {
      const card = document.createElement('div'); card.className = 'outfit-card';
      card.innerHTML = `<div class="outfit-icon">${o.icon}</div><h3>${o.title}</h3><p>${o.desc}</p><button onclick="window.open('${o.link||'#'}','_blank')">🛍 Shop Now</button>`;
      recommendationsList.appendChild(card);
    });

    document.getElementById('resultsSection').style.display = 'block';
  } catch (err) {
    document.getElementById('loadingSection').style.display = 'none';
    alert('Error communicating with server.');
  }
}
