const path = require('path');

// Vercel only allows writing to /tmp, which is cleared from time to time
module.exports = process.env.VERCEL ? '/tmp/uploads' : path.join(__dirname, '../uploads');
