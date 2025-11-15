const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const csurf = require('csurf');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// basic session (in-memory — ok for demo only)
app.use(cookieParser());
app.use(session({
  secret: 'dev-secret-csrf-demo',
  resave: false,
  saveUninitialized: true,
  cookie: { httpOnly: true, sameSite: 'lax' } // SameSite helps reduce CSRF
}));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// initialize CSRF protection, using cookie false because we store token in session
app.use(csurf());

// simple in-memory "balance" for demo
let balance = 1000;

app.get('/', (req, res) => {
  // show simple form with CSRF token
  const token = req.csrfToken();
  res.send(`
    <h2>Bank Transfer (CSRF Protected)</h2>
    <p>Balance: $${balance}</p>
    <form method="POST" action="/transfer">
      <input type="hidden" name="_csrf" value="${token}">
      <label>Amount: <input name="amount" type="number" /></label>
      <label>To: <input name="to" /></label>
      <button type="submit">Transfer</button>
    </form>
    <hr />
    <p>Try forging a request from another site and notice it will be blocked.</p>
  `);
});

app.post('/transfer', (req, res) => {
  // CSRF middleware already validates the token
  const amount = Number(req.body.amount || 0);
  const to = req.body.to || 'unknown';

  if (amount <= 0) {
    return res.status(400).send('Invalid amount');
  }
  if (amount > balance) {
    return res.status(400).send('Insufficient funds');
  }

  balance -= amount;
  res.send(`<p>Transferred $${amount} to ${to}. New balance: $${balance}</p><a href="/">Back</a>`);
});

// error handler to show CSRF failures
app.use((err, req, res, next) => {
  if (err && err.code === 'EBADCSRFTOKEN') {
    return res.status(403).send('Invalid CSRF token');
  }
  next(err);
});

app.listen(PORT, () => console.log(`CSRF demo listening on http://localhost:${PORT}`));
