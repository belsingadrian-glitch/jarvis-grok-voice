// Extra pane. Talks to the sidecar with { type:'module' }. Does not touch speaking, listening, secrets, or the updater.
window.jarvisModules = api => {
  const { el, btn, group, send, state } = api;
  const data = () => state()?.modules || {};
  const action = (module, op, fields = {}) => send({ type: 'module', module, op, ...fields });
  let room = 'chess', draft = '';
  const rooms = [
    ['chess', 'Chess'],
    ['study', 'Study'],
    ['business', 'Business'],
    ['vibe', 'Vibe'],
    ['studio', 'Studio'],
    ['mission', 'Mission'],
    ['knowledge', 'Knowledge'],
    ['automation', 'Automation'],
  ];
  return {
    page() {
      const modules = data();
      const chess = modules.chess || {};
      const body = room === 'chess'
        ? group('Chess', chess.note || chess.fen || 'No game yet.', null,
            el('p', { className: 'bench-text', textContent: chess.pgn || 'Start a game. Stockfish answers from the sidecar.' }),
            el('div', { className: 'bench-row' },
              btn('New blitz', () => action('chess', 'new', { control: 'blitz', personality: 'teacher' })),
              btn('Puzzle', () => action('chess', 'puzzle', { id: 'back-rank' })),
              btn('Italian', () => action('chess', 'opening', { id: 'italian' }))),
            el('form', { on: { submit: event => { event.preventDefault(); action('chess', 'voice', { text: draft }); } } },
              el('input', { 'aria-label': 'Move', value: draft, placeholder: 'e4 or springare f3', on: { input: event => { draft = event.target.value; } } }),
              btn('Play', () => action('chess', 'voice', { text: draft }))))
        : room === 'study'
          ? group('Study', 'Local quiz, algebra and reading.', null,
              btn('English quiz', () => action('study', 'quiz', { lang: 'en' })),
              btn('Svenskt quiz', () => action('study', 'quiz', { lang: 'sv' })),
              btn('Solve 2x+3=11', () => action('study', 'solve', { equation: '2x+3=11' })))
          : room === 'business'
            ? group('Business', 'Sandbox math. A live charge needs a person and a guardian, and still never calls a payment provider from this module.', null,
                btn('Margin', () => action('business', 'margin', { price: 80, cost: 50 })),
                btn('Sandbox order', () => action('business', 'order', { order: { sku: 'lamp', units: 1, settle: 'sandbox' } })))
            : room === 'vibe'
              ? group('Vibe', 'Personality text, media payload, light payload. No socket is opened.', null,
                  btn('Pause', () => action('vibe', 'media', { text: 'pause' })),
                  btn('Teal lights', () => action('vibe', 'lights', { text: 'lights teal 40%' })))
              : room === 'studio'
              ? group('Studio', 'Slides and the local dictionary.', null,
                  btn('Slides', () => action('studio', 'slides', { outline: 'Offer\n- One lamp' })),
                  btn('Translate', () => action('studio', 'translate', { text: 'good morning', to: 'sv' })))
              : room === 'mission'
              ? group('Mission', 'Local board. Dependencies that loop are refused.', null,
                  btn('Add task', () => action('mission', 'task', { title: 'Write the note' })))
              : room === 'knowledge'
              ? group('Knowledge', 'Local index. Nothing is uploaded.', null,
                  btn('Add note', () => action('knowledge', 'doc', { title: 'Lamps', body: 'Brass lamps need a short lead time.' })))
              : group('Automation', 'Dry run. Sensitive steps need approval and still send nothing.', null,
                  btn('Morning', () => action('automation', 'template', { id: 'morning' })),
                  btn('Run', () => action('automation', 'dry-run', { input: { topic: 'chess' } })));
      return [el('div', { className: 'bench' },
        el('div', { className: 'bench-row' }, ...rooms.map(([id, label]) => btn(label, () => { room = id; api.render(); }, { disabled: room === id }))),
        body)];
    },
  };
};
