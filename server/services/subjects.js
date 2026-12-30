const SUBJECTS = [
  'Mathematics', 'Physics', 'Chemistry', 'Biology', 'History',
  'Geography', 'English', 'Computer Science', 'Economics',
];

// Accepts one subject, a comma-separated list or an array.
// Unknown values are dropped, so only known names ever reach the AI prompt.
const parseSubjects = (input) => {
  const values = Array.isArray(input) ? input : String(input || '').split(',');
  const wanted = new Set(values.map(v => String(v).trim()));
  return SUBJECTS.filter(s => wanted.has(s));
};

module.exports = { SUBJECTS, parseSubjects };
