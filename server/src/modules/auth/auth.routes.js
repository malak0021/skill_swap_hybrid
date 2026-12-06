const express = require('express');
const { loadDB, withDbTransaction } = require('../../persistence/database');
const {
  hashPassword,
  verifyPassword,
  needsPasswordRehash,
  signToken,
  sanitizeUser
} = require('../../utils/security');
const { requireAuth } = require('../../middleware/authMiddleware');
const { createLoginRateLimiter } = require('../../middleware/loginRateLimiter');
const { HttpError, sendError } = require('../../utils/HttpError');
const { createNotification } = require('../notifications/notification.factory');

const router = express.Router();
const loginLimiter = createLoginRateLimiter();

function parseValidAge(age) {
  if (age === undefined || age === null || age === '') return { provided: false, value: null };
  const num = Number(age);
  if (typeof age === 'boolean' || Number.isNaN(num) || !Number.isInteger(num) || num < 16 || num > 100) {
    return { provided: true, valid: false };
  }
  return { provided: true, valid: true, value: num };
}

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  const { name, email, password, age } = req.body || {};
  if (!email || !String(email).trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Full name is required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const ageCheck = parseValidAge(age);
  if (ageCheck.provided && !ageCheck.valid) {
    return res.status(400).json({
      error: 'Please enter a valid age as a positive whole number between 16 and 100.'
    });
  }

  try {
    const result = await withDbTransaction((db) => {
      const normalizedEmail = String(email).toLowerCase().trim();
      const existing = db.users.find(u => u.email.toLowerCase() === normalizedEmail);
      if (existing) {
        throw new HttpError(400, 'This email is already registered. Please sign in.');
      }

      const newUser = {
        id: 'usr_' + Date.now(),
        name: String(name).trim(),
        email: normalizedEmail,
        password: hashPassword(password),
        faculty: '',
        bio: '',
        age: ageCheck.value,
        skillsToTeach: [],
        skillsToLearn: [],
        credits: 20,
        walletBalance: 0,
        totalEarnings: 0,
        premiumUntil: null,
        rating: 0.0,
        reviewsCount: 0,
        profileCompleted: false,
        createdAt: new Date().toISOString()
      };

      db.users.push(newUser);
      db.notifications.push(
        createNotification({
          userId: newUser.id,
          type: 'welcome',
          title: 'Welcome to Skill Swap',
          message: 'Set up your skills and age to discover matching peers.',
          link: 'profile',
          relatedId: newUser.id
        })
      );

      return newUser;
    });

    const token = signToken(result.id);
    res.status(201).json({
      message: 'User created successfully',
      token,
      user: sanitizeUser(result, true)
    });
  } catch (err) {
    sendError(res, err, 'Signup failed.');
  }
});

// POST /api/auth/signin (rate limited on repeated failures)
router.post('/signin', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  const gate = loginLimiter.check(req, normalizedEmail);
  if (gate.blocked) {
    const minutes = Math.max(1, Math.ceil(gate.retryAfterSeconds / 60));
    res.set('Retry-After', String(gate.retryAfterSeconds));
    return res.status(429).json({
      error: `Too many failed sign-in attempts. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      retryAfterSeconds: gate.retryAfterSeconds
    });
  }

  const db = loadDB();
  const user = db.users.find(u => u.email.toLowerCase() === normalizedEmail);

  if (!user || !verifyPassword(password, user.password)) {
    loginLimiter.recordFailure(req, normalizedEmail);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  loginLimiter.reset(req, normalizedEmail);

  // Upgrade legacy plaintext password to salted scrypt hash transparently
  if (needsPasswordRehash(user.password)) {
    await withDbTransaction((txDb) => {
      const target = txDb.users.find(u => u.id === user.id);
      if (target && needsPasswordRehash(target.password)) {
        target.password = hashPassword(password);
      }
    });
  }

  const token = signToken(user.id);
  res.json({
    message: 'Signed in successfully',
    token,
    user: sanitizeUser(user, true)
  });
});

// PUT /api/auth/profile/:id
router.put('/profile/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  if (req.authUserId !== id) {
    return res.status(403).json({ error: 'You can only update your own profile.' });
  }

  const { name, email, avatar, faculty, bio, age, skillsToTeach, skillsToLearn, hourlyRate } = req.body || {};
  const ageCheck = parseValidAge(age);
  if (ageCheck.provided && !ageCheck.valid) {
    return res.status(400).json({
      error: 'Age must be a positive whole number between 16 and 100.'
    });
  }

  if (!Array.isArray(skillsToTeach) || !skillsToTeach.some(s => String(s).trim()) || !Array.isArray(skillsToLearn) || !skillsToLearn.some(s => String(s).trim())) return res.status(400).json({ error: 'Both skills lists are required. Add at least one skill to each.' });
  if (avatar && (!/^data:image\/(png|jpeg|jpg|webp);base64,/.test(String(avatar)) || String(avatar).length > 2800000)) return res.status(400).json({ error: 'Profile image must be a JPG, PNG or WEBP image up to 2 MB.' });

  try {
    const updatedUser = await withDbTransaction((db) => {
      const userIndex = db.users.findIndex(u => u.id === id);
      if (userIndex === -1) {
        throw new HttpError(404, 'User not found.');
      }

      const existing = db.users[userIndex];
const normalizedEmail = email === undefined
  ? String(existing.email || '').trim().toLowerCase()
  : String(email).trim().toLowerCase();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
  throw new HttpError(400, 'Please provide a valid email address.');
}

if (db.users.some(u => u.id !== id && String(u.email).toLowerCase() === normalizedEmail)) {
  throw new HttpError(400, 'This email is already registered to another account.');
}
      const updated = {
        ...existing,
        name: name && String(name).trim() ? String(name).trim() : existing.name,
        email: normalizedEmail,
        avatar: avatar !== undefined ? String(avatar) : (existing.avatar || ''),
        faculty: faculty !== undefined ? String(faculty).trim() : existing.faculty,
        bio: bio !== undefined ? String(bio).trim() : existing.bio,
        age: ageCheck.provided ? ageCheck.value : existing.age ?? null,
        hourlyRate: hourlyRate !== undefined ? Math.max(0, Math.min(100000, Number(hourlyRate) || 0)) : (existing.hourlyRate ?? 0),
        skillsToTeach: Array.isArray(skillsToTeach)
          ? skillsToTeach.map(s => String(s).trim()).filter(Boolean)
          : existing.skillsToTeach,
        skillsToLearn: Array.isArray(skillsToLearn)
          ? skillsToLearn.map(s => String(s).trim()).filter(Boolean)
          : existing.skillsToLearn,
        profileCompleted: true
      };

      delete updated.phone;
      db.users[userIndex] = updated;
      return updated;
    });

    res.json({
      message: 'Profile updated successfully',
      user: sanitizeUser(updatedUser, true)
    });
  } catch (err) {
    sendError(res, err, 'Failed to update profile.');
  }
});

module.exports = router;