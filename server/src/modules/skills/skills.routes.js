const express = require('express');
const { loadDB } = require('../../persistence/database');
const { sanitizeUser } = require('../../utils/security');
const { findMatches } = require('../../matching/matchingEngine');
const { getSkillCategory } = require('./categoryMapper');
const { optionalAuth } = require('../../middleware/authMiddleware');

const router = express.Router();

// GET /api/skills — catalog, sanitized public profiles (no email/phone), and flattened skillsOffered
router.get('/skills', optionalAuth, (req, res) => {
  const db = loadDB();
  const publicUsers = db.users.map(u => sanitizeUser(u, u.id === req.authUserId));

  const skillsOffered = [];
  publicUsers.forEach(u => {
    (u.skillsToTeach || []).forEach((sk, idx) => {
      skillsOffered.push({
        id: `${u.id}_${idx}`,
        skillName: sk,
        category: getSkillCategory(sk, db.skillsCatalog),
        studentId: u.id,
        studentName: u.name,
        studentAge: u.age ?? null,
        studentFaculty: u.faculty || 'University Student',
        studentRating: u.rating || 0.0,
        studentReviewsCount: u.reviewsCount || 0,
        hourlyRate: Number(u.hourlyRate) || 0,
        skillsToLearn: u.skillsToLearn || []
      });
    });
  });

  res.json({
    catalog: db.skillsCatalog,
    users: publicUsers,
    skillsOffered
  });
});

// GET /api/students — sanitized public directory (no phone; email omitted unless own record)
router.get('/students', optionalAuth, (req, res) => {
  const db = loadDB();
  const publicUsers = db.users.map(u => sanitizeUser(u, u.id === req.authUserId));
  res.json(publicUsers);
});

// GET /api/matches/:studentId — skill-overlap recommendations
router.get('/matches/:studentId', optionalAuth, (req, res) => {
  const { studentId } = req.params;
  const db = loadDB();
  const currentUser = db.users.find(u => u.id === studentId);
  if (!currentUser) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const matches = findMatches(currentUser, db.users);
  res.json({ matches });
});

module.exports = router;
