// "Chat with us" helper for mygrandlabour.com: a WhatsApp-green button that asks four short
// questions (who you are, your name, the work, the city) in English or Hindi, then opens WhatsApp
// to the company number with the answers already typed. Nothing is sent to or stored by MGL: the
// answers only go into the WhatsApp message, which the visitor sends themselves.
//
// Loaded by public/home.html and index.html (the React app). Shown on the home page and the public
// job pages only; the app reports each route with window.mglChat.route(path).
// Hindi text: please have a native speaker check any change.
(function () {
  var NUMBER = '917619430077';
  var LANG_KEY = 'mgl-chat-lang';

  var TEXT = {
    en: {
      open: 'Chat with us on WhatsApp',
      title: 'Chat with My Grand Labour',
      subtitle: 'A few questions, then we continue on WhatsApp',
      close: 'Close chat',
      hello: 'Namaste! I can connect you with our team on WhatsApp. What are you looking for?',
      who: { worker: 'I’m looking for work', employer: 'I’m hiring workers', other: 'Something else' },
      name: 'What’s your name?',
      trade: 'What work do you do?',
      tradeOther: 'Which work?',
      need: 'Which workers do you need, and how many?',
      needHint: 'e.g. 5 masons, 2 helpers',
      question: 'How can we help?',
      cityWorker: 'Which city or area are you in?',
      cityEmployer: 'Which city or area is the work in?',
      cityOther: 'Which city or area are you in?',
      cityHint: 'e.g. Whitefield, Bengaluru',
      send: 'Send',
      done: function (name) {
        return 'Thanks, ' + name + '! Press the button to send this on WhatsApp. Our team will reply there.';
      },
      whatsapp: 'Continue on WhatsApp',
      restart: 'Start again',
      tooShort: 'Please type an answer.',
      trades: ['Mason', 'Electrician', 'Plumber', 'Welder', 'Carpenter', 'Painter', 'Driver',
        'Housekeeping', 'Helper / labourer', 'Other'],
      message: {
        worker: function (a) {
          return 'Hello MGL! My name is ' + a.name + '. I’m looking for work as a ' + a.work + ' in ' + a.city + '.';
        },
        employer: function (a) {
          return 'Hello MGL! My name is ' + a.name + '. I’m hiring workers in ' + a.city + ': ' + a.work + '.';
        },
        other: function (a) {
          return 'Hello MGL! My name is ' + a.name + ', from ' + a.city + '. ' + a.work;
        },
        job: 'About this job: ',
        footer: '(Sent from the chat on mygrandlabour.com)',
      },
    },
    hi: {
      open: 'WhatsApp पर हमसे बात करें',
      title: 'My Grand Labour से बात करें',
      subtitle: 'कुछ सवाल, फिर बात WhatsApp पर',
      close: 'चैट बंद करें',
      hello: 'नमस्ते! मैं आपको WhatsApp पर हमारी टीम से जोड़ सकता हूँ। आप क्या ढूँढ रहे हैं?',
      who: { worker: 'मुझे काम चाहिए', employer: 'मुझे कामगार चाहिए', other: 'कुछ और' },
      name: 'आपका नाम क्या है?',
      trade: 'आप कौन-सा काम करते हैं?',
      tradeOther: 'कौन-सा काम?',
      need: 'आपको कौन-से कामगार चाहिए, और कितने?',
      needHint: 'जैसे: 5 राजमिस्त्री, 2 हेल्पर',
      question: 'हम आपकी कैसे मदद कर सकते हैं?',
      cityWorker: 'आप किस शहर या इलाके में हैं?',
      cityEmployer: 'काम किस शहर या इलाके में है?',
      cityOther: 'आप किस शहर या इलाके में हैं?',
      cityHint: 'जैसे: व्हाइटफ़ील्ड, बेंगलुरु',
      send: 'भेजें',
      done: function (name) {
        return 'धन्यवाद, ' + name + '! यह संदेश WhatsApp पर भेजने के लिए नीचे का बटन दबाएँ। हमारी टीम वहीं जवाब देगी।';
      },
      whatsapp: 'WhatsApp पर आगे बढ़ें',
      restart: 'फिर से शुरू करें',
      tooShort: 'कृपया जवाब लिखें।',
      trades: ['राजमिस्त्री', 'इलेक्ट्रीशियन', 'प्लंबर', 'वेल्डर', 'बढ़ई', 'पेंटर', 'ड्राइवर',
        'हाउसकीपिंग', 'हेल्पर / मज़दूर', 'अन्य'],
      message: {
        worker: function (a) {
          return 'नमस्ते MGL! मेरा नाम ' + a.name + ' है। मुझे ' + a.city + ' में ' + a.work + ' का काम चाहिए।';
        },
        employer: function (a) {
          return 'नमस्ते MGL! मेरा नाम ' + a.name + ' है। मुझे ' + a.city + ' में कामगार चाहिए: ' + a.work + '।';
        },
        other: function (a) {
          return 'नमस्ते MGL! मेरा नाम ' + a.name + ' है, मैं ' + a.city + ' से हूँ। ' + a.work;
        },
        job: 'इस नौकरी के बारे में: ',
        footer: '(mygrandlabour.com की चैट से भेजा गया)',
      },
    },
  };

  // The home page and the public job pages; not sign-in or the portals.
  function shownOn(path) {
    return /^\/(jobs(\/[^/]+)?\/?)?$/.test(path) || path === '/home.html';
  }

  function jobLink(path) {
    var m = /^\/jobs\/([^/]+)\/?$/.exec(path);
    return m ? location.origin + '/jobs/' + m[1] : null;
  }

  /** The pre-filled WhatsApp link for these answers (exported for tests). */
  function whatsappUrl(lang, a, path) {
    var t = TEXT[lang].message;
    var lines = [t[a.who](a)];
    var job = a.who === 'worker' ? jobLink(path || '') : null;
    if (job) lines.push(t.job + job);
    lines.push('', t.footer);
    return 'https://wa.me/' + NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function savedLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'hi') return saved;
    } catch { /* storage blocked */ }
    return /^hi\b/i.test(navigator.language || '') ? 'hi' : 'en';
  }

  var CSS =
    '#mgl-chat-button{position:fixed;right:16px;bottom:16px;z-index:39;display:flex;align-items:center;gap:8px;' +
    'padding:12px 18px 12px 14px;border:0;border-radius:999px;background:#0B6E4F;color:#fff;cursor:pointer;' +
    'font:600 15px/1.2 Inter,system-ui,sans-serif;box-shadow:0 6px 20px rgba(5,37,78,.25)}' +
    '#mgl-chat-button:hover{background:#095c42}' +
    '#mgl-chat-button:focus-visible,#mgl-chat button:focus-visible,#mgl-chat a:focus-visible,#mgl-chat input:focus-visible' +
    '{outline:3px solid #05479D;outline-offset:2px}' +
    '#mgl-chat-button svg{width:22px;height:22px;flex:none}' +
    '#mgl-chat{position:fixed;right:16px;bottom:80px;z-index:39;width:360px;max-width:calc(100vw - 32px);' +
    'max-height:min(560px,calc(100vh - 112px));display:flex;flex-direction:column;box-sizing:border-box;' +
    'background:#fff;color:#05254E;border:1px solid #dfe5ee;border-radius:16px;overflow:hidden;' +
    'box-shadow:0 12px 40px rgba(5,37,78,.25);font:400 15px/1.45 Inter,system-ui,sans-serif}' +
    '#mgl-chat[hidden],#mgl-chat-button[hidden]{display:none}' +
    '#mgl-chat .mc-head{display:flex;align-items:flex-start;gap:8px;padding:14px 14px 12px 16px;background:#0B6E4F;color:#fff}' +
    '#mgl-chat .mc-head h2{margin:0;font-size:16px;font-weight:700;line-height:1.3}' +
    '#mgl-chat .mc-head p{margin:2px 0 0;font-size:13px;opacity:.9}' +
    '#mgl-chat .mc-head div{flex:1}' +
    '#mgl-chat .mc-x{border:0;background:transparent;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:0 4px}' +
    '#mgl-chat .mc-lang{display:flex;gap:6px;padding:8px 16px;border-bottom:1px solid #dfe5ee}' +
    '#mgl-chat .mc-lang button{border:1px solid #dfe5ee;background:#fff;color:#05254E;border-radius:999px;' +
    'padding:4px 12px;font:inherit;font-size:13px;cursor:pointer}' +
    '#mgl-chat .mc-lang button[aria-pressed="true"]{background:#05254E;border-color:#05254E;color:#fff}' +
    '#mgl-chat .mc-log{flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:8px}' +
    '#mgl-chat .mc-bot,#mgl-chat .mc-me{max-width:85%;padding:8px 12px;border-radius:14px;margin:0;white-space:pre-line}' +
    '#mgl-chat .mc-bot{align-self:flex-start;background:#F1F4F8;border-bottom-left-radius:4px}' +
    '#mgl-chat .mc-me{align-self:flex-end;background:#E7F4EE;border-bottom-right-radius:4px}' +
    '#mgl-chat .mc-foot{padding:12px 16px;border-top:1px solid #dfe5ee}' +
    '#mgl-chat .mc-choices{display:flex;flex-wrap:wrap;gap:8px}' +
    '#mgl-chat .mc-choices button{border:1px solid #0B6E4F;background:#fff;color:#0B6E4F;border-radius:999px;' +
    'padding:7px 14px;font:inherit;font-size:14px;font-weight:600;cursor:pointer}' +
    '#mgl-chat .mc-choices button:hover{background:#E7F4EE}' +
    '#mgl-chat form{display:flex;gap:8px}' +
    '#mgl-chat input{flex:1;min-width:0;border:1px solid #b9c4d3;border-radius:10px;padding:9px 12px;font:inherit;color:#05254E}' +
    '#mgl-chat form button{border:0;background:#05254E;color:#fff;border-radius:10px;padding:9px 14px;font:inherit;font-weight:600;cursor:pointer}' +
    '#mgl-chat .mc-error{margin:6px 0 0;color:#B42318;font-size:13px}' +
    '#mgl-chat .mc-wa{display:block;text-align:center;background:#0B6E4F;color:#fff;text-decoration:none;' +
    'border-radius:10px;padding:11px 14px;font-weight:700}' +
    '#mgl-chat .mc-restart{display:block;margin:10px auto 0;border:0;background:none;color:#05479D;' +
    'text-decoration:underline;font:inherit;font-size:13px;cursor:pointer}' +
    '@media (max-width:480px){#mgl-chat-button span{display:none}#mgl-chat-button{padding:14px}}';

  var ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.5A8.4 8.4 0 1 1 21 11.5z"/></svg>';

  var lang = savedLang();
  var state; // { step, who, name, work, city }
  var button, panel, log, foot, title, subtitle, closeBtn, langButtons;

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function say(text, mine) {
    log.appendChild(el('p', { class: mine ? 'mc-me' : 'mc-bot' }, text));
    log.scrollTop = log.scrollHeight;
  }

  // The answer area below the chat changes height with each step: keep the latest message in view.
  function showFoot() {
    foot.replaceChildren.apply(foot, arguments);
    log.scrollTop = log.scrollHeight;
  }

  function choices(options, onPick) {
    var row = el('div', { class: 'mc-choices' });
    options.forEach(function (o) {
      var b = el('button', { type: 'button' }, o.label);
      b.addEventListener('click', function () { onPick(o); });
      row.appendChild(b);
    });
    showFoot(row);
    row.firstChild.focus();
  }

  function ask(placeholder, maxLength, onAnswer) {
    var t = TEXT[lang];
    var form = el('form', { novalidate: '' });
    var input = el('input', {
      type: 'text', maxlength: String(maxLength), placeholder: placeholder || '',
      'aria-label': log.lastChild ? log.lastChild.textContent : '', autocomplete: 'off',
    });
    form.appendChild(input);
    form.appendChild(el('button', { type: 'submit' }, t.send));
    var error = el('p', { class: 'mc-error', role: 'alert' });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var value = input.value.replace(/\s+/g, ' ').trim();
      if (!value) {
        error.textContent = t.tooShort;
        if (!error.parentNode) foot.appendChild(error);
        input.focus();
        return;
      }
      onAnswer(value);
    });
    showFoot(form);
    input.focus();
  }

  function start() {
    var t = TEXT[lang];
    state = {};
    log.replaceChildren();
    say(t.hello);
    choices(['worker', 'employer', 'other'].map(function (k) { return { key: k, label: t.who[k] }; }),
      function (o) {
        state.who = o.key;
        say(o.label, true);
        askName();
      });
  }

  function askName() {
    say(TEXT[lang].name);
    ask('', 60, function (v) { state.name = v; say(v, true); askWork(); });
  }

  function askWork() {
    var t = TEXT[lang];
    var save = function (v) { state.work = v; say(v, true); askCity(); };
    if (state.who === 'worker') {
      say(t.trade);
      var last = t.trades.length - 1;
      choices(t.trades.map(function (label, i) { return { label: label, other: i === last }; }), function (o) {
        say(o.label, true);
        if (!o.other) { state.work = o.label; askCity(); return; }
        say(t.tradeOther);
        ask('', 60, save);
      });
    } else if (state.who === 'employer') {
      say(t.need);
      ask(t.needHint, 200, save);
    } else {
      say(t.question);
      ask('', 300, save);
    }
  }

  function askCity() {
    var t = TEXT[lang];
    say(state.who === 'employer' ? t.cityEmployer : state.who === 'worker' ? t.cityWorker : t.cityOther);
    ask(t.cityHint, 80, function (v) { state.city = v; say(v, true); finish(); });
  }

  function finish() {
    var t = TEXT[lang];
    say(t.done(state.name));
    var link = el('a', {
      class: 'mc-wa', href: whatsappUrl(lang, state, location.pathname), target: '_blank', rel: 'noopener',
    }, t.whatsapp);
    var again = el('button', { type: 'button', class: 'mc-restart' }, t.restart);
    again.addEventListener('click', start);
    showFoot(link, again);
    link.focus();
  }

  function setLang(next) {
    lang = next;
    try { localStorage.setItem(LANG_KEY, next); } catch { /* storage blocked */ }
    var t = TEXT[lang];
    button.setAttribute('aria-label', t.open);
    button.querySelector('span').textContent = t.open;
    title.textContent = t.title;
    subtitle.textContent = t.subtitle;
    closeBtn.setAttribute('aria-label', t.close);
    langButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.value === lang)); });
    panel.setAttribute('lang', lang);
    // Switching language mid-chat starts again in the new language.
    if (state) start();
  }

  function open() {
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    if (!state) start();
    else (foot.querySelector('input, button, a') || closeBtn).focus();
  }

  function close() {
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.focus();
  }

  function build() {
    document.head.appendChild(el('style', { id: 'mgl-chat-style' }, CSS));
    button = el('button', { type: 'button', id: 'mgl-chat-button', 'aria-expanded': 'false', 'aria-controls': 'mgl-chat' });
    button.innerHTML = ICON;
    button.appendChild(el('span'));
    button.addEventListener('click', function () { if (panel.hidden) open(); else close(); });

    panel = el('div', { id: 'mgl-chat', role: 'dialog', 'aria-labelledby': 'mgl-chat-title' });
    panel.hidden = true;
    var head = el('div', { class: 'mc-head' });
    var heading = el('div');
    title = el('h2', { id: 'mgl-chat-title' });
    subtitle = el('p');
    heading.appendChild(title);
    heading.appendChild(subtitle);
    closeBtn = el('button', { type: 'button', class: 'mc-x' }, '×');
    closeBtn.addEventListener('click', close);
    head.appendChild(heading);
    head.appendChild(closeBtn);

    var langRow = el('div', { class: 'mc-lang', role: 'group', 'aria-label': 'Language / भाषा' });
    langButtons = [['en', 'English'], ['hi', 'हिन्दी']].map(function (pair) {
      var b = el('button', { type: 'button', lang: pair[0] }, pair[1]);
      b.value = pair[0];
      b.addEventListener('click', function () { if (lang !== pair[0]) setLang(pair[0]); });
      langRow.appendChild(b);
      return b;
    });

    log = el('div', { class: 'mc-log', 'aria-live': 'polite' });
    foot = el('div', { class: 'mc-foot' });
    panel.appendChild(head);
    panel.appendChild(langRow);
    panel.appendChild(log);
    panel.appendChild(foot);
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    document.body.appendChild(panel);
    document.body.appendChild(button);
    setLang(lang); // the conversation itself starts when the chat is first opened
  }

  window.mglChat = {
    /** Shows or hides the chat for this path (the React app calls this on each route). */
    route: function (path) {
      var show = shownOn(path);
      if (show && !button) build();
      if (!button) return;
      button.hidden = !show;
      if (!show) panel.hidden = true;
      button.setAttribute('aria-expanded', String(!panel.hidden));
    },
    whatsappUrl: whatsappUrl,
  };

  function init() { window.mglChat.route(location.pathname); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
