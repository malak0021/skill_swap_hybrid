/**
 * Separated category mapping logic (QA-MOD-01).
 * Supported categories: All, Design, Programming, Language, Business, Music
 */
function getSkillCategory(skillName, catalog = []) {
  const normalized = (skillName || '').toLowerCase().trim();
  const catalogMatch = (catalog || []).find(
    item => (item.name || '').toLowerCase().trim() === normalized
  );
  if (catalogMatch && catalogMatch.category) {
    return catalogMatch.category;
  }

  if (/design|photoshop|ui|ux|graphic|motion|illustration|figma|branding|logo|layout/.test(normalized)) {
    return 'Design';
  }
  if (/programm|code|web|react|python|java|script|html|css|developer|software|node|c\+\+|sql|backend|frontend/.test(normalized)) {
    return 'Programming';
  }
  if (/language|english|spanish|french|arabic|german|conversation|speak|grammar|italian|chinese|japanese/.test(normalized)) {
    return 'Language';
  }
  if (/business|excel|cv|interview|market|finance|analys|project|entrepreneur|manage|sales|accounting/.test(normalized)) {
    return 'Business';
  }
  if (/music|guitar|piano|sing|instrument|theory|drum|violin|vocal|flute/.test(normalized)) {
    return 'Music';
  }
  return 'Other';
}

module.exports = { getSkillCategory };
