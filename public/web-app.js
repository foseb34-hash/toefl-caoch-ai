'use strict';

let page = 'dashboard';
let mode = 'Reading';
let idx = 0;
let recorder = null;
let audioChunks = [];
let lastAudio = null;
let interviewQuestions = [];
let interviewStep = 0;
let readingClozeState = null;
let writingFillState = null;
let sentenceState = null;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const rand = (array) => array[Math.floor(Math.random() * array.length)];
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[character]);

const titles = {
  dashboard: 'Tableau de bord',
  courses: 'Cours',
  training: 'Entraînement ciblé',
  mock: 'Tests complets',
  progress: 'Progression',
  settings: 'Paramètres'
};

function state() {
  const fallback = {
    attempts: 0,
    correct: 0,
    scores: { Reading: 0, Listening: 0, Writing: 0, Speaking: 0 }
  };

  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem('coachV63') || '{}') };
  } catch {
    return fallback;
  }
}

function put(value) {
  localStorage.setItem('coachV63', JSON.stringify(value));
}

function bump(ok, score = null) {
  const progress = state();
  progress.attempts += 1;
  if (ok) progress.correct += 1;
  if (score !== null) progress.scores[mode] = Math.round(score);
  put(progress);
}

function layout(content) {
  const view = $('#view');
  if (!view) throw new Error('La zone #view est introuvable.');
  view.innerHTML = `<div class="viewgrid">${content}</div>`;
}

function navigateTo(target) {
  page = Object.hasOwn(titles, target) ? target : 'dashboard';

  $$('nav button[data-page]').forEach((button) => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  if ($('#title')) $('#title').textContent = titles[page];

  try {
    switch (page) {
      case 'courses':
        renderCourses();
        break;
      case 'training':
        renderTraining();
        break;
      case 'mock':
        renderMockTests();
        break;
      case 'progress':
        renderProgress();
        break;
      case 'settings':
        renderSettings();
        break;
      default:
        renderDashboard();
    }
  } catch (error) {
    console.error(`Erreur de rendu dans ${page}:`, error);
    layout(`
      <div class="card span12">
        <div class="warning">
          <h3>Impossible d’ouvrir ${esc(titles[page])}</h3>
          <p>${esc(error?.message || String(error))}</p>
          <p class="meta">Vérifie que data.js, curriculum.js et mock-data.js sont chargés avant web-app.js.</p>
        </div>
      </div>
    `);
  }
}

function go(target) {
  navigateTo(target);
}

function renderDashboard() {
  const progress = state();
  const accuracy = progress.attempts
    ? Math.round((progress.correct / progress.attempts) * 100)
    : 0;

  layout(`
    <div class="card hero span8">
      <small>FORMAT TOEFL 2026</small>
      <h2>Progresse section par section avec des exercices analysés.</h2>
      <p>Reading, Listening, Writing et Speaking avec correction, explication et suivi local.</p>
      <button class="primary" type="button" onclick="go('training')">Commencer un entraînement</button>
    </div>
    <div class="card span4 metric">
      <small>EXERCICES TERMINÉS</small>
      <b>${progress.attempts}</b>
      <p>${accuracy}% de réussite objective</p>
    </div>
    ${Object.entries(progress.scores).map(([section, score]) => `
      <div class="card span4 metric">
        <small>${section.toUpperCase()}</small>
        <b>${score || '—'}${score ? '<small>/30</small>' : ''}</b>
        <div class="bar"><i style="width:${(score / 30) * 100}%"></i></div>
      </div>
    `).join('')}
    <div class="card span8">
      <h3>Parcours conseillé</h3>
      <p>Travaille une sous-section, consulte l’analyse, puis utilise « Nouvel exercice ». Lance une simulation après plusieurs séances ciblées.</p>
    </div>
  `);
}

function renderCourses() {
  const modules = globalThis.CURRICULUM || [];
  layout(`
    <div class="card span12">
      <h2>Parcours TOEFL 2026</h2>
      <p>Sélectionne un module puis accède directement à l’entraînement correspondant.</p>
    </div>
    ${modules.map((module) => `
      <article class="card span4">
        <small>${esc(module.section)} · ${esc(module.minutes)} MIN</small>
        <h3>${esc(module.title)}</h3>
        <p>${esc(module.desc)}</p>
        <button class="primary" type="button" onclick="openCourse('${esc(module.id)}')">Ouvrir</button>
      </article>
    `).join('') || '<div class="card span12 warning">Aucun cours chargé.</div>'}
  `);
}

function openCourse(id) {
  const module = (globalThis.CURRICULUM || []).find((item) => item.id === id);
  if (!module) return;

  layout(`
    <div class="card span12">
      <button class="secondary" type="button" onclick="renderCourses()">← Parcours</button>
      <h2>${esc(module.title)}</h2>
      <p>${esc(module.desc)}</p>
      ${(module.lessons || []).map((lesson, index) => `
        <article class="lesson">
          <small>ÉTAPE ${index + 1}</small>
          <h3>${esc(lesson[0])}</h3>
          <p>${esc(lesson[1])}</p>
        </article>
      `).join('')}
      <button class="primary" type="button" onclick="mode='${esc(module.section)}';idx=0;go('training')">S’entraîner maintenant</button>
    </div>
  `);
}

function tabs() {
  return `
    <div class="tabs" role="tablist" aria-label="Sections TOEFL">
      ${['Reading', 'Listening', 'Writing', 'Speaking'].map((section) => `
        <button
          type="button"
          class="${mode === section ? 'active' : ''}"
          onclick="mode='${section}';idx=0;renderTraining()"
        >${section}</button>
      `).join('')}
    </div>
  `;
}

function subsectionLabel() {
  if (mode === 'Reading') {
    return ['Complete the Words', 'Read in Daily Life', 'Read an Academic Passage'][idx % 3];
  }
  if (mode === 'Listening') {
    return ['Choose a Response', 'Conversation', 'Announcement', 'Academic Talk'][idx % 4];
  }
  if (mode === 'Writing') {
    return ['Fill the Words', 'Make an Appropriate Sentence', 'Write an Email', 'Academic Discussion'][idx % 4];
  }
  return ['Listen and Repeat', 'Take an Interview'][idx % 2];
}

function renderTraining() {
  if (!globalThis.APP_DATA) {
    throw new Error('APP_DATA est absent. Vérifie le chargement de public/data.js.');
  }

  let body = '';
  if (mode === 'Reading') body = renderReadingExercise();
  if (mode === 'Listening') body = renderListeningExercise();
  if (mode === 'Writing') body = renderWritingExercise();
  if (mode === 'Speaking') body = renderSpeakingExercise();

  layout(`
    <div class="card span12">
      ${tabs()}
      <div class="resultline">
        <span class="meta">${subsectionLabel()} · EXERCICE ${(idx % 40) + 1}/40</span>
        <button class="secondary" type="button" onclick="idx+=1;renderTraining()">Nouvel exercice →</button>
      </div>
      ${body}
      <div id="analysis" aria-live="polite"></div>
    </div>
  `);
}

function renderReadingExercise() {
  const type = idx % 3;

  if (type === 0) {
    const bank = APP_DATA.readingCloze || [];
    const exercise = bank[idx % bank.length];
    if (!exercise) throw new Error('Banque Reading Complete the Words vide.');
    readingClozeState = exercise;

    let text = esc(exercise.text);
    exercise.blanks.forEach((blank, blankIndex) => {
      const field = `
        <span class="cloze-word">
          <span>${esc(blank.prefix)}</span>
          <input
            class="cloze-input"
            id="reading-cloze-${blankIndex}"
            maxlength="${blank.missing.length}"
            size="${Math.max(1, blank.missing.length)}"
            aria-label="${blank.missing.length} lettres manquantes"
          >
          <span>${esc(blank.suffix || '')}</span>
          <small>${blank.missing.length} lettres</small>
        </span>
      `;
      text = text.replace(`{{${blankIndex}}}`, field);
    });

    return `
      <small>READING → COMPLETE THE WORDS</small>
      <h2>${esc(exercise.title)}</h2>
      <p class="meta">Complète uniquement les lettres manquantes.</p>
      <div class="lesson cloze-text">${text}</div>
      <button class="primary" type="button" onclick="checkReadingCloze()">Corriger et voir l’analyse</button>
    `;
  }

  if (type === 1) {
    const bank = APP_DATA.readingDaily || [];
    const exercise = bank[idx % bank.length];
    if (!exercise) throw new Error('Banque Read in Daily Life vide.');

    return `
      <small>READING → ${esc((exercise.type || 'DAILY LIFE').toUpperCase())}</small>
      <h2>${esc(exercise.title)}</h2>
      <div class="grid2">
        <article class="lesson">
          <h3>${esc(exercise.heading || exercise.title)}</h3>
          <p>${esc(exercise.text)}</p>
        </article>
        <div>${qhtml(exercise.question, 'reading-daily')}</div>
      </div>
    `;
  }

  const bank = APP_DATA.reading || [];
  const exercise = bank[idx % bank.length];
  if (!exercise) throw new Error('Banque Read an Academic Passage vide.');

  return `
    <small>READING → ACADEMIC PASSAGE</small>
    <h2>${esc(exercise.title)}</h2>
    <div class="lesson">${esc(exercise.text)}</div>
    ${qhtml(exercise.questions[0], 'reading-academic')}
  `;
}

function checkReadingCloze() {
  const exercise = readingClozeState;
  if (!exercise) return;

  let correct = 0;
  const rows = [];

  exercise.blanks.forEach((blank, index) => {
    const input = $(`#reading-cloze-${index}`);
    const given = input.value.trim().toLowerCase();
    const ok = given === blank.missing.toLowerCase();
    if (ok) correct += 1;
    input.disabled = true;
    input.style.borderColor = ok ? '#13866f' : '#c4473a';
    rows.push(`
      <li>
        <b>${esc(blank.answer || `${blank.prefix}${blank.missing}${blank.suffix || ''}`)}</b> :
        ${ok ? 'correct' : `attendu « ${esc(blank.missing)} »`}.
        ${esc(blank.explanation || '')}
      </li>
    `);
  });

  const score = Math.round((correct / exercise.blanks.length) * 30);
  bump(score >= 20, score);
  $('#analysis').innerHTML = `
    <div class="${score >= 20 ? 'feedback' : 'warning'}">
      <h3>${correct}/${exercise.blanks.length} correct · ${score}/30 estimé</h3>
      <ul>${rows.join('')}</ul>
      <h4>Comment améliorer</h4>
      <p>Utilise le sens, la catégorie grammaticale, les lettres visibles et le nombre de caractères attendus.</p>
    </div>
  `;
}

function speak(text, rate = 0.95) {
  if (!('speechSynthesis' in window)) {
    alert('La synthèse vocale n’est pas disponible dans ce navigateur.');
    return;
  }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = rate;
  const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith('en'));
  if (voices.length) utterance.voice = voices[Math.floor(Math.random() * voices.length)];
  speechSynthesis.speak(utterance);
}

function renderListeningExercise() {
  const type = idx % 4;

  if (type === 0) {
    const bank = APP_DATA.listening?.short || [];
    const exercise = bank[idx % bank.length];
    if (!exercise) throw new Error('Banque Listen and Choose a Response vide.');

    return `
      <small>LISTENING → CHOOSE A RESPONSE</small>
      <h2>Écoute puis choisis la réponse naturelle.</h2>
      <div class="audio">
        <button class="primary" type="button" onclick='speak(${JSON.stringify(exercise[0])})'>▶ Écouter</button>
      </div>
      ${qhtml(['Choose the best response.', exercise[1], exercise[2], exercise[3]], 'listening-short')}
    `;
  }

  const keys = ['conversations', 'announcements', 'talks'];
  const key = keys[type - 1];
  const bank = APP_DATA.listening?.[key] || [];
  const exercise = bank[idx % bank.length];
  if (!exercise) throw new Error(`Banque Listening ${key} vide.`);

  const audioText = exercise.script
    ? exercise.script.map((line) => `${line[0]}: ${line[1]}`).join(' ')
    : exercise.text;

  return `
    <small>LISTENING → ${subsectionLabel().toUpperCase()}</small>
    <h2>${esc(exercise.title)}</h2>
    <div class="audio">
      <button class="primary" type="button" onclick='speak(${JSON.stringify(audioText)},0.92)'>▶ Écouter l’audio</button>
    </div>
    ${qhtml(exercise.questions[0], `listening-${key}`)}
  `;
}

function qhtml(question, name = 'answer') {
  const payload = encodeURIComponent(JSON.stringify({
    prompt: question[0],
    choices: question[1],
    correct: question[2],
    details: question[3] || null,
    section: mode
  }));

  return `
    <h3>${esc(question[0])}</h3>
    ${question[1].map((choice, index) => `
      <label class="choice">
        <input type="radio" name="${esc(name)}" value="${index}">
        ${esc(choice)}
      </label>
    `).join('')}
    <button class="primary" type="button" onclick="gradeChoice('${payload}','${esc(name)}')">Corriger et voir l’analyse</button>
  `;
}

function gradeChoice(payload, name) {
  const selected = $(`input[name="${name}"]:checked`);
  const box = $('#analysis');

  if (!selected) {
    box.innerHTML = '<div class="warning">Choisis une réponse avant de corriger.</div>';
    return;
  }

  const item = JSON.parse(decodeURIComponent(payload));
  const selectedIndex = Number(selected.value);
  const ok = selectedIndex === item.correct;
  const details = item.details || {};

  $$(`input[name="${name}"]`).forEach((input) => {
    input.disabled = true;
    const label = input.closest('label');
    if (Number(input.value) === item.correct) {
      label.style.border = '2px solid #13866f';
      label.style.background = '#eef8f7';
    } else if (input.checked) {
      label.style.border = '2px solid #c4473a';
      label.style.background = '#fff1ef';
    }
  });

  bump(ok);

  const chosen = item.choices[selectedIndex];
  const correct = item.choices[item.correct];
  const explanation = details.explanation || `« ${correct} » répond directement à la question.`;
  const advice = details.advice || (
    item.section === 'Listening'
      ? 'Repère l’intention, l’idée principale, le changement et la prochaine action. Élimine les choix qui répètent seulement un mot entendu.'
      : 'Retourne à la preuve précise dans le texte et élimine les choix trop généraux ou non justifiés.'
  );

  box.innerHTML = `
    <div class="${ok ? 'feedback' : 'warning'}">
      <h3>${ok ? 'Bonne réponse' : 'Réponse incorrecte'}</h3>
      <p><b>Bonne réponse :</b> ${esc(correct)}</p>
      <h4>Compétence évaluée</h4>
      <p>${esc(details.skill || 'Compréhension précise')}</p>
      <h4>Pourquoi cette réponse est correcte</h4>
      <p>${esc(explanation)}</p>
      <h4>Analyse de ton choix</h4>
      <p>${ok ? 'Ton choix répond exactement à la consigne.' : `Tu as choisi « ${esc(chosen)} ». Ce choix ne répond pas exactement à la question.`}</p>
      <h4>Comment améliorer ton ${esc(item.section)}</h4>
      <p>${esc(advice)}</p>
    </div>
  `;
}

function renderWritingExercise() {
  const type = idx % 4;

  if (type === 0) {
    const bank = APP_DATA.writing?.fillWords || [];
    const exercise = bank[idx % bank.length];
    if (!exercise) throw new Error('Banque Writing Fill the Words vide.');
    writingFillState = exercise;

    let text = esc(exercise.text);
    exercise.blanks.forEach((blank, blankIndex) => {
      const boxes = Array.from({ length: blank.letterCount }, (_, letterIndex) => `
        <input
          class="letter-box"
          id="writing-fill-${blankIndex}-${letterIndex}"
          maxlength="1"
          inputmode="text"
          autocomplete="off"
          aria-label="Lettre ${letterIndex + 1} sur ${blank.letterCount}"
          oninput="moveLetter(this,${blankIndex},${letterIndex},${blank.letterCount})"
        >
      `).join('');

      text = text.replace(`{{${blankIndex}}}`, `
        <span class="fill-word">
          <span>${esc(blank.prefix)}</span>
          <span class="letter-count">${boxes}</span>
          <span>${esc(blank.suffix || '')}</span>
          <small>${blank.letterCount} lettres</small>
        </span>
      `);
    });

    return `
      <small>WRITING → FILL THE WORDS</small>
      <h2>Complete the missing letters</h2>
      <p class="meta">Chaque case correspond à une lettre.</p>
      <div class="lesson writing-fill-text">${text}</div>
      <button class="primary" type="button" onclick="checkWritingFill()">Corriger et voir l’analyse</button>
    `;
  }

  if (type === 1) {
    const bank = APP_DATA.writing?.build || [];
    const exercise = bank[idx % bank.length];
    if (!exercise) throw new Error('Banque Make an Appropriate Sentence vide.');

    sentenceState = {
      tiles: [...exercise.tiles].sort(() => Math.random() - 0.5),
      selected: [],
      answer: exercise.answer,
      prompt: exercise.prompt,
      starter: exercise.starter || '',
      analysis: exercise.analysis || {}
    };

    return `
      <small>WRITING → MAKE AN APPROPRIATE SENTENCE</small>
      <h2>Construis une réponse appropriée</h2>
      <div class="dialogue">
        <div class="speaker"><span class="avatar">A</span><p><b>${esc(exercise.prompt)}</b></p></div>
        <div class="speaker">
          <span class="avatar alt">B</span>
          <div class="sentence-area">
            <span>${esc(exercise.starter || '')}</span>
            <span id="sentenceSlots" class="slots">Clique sur les groupes de mots.</span>
          </div>
        </div>
      </div>
      <div class="wordbank">
        ${sentenceState.tiles.map((tile, tileIndex) => `
          <button type="button" class="secondary" data-tile="${tileIndex}" onclick="selectTile(${tileIndex})">${esc(tile)}</button>
        `).join('')}
      </div>
      <p>
        <button class="secondary" type="button" onclick="undoTile()">↶ Annuler</button>
        <button class="secondary" type="button" onclick="resetTiles()">Réinitialiser</button>
        <button class="primary" type="button" onclick="checkBuiltSentence()">Corriger et voir l’analyse</button>
      </p>
    `;
  }

  if (type === 2) {
    const bank = APP_DATA.writing?.emails || [];
    const exercise = bank[idx % bank.length];
    if (!exercise) throw new Error('Banque Write an Email vide.');

    return `
      <small>WRITING → WRITE AN EMAIL</small>
      <h2>To: ${esc(exercise.to)}</h2>
      <p class="prompt">${esc(exercise.context)}</p>
      <ul>${exercise.tasks.map((task) => `<li>${esc(task)}</li>`).join('')}</ul>
      <textarea id="response" placeholder="Write your email in English..."></textarea>
      <p><button class="primary" type="button" onclick="analyzeText('email')">✦ Analyser avec l’IA</button></p>
    `;
  }

  const bank = APP_DATA.writing?.discussions || [];
  const exercise = bank[idx % bank.length];
  if (!exercise) throw new Error('Banque Academic Discussion vide.');
  const prompt = typeof exercise === 'string' ? exercise : exercise.prompt;

  return `
    <small>WRITING → ACADEMIC DISCUSSION</small>
    <h2>${esc(prompt)}</h2>
    <p><b>Student A:</b> A common policy can make expectations clear.</p>
    <p><b>Student B:</b> Flexibility may be more equitable.</p>
    <textarea id="response" placeholder="Write your contribution in English..."></textarea>
    <p><button class="primary" type="button" onclick="analyzeText('discussion')">✦ Analyser avec l’IA</button></p>
  `;
}

function moveLetter(element, blankIndex, position, total) {
  element.value = element.value.replace(/[^a-z]/gi, '').slice(-1);
  if (element.value && position < total - 1) {
    $(`#writing-fill-${blankIndex}-${position + 1}`)?.focus();
  }
}

function checkWritingFill() {
  const exercise = writingFillState;
  if (!exercise) return;

  let correct = 0;
  const rows = [];

  exercise.blanks.forEach((blank, blankIndex) => {
    const inputs = Array.from({ length: blank.letterCount }, (_, letterIndex) =>
      $(`#writing-fill-${blankIndex}-${letterIndex}`)
    );
    const given = inputs.map((input) => input.value).join('').toLowerCase();
    const ok = given === blank.missing.toLowerCase();
    if (ok) correct += 1;

    inputs.forEach((input) => {
      input.disabled = true;
      input.style.borderColor = ok ? '#13866f' : '#c4473a';
    });

    rows.push(`
      <li>
        <b>${esc(blank.answer)}</b> :
        ${ok ? 'correct' : `${blank.letterCount} lettres attendues : « ${esc(blank.missing)} »`}.
        ${esc(blank.explanation || '')}
      </li>
    `);
  });

  const score = Math.round((correct / exercise.blanks.length) * 30);
  bump(score >= 20, score);
  $('#analysis').innerHTML = `
    <div class="${score >= 20 ? 'feedback' : 'warning'}">
      <h3>${correct}/${exercise.blanks.length} correct · ${score}/30 estimé</h3>
      <ul>${rows.join('')}</ul>
      <h4>Comment améliorer</h4>
      <p>Utilise le nombre de cases, la catégorie grammaticale, le sens et l’orthographe exacte.</p>
    </div>
  `;
}

function updateSentenceBuilder() {
  if (!sentenceState) return;
  const text = [
    sentenceState.starter,
    ...sentenceState.selected.map((tileIndex) => sentenceState.tiles[tileIndex])
  ].filter(Boolean).join(' ');

  $('#sentenceSlots').textContent = sentenceState.selected.length
    ? `${text}${text.endsWith('.') ? '' : '.'}`
    : 'Clique sur les groupes de mots.';

  $$('[data-tile]').forEach((button) => {
    button.disabled = sentenceState.selected.includes(Number(button.dataset.tile));
  });
}

function selectTile(tileIndex) {
  if (!sentenceState.selected.includes(tileIndex)) {
    sentenceState.selected.push(tileIndex);
    updateSentenceBuilder();
  }
}

function undoTile() {
  sentenceState?.selected.pop();
  updateSentenceBuilder();
}

function resetTiles() {
  if (!sentenceState) return;
  sentenceState.selected = [];
  updateSentenceBuilder();
  if ($('#analysis')) $('#analysis').innerHTML = '';
}

function normalizeText(value) {
  return String(value).toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
}

function checkBuiltSentence() {
  if (!sentenceState) return;
  const given = [
    sentenceState.starter,
    ...sentenceState.selected.map((tileIndex) => sentenceState.tiles[tileIndex])
  ].filter(Boolean).join(' ') + '.';

  const ok = normalizeText(given) === normalizeText(sentenceState.answer);
  const score = ok ? 30 : Math.round((sentenceState.selected.length / sentenceState.tiles.length) * 15);
  bump(ok, score);

  $('#analysis').innerHTML = `
    <div class="${ok ? 'feedback' : 'warning'}">
      <h3>${ok ? 'Phrase correcte' : 'Phrase à corriger'} · ${score}/30 estimé</h3>
      <p><b>Ta phrase :</b> ${esc(given)}</p>
      <p><b>Réponse attendue :</b> ${esc(sentenceState.answer)}</p>
      <h4>Structure évaluée</h4>
      <p>${esc(sentenceState.analysis.structure || 'Ordre des mots et cohérence grammaticale')}</p>
      <h4>Point de grammaire</h4>
      <p>${esc(sentenceState.analysis.focus || 'Construis le noyau sujet + verbe, puis ajoute les compléments et les subordonnées.')}</p>
    </div>
  `;
}

async function analyzeText(kind) {
  const text = $('#response')?.value.trim() || '';
  const box = $('#analysis');

  if (text.length < 40) {
    box.innerHTML = '<div class="warning">Développe davantage ta réponse.</div>';
    return;
  }

  box.innerHTML = '<div class="feedback">Analyse IA en cours…</div>';

  const prompt = `Évalue cette tâche TOEFL 2026 de type ${kind}. Les conseils doivent être en français et rewrite doit rester en anglais. Retourne uniquement un JSON valide avec score, strengths, improvements et rewrite. Réponse de l’élève : ${text}`;

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt })
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.error || 'Analyse indisponible.');

    const analysis = parseAIResponse(result.data?.response);
    if (!analysis) throw new Error('Le modèle n’a pas renvoyé un JSON lisible.');

    const score = Math.max(0, Math.min(30, Math.round(Number(analysis.score) || 0)));
    const strengths = Array.isArray(analysis.strengths) ? analysis.strengths : [];
    const improvements = Array.isArray(analysis.improvements) ? analysis.improvements : [];
    bump(score >= 20, score);

    box.innerHTML = `
      <div class="feedback">
        <h3>${score}/30 estimé</h3>
        <h4>Points forts</h4>
        <ul>${strengths.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        <h4>Priorités</h4>
        <ul>${improvements.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        ${analysis.rewrite ? `<h4>Exemple amélioré en anglais</h4><p>${esc(analysis.rewrite)}</p>` : ''}
      </div>
    `;
  } catch (error) {
    box.innerHTML = `<div class="warning"><b>Analyse indisponible</b><p>${esc(error.message)}</p></div>`;
  }
}

function parseAIResponse(raw) {
  if (raw && typeof raw === 'object') return raw;
  let text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();

  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object') return parsed;
    if (typeof parsed === 'string') text = parsed;
  } catch {
    // Tentative d’extraction ci-dessous.
  }

  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      return null;
    }
  }
  return null;
}

function renderSpeakingExercise() {
  if (idx % 2 === 0) {
    const bank = APP_DATA.speaking?.repeat || [];
    const item = bank[idx % bank.length];
    if (!item) throw new Error('Banque Listen and Repeat vide.');
    const text = typeof item === 'string' ? item : item.text;

    return `
      <small>SPEAKING → LISTEN AND REPEAT</small>
      <h2>Écoute puis répète exactement la phrase.</h2>
      <div class="audio"><button class="primary" type="button" onclick='speak(${JSON.stringify(text)})'>▶ Écouter</button></div>
      <button id="recBtn" class="primary" type="button" onclick="toggleRecording()">● Enregistrer</button>
      <audio id="player" controls></audio>
      <p><button class="secondary" type="button" onclick='analyzeSpeech(${JSON.stringify(text)})'>Transcrire et comparer</button></p>
    `;
  }

  const bank = APP_DATA.speaking?.interviews || [];
  const exercise = bank[idx % bank.length];
  if (!exercise) throw new Error('Banque Take an Interview vide.');
  interviewQuestions = exercise.questions;
  interviewStep = 0;

  return `
    <small>SPEAKING → TAKE AN INTERVIEW</small>
    <h2>${esc(exercise.topic)}</h2>
    <p id="interviewQuestion">${esc(exercise.questions[0])}</p>
    <div class="audio"><button class="primary" type="button" onclick="speak($('#interviewQuestion').textContent,0.92)">▶ Écouter la question</button></div>
    <button id="recBtn" class="primary" type="button" onclick="toggleRecording()">● Enregistrer</button>
    <audio id="player" controls></audio>
    <p>
      <button class="secondary" type="button" onclick="analyzeSpeech('Interview response')">Analyser cette réponse</button>
      <button class="secondary" type="button" onclick="nextInterview()">Question suivante →</button>
    </p>
  `;
}

async function toggleRecording() {
  if (recorder?.state === 'recording') {
    recorder.stop();
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (event) => audioChunks.push(event.data);
    recorder.onstop = () => {
      lastAudio = new Blob(audioChunks, { type: 'audio/webm' });
      $('#player').src = URL.createObjectURL(lastAudio);
      $('#recBtn').textContent = '● Réenregistrer';
      stream.getTracks().forEach((track) => track.stop());
    };
    recorder.start();
    $('#recBtn').textContent = '■ Arrêter';
  } catch (error) {
    $('#analysis').innerHTML = `<div class="warning">Microphone indisponible : ${esc(error.message)}</div>`;
  }
}

async function analyzeSpeech(target) {
  const box = $('#analysis');
  if (!lastAudio) {
    box.innerHTML = '<div class="warning">Enregistre d’abord une réponse.</div>';
    return;
  }

  box.innerHTML = '<div class="feedback">Transcription Whisper…</div>';

  try {
    const response = await fetch('/api/transcribe', {
      method: 'POST',
      headers: { 'content-type': 'audio/webm' },
      body: lastAudio
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.error || 'Transcription indisponible.');

    const transcription = result.text || '';
    const targetWords = new Set(normalizeText(target).split(' ').filter(Boolean));
    const responseWords = normalizeText(transcription).split(' ').filter(Boolean);
    const matches = responseWords.filter((word) => targetWords.has(word)).length;
    const score = target === 'Interview response'
      ? null
      : Math.round(Math.min(1, matches / Math.max(1, targetWords.size)) * 30);

    if (score !== null) bump(score >= 20, score);

    box.innerHTML = `
      <div class="feedback">
        <h3>Analyse Speaking</h3>
        <p><b>Transcription :</b> ${esc(transcription)}</p>
        ${score !== null ? `<p><b>Fidélité lexicale estimée :</b> ${score}/30</p>` : ''}
        <h4>Comment améliorer</h4>
        <p>${score === null
          ? 'Réponds avec PREP : point, raison, exemple, conclusion courte.'
          : 'Travaille les groupes de sens, les mots porteurs, le rythme et les consonnes finales.'}</p>
      </div>
    `;
  } catch (error) {
    box.innerHTML = `<div class="warning">${esc(error.message)}</div>`;
  }
}

function nextInterview() {
  if (!interviewQuestions.length) return;
  interviewStep = (interviewStep + 1) % interviewQuestions.length;
  $('#interviewQuestion').textContent = interviewQuestions[interviewStep];
  lastAudio = null;
  $('#player')?.removeAttribute('src');
  $('#analysis').innerHTML = '';
  speak(interviewQuestions[interviewStep], 0.92);
}

function renderMockTests() {
  const tests = globalThis.MOCKS || [];
  layout(`
    <div class="card span12">
      <h2>10 simulations complètes</h2>
      <p>Chaque simulation combine Reading, Listening, Writing et Speaking.</p>
    </div>
    ${tests.map((test) => `
      <div class="card span4">
        <small>SIMULATION ${String(test.id).padStart(2, '0')}</small>
        <h3>${esc(test.title)}</h3>
        <p class="topic">${esc(test.topic)}</p>
        <button class="primary" type="button" onclick="location.href='mock.html?id=${test.id}'">Commencer</button>
      </div>
    `).join('') || '<div class="card span12 warning">Aucune simulation chargée.</div>'}
  `);
}

function renderProgress() {
  const progress = state();
  layout(`
    <div class="card span12">
      <h2>Progression locale</h2>
      <p>${progress.attempts} exercices · ${progress.correct} réponses objectives correctes</p>
      ${Object.entries(progress.scores).map(([section, score]) => `
        <p>${section}: <b>${score}/30</b></p>
        <div class="bar"><i style="width:${(score / 30) * 100}%"></i></div>
      `).join('')}
      <p><button class="secondary" type="button" onclick="resetProgress()">Réinitialiser</button></p>
    </div>
  `);
}

function resetProgress() {
  if (confirm('Effacer la progression locale ?')) {
    localStorage.removeItem('coachV63');
    renderProgress();
  }
}

function renderSettings() {
  layout(`
    <div class="card span12">
      <h2>Cloudflare Workers AI</h2>
      <p>Whisper transcrit l’audio et le modèle d’analyse évalue les productions. Le texte et l’audio sont envoyés à Cloudflare pendant l’analyse.</p>
      <button class="primary" type="button" onclick="testAI()">Tester la connexion</button>
      <div id="analysis"></div>
    </div>
  `);
}

async function testAI() {
  const box = $('#analysis');
  try {
    const response = await fetch('/api/status');
    const result = await response.json();
    if (!response.ok || !result.online) throw new Error('API indisponible.');
    box.innerHTML = '<div class="feedback">IA Cloudflare disponible.</div>';
    if ($('#aiDot')) $('#aiDot').style.background = '#13866f';
    if ($('#aiStatus')) $('#aiStatus').textContent = 'IA connectée';
  } catch (error) {
    box.innerHTML = `<div class="warning">${esc(error.message)}</div>`;
  }
}

function initializeApp() {
  $$('nav button[data-page]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      navigateTo(button.dataset.page);
      document.body.classList.remove('menu-open');
    });
  });

  $('#menuToggle')?.addEventListener('click', () => {
    document.body.classList.toggle('menu-open');
  });

  document.addEventListener('click', (event) => {
    if (
      document.body.classList.contains('menu-open') &&
      !event.target.closest('aside') &&
      !event.target.closest('#menuToggle')
    ) {
      document.body.classList.remove('menu-open');
    }
  });

  navigateTo('dashboard');

  fetch('/api/status')
    .then((response) => response.ok ? response.json() : Promise.reject(new Error('API indisponible')))
    .then(() => {
      if ($('#aiDot')) $('#aiDot').style.background = '#11806d';
      if ($('#aiStatus')) $('#aiStatus').textContent = 'IA connectée';
    })
    .catch(() => {
      // L’entraînement objectif reste disponible sans IA.
    });
}

initializeApp();
