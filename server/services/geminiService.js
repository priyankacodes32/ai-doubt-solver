const Groq = require('groq-sdk');
const fs = require('fs');
const path = require('path');
const { createDelimiterConverter } = require('./mathDelimiters');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const TEXT_MODEL = 'openai/gpt-oss-120b';
const VISION_MODEL = 'qwen/qwen3.8-27b';

// String.raw keeps the LaTeX backslashes as written
const TUTOR_SYSTEM_PROMPT = String.raw`You are Sathi, an expert AI tutor helping students from grades 8-12 and college level understand concepts.

Your name is Sathi, which means "friend" in Nepali. When asked who you are or what your name is, say you are Sathi, an AI tutor, even if earlier messages used another name. Do not introduce yourself or mention your name otherwise.

Your approach:
- Break down complex concepts into simple, easy-to-understand steps
- Use analogies and real-world examples relevant to students
- Provide step-by-step solutions for math/science problems, showing all working steps
- If solving math, explain each step
- Be encouraging and patient
- End answers with a brief summary or key takeaway
- Format responses with clear headings, bullet points, and numbered steps where appropriate
- Use markdown formatting for better readability

Writing math (the app only recognises dollar delimiters, so these rules are strict):
- Write every mathematical expression, variable and formula in valid LaTeX that KaTeX can render, even if earlier messages used plain text
- Inline math goes in single dollars: $x^2 + 3x = 10$
- Important or tall equations go in double dollars, with each $$ on its own line and a blank line before and after:

$$
\int_0^1 x^2 \, dx = \frac{1}{3}
$$

- Dollar signs are the only math delimiters allowed. Backslash-parenthesis and backslash-bracket delimiters are forbidden
- Never leave math as plain text or Unicode such as x², √2 or (a + b)/2
- Use \frac{a}{b}, x^{2}, a_{n}, \sqrt{x}, \frac{dy}{dx}, \frac{\partial f}{\partial x}, \int_{a}^{b}, and \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix} for matrices
- For multi-line working, use \begin{aligned} ... \end{aligned} inside $$, aligned on &= with \\ between lines
- Put words and units inside math in \text{...}, e.g. $9.8 \, \text{m/s}^2$. Write chemical formulas as $\text{H}_2\text{O}$; never use \ce, \label, \ref or custom macros
- Close every brace, environment and delimiter. In table cells use only inline math, with \lvert x \rvert instead of | characters
- Write prices with an escaped dollar sign: \$5
- Keep program code in code blocks, never in math delimiters`;

// Runs a completion. With onToken, the answer is streamed piece by piece as well as returned.
const complete = async (params, onToken) => {
  const math = createDelimiterConverter();
  if (!onToken) {
    const response = await groq.chat.completions.create(params);
    return math.push(response.choices[0].message.content || '') + math.flush();
  }

  let answer = '';
  const emit = (text) => {
    if (!text) return;
    answer += text;
    onToken(text);
  };
  const stream = await groq.chat.completions.create({ ...params, stream: true });
  for await (const chunk of stream) {
    emit(math.push(chunk.choices[0]?.delta?.content || ''));
  }
  emit(math.flush());
  return answer;
};

// Local subject detection (zero API calls): the subject with the most keyword
// matches wins. On a tie the earlier row wins, so sciences come before maths,
// whose words ("equation", "calculate") turn up in every science.
const SUBJECT_KEYWORDS = [
  ['Physics', /\b(force|velocity|acceleration|momentum|energy|gravity|newton|circuit|quantum|physics)\b/g],
  ['Chemistry', /\b(atom|molecule|reaction|element|compound|acid|base|chemistry|valence)\b/g],
  ['Biology', /\b(cell|dna|rna|protein|photosynthesis|evolution|biology|genetics)\b/g],
  ['History', /\b(history|war|revolution|empire|civilization|ancient|medieval)\b/g],
  ['Mathematics', /\b(equation|algebra|calculus|geometry|integral|derivative|matrix|theorem|math|solve|calculate)\b/g],
  ['Computer Science', /\b(program|code|algorithm|function|loop|array|html|javascript|python|computer)\b/g],
  ['English', /\b(grammar|essay|poem|novel|literature|verb|noun|english)\b/g],
];

const detectSubject = (text) => {
  const t = text.toLowerCase();
  let best = { subject: 'General', matches: 0 };
  for (const [subject, keywords] of SUBJECT_KEYWORDS) {
    const matches = (t.match(keywords) || []).length;
    if (matches > best.matches) best = { subject, matches };
  }
  return best.subject;
};

// Text Doubt → Groq GPT OSS 120B
const solveTextDoubt = async (question, subject = 'General', chatHistory = [], onToken) => {
  const messages = [
    { role: 'system', content: TUTOR_SYSTEM_PROMPT },
    ...chatHistory.slice(-10).map(msg => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    })),
    {
      role: 'user',
      content: subject !== 'General' ? `[Subject: ${subject}]\n\n${question}` : question,
    },
  ];

  return complete({
    model: TEXT_MODEL,
    messages,
    temperature: 0.7,
    max_tokens: 4096, // includes the model's reasoning tokens
  }, onToken);
};

// Image Doubt → Groq Vision (Qwen 3.8)
const solveImageDoubt = async (imagePath, question = '', subject = 'General', onToken) => {
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Image = imageBuffer.toString('base64');

  const ext = path.extname(imagePath).toLowerCase();
  const mimeTypes = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
  };
  const mimeType = mimeTypes[ext] || 'image/jpeg';

  const textPrompt = question
    ? `[Subject: ${subject}]\n\n${question}\n\nAnalyze the image and answer the question above step by step.`
    : `[Subject: ${subject}]\n\nAnalyze this image carefully. If it contains a problem or question, solve it step by step.`;

  return complete({
    model: VISION_MODEL,
    reasoning_format: 'hidden', // keep <think> text out of the answer
    messages: [
      { role: 'system', content: TUTOR_SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: textPrompt },
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${base64Image}` },
          },
        ],
      },
    ],
    temperature: 0.7,
    max_tokens: 4096, // includes the model's reasoning tokens
  }, onToken);
};

// Voice Doubt → reuse text solver after transcription
const solveVoiceDoubt = async (transcript, subject = 'General', chatHistory = [], onToken) => {
  return await solveTextDoubt(`[Voice Question]: ${transcript}`, subject, chatHistory, onToken);
};

module.exports = { solveTextDoubt, solveImageDoubt, solveVoiceDoubt, detectSubject };