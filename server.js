const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ensure uploads folder
const UPLOADS = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS);

// sqlite db
const DB_FILE = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) console.error('DB error', err);
  else console.log('Connected to SQLite');
});
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  )`);
});

// multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/signup', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.json({ status: 'error', message: 'Missing fields' });
  db.run('INSERT INTO users (username,password) VALUES (?,?)', [username, password], function(err) {
    if (err) return res.json({ status: 'error', message: 'Username already exists' });
    return res.json({ status: 'success', message: 'Signup successful!' });
  });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  db.get('SELECT * FROM users WHERE username=? AND password=?', [username, password], (err, row) => {
    if (err) return res.json({ status: 'error', message: 'DB error' });
    if (row) return res.json({ status: 'success', message: 'Login successful!' });
    return res.json({ status: 'error', message: 'Invalid credentials' });
  });
});

app.post('/analyze', upload.single('image'), (req, res) => {
  if (!req.file) return res.json({ status: 'error', message: 'No image uploaded' });
  // simulate analysis - pick colors and outfits
  const colors = ['#FF6B6B','#4ECDC4','#45B7D1','#96CEB4','#FFEAA7','#DDA0DD'];
  // randomize selection
  const selected = colors.sort(() => 0.5 - Math.random()).slice(0,4);
  const outfits = [
    { icon: '👗', title: 'Elegant Dress', desc: 'Perfect for formal occasions', link: 'https://www.myntra.com/dresses' },
    { icon: '👔', title: 'Business Casual', desc: 'Professional & confident', link: 'https://www.myntra.com/formal-shirts' },
    { icon: '👕', title: 'Casual Chic', desc: 'Relaxed yet stylish', link: 'https://www.myntra.com/tshirts' },
    { icon: '💎', title: 'Jewelry Set', desc: 'Elegant accessories for your look', link: 'https://www.tanishq.co.in/' },
    { icon: '🧥', title: 'Trendy Jacket', desc: 'Modern outerwear in your colors', link: 'https://www.ajio.com/jackets' }
  ];
  return res.json({ status: 'success', colors: selected, outfits });
});

// serve uploads
app.use('/uploads', express.static(UPLOADS));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
