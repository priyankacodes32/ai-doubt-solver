// Runs `work` and sends its result either as one JSON response (default) or,
// when the client asks for text/event-stream, as live events:
//   { type: 'transcript', text }   voice questions only
//   { type: 'token', text }        a piece of the answer
//   { type: 'done', ...payload }   the saved messages
//   { type: 'error', message }
const respondWithAnswer = async (req, res, work) => {
  const wantsStream = (req.headers.accept || '').includes('text/event-stream');

  if (!wantsStream) {
    return res.json({ success: true, ...(await work({})) });
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  // If the student leaves, the answer still finishes and is saved
  const send = (event) => {
    if (!res.destroyed && !res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    const payload = await work({
      onToken: (text) => send({ type: 'token', text }),
      onTranscript: (text) => send({ type: 'transcript', text }),
    });
    send({ type: 'done', ...payload });
  } catch (error) {
    console.error(error.stack || error);
    send({
      type: 'error',
      message: error.message?.includes('No speech detected')
        ? error.message
        : 'Could not get an answer. Please try again.',
    });
  }
  res.end();
};

module.exports = { respondWithAnswer };
