let page='dashboard',mode='Reading',idx=0,rec=null,chunks=[],lastAudio=null;const $=s=>document.querySelector(s),rand=a=>a[Math.floor(Math.random()*a.length)],esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const titles={dashboard:'Tableau de bord',courses:'Cours',training:'Entraînement ciblé',mock:'Tests complets',progress:'Progression',settings:'Paramètres'};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.page));function go(p){page=p;document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===p));$('#title').textContent=titles[p];render()}
function state(){return JSON.parse(localStorage.getItem('coachV5')||'{"sessions":0,"minutes":0,"attempts":0,"correct":0,"scores":{"Reading":0,"Listening":0,"Writing":0,"Speaking":0}}')}function put(s){localStorage.setItem('coachV5',JSON.stringify(s))}function layout(x){$('#view').innerHTML=`<div class="viewgrid">${x}</div>`}function tabs(){return `<div class="tabs">${['Reading','Listening','Writing','Speaking'].map(x=>`<button class="${mode===x?'active':''}" onclick="mode='${x}';idx=0;training()">${x}</button>`).join('')}</div>`}function bump(ok,score){let s=state();s.attempts++;if(ok)s.correct++;if(score!=null)s.scores[mode]=Math.round(score);put(s)}
function dashboard(){let s=state(),accuracy=s.attempts?Math.round(s.correct/s.attempts*100):0;layout(`<div class="card hero span8"><small>FORMAT TOEFL 2026</small><h2>Écoute, écris et parle dans des tâches proches du nouveau format.</h2><p>Phrases courtes, conversations, annonces, talks académiques, e-mails, construction de phrases, répétition et interview.</p><button class="primary" onclick="go('training')">Commencer</button></div><div class="card span4 metric"><small>EXERCICES</small><b>${s.attempts}</b><p>${accuracy}% de réussite objective</p></div>${Object.entries(s.scores).map(([k,v])=>`<div class="card span4 metric"><small>${k.toUpperCase()}</small><b>${v||'—'}${v?'<small>/30</small>':''}</b><div class="bar"><i style="width:${v/30*100}%"></i></div></div>`).join('')}<div class="card span8"><h3>Parcours conseillé</h3><p>Travaille une tâche à la fois, lis la correction, puis utilise « Nouvel exercice ». Lance une simulation complète après plusieurs séances ciblées.</p></div>`)}
function courses(){layout(`<div class="card span12"><h2>Parcours TOEFL 2026</h2><p>Chaque module contient une méthode directement applicable.</p></div>${CURRICULUM.map(m=>`<article class="card span4"><small>${m.section} · ${m.minutes} MIN</small><h3>${m.title}</h3><p>${m.desc}</p><button class="primary" onclick="openCourse('${m.id}')">Ouvrir</button></article>`).join('')}`)}function openCourse(id){let m=CURRICULUM.find(x=>x.id===id);layout(`<div class="card span12"><button class="secondary" onclick="courses()">← Parcours</button><h2>${m.title}</h2><p>${m.desc}</p>${m.lessons.map((x,i)=>`<article class="lesson"><small>ÉTAPE ${i+1}</small><h3>${x[0]}</h3><p>${x[1]}</p></article>`).join('')}<button class="primary" onclick="go('training');mode='${m.section}';training()">S'entraîner maintenant</button></div>`)}
function speak(text,rate=.95){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=rate;let vs=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en'));if(vs.length)u.voice=vs[Math.floor(Math.random()*vs.length)];speechSynthesis.speak(u)}
function qhtml(q,name='ans'){return `<h3>${q[0]}</h3>${q[1].map((x,i)=>`<label class="choice"><input type="radio" name="${name}" value="${i}"> ${x}</label>`).join('')}<button class="primary" onclick="gradeChoice(${q[2]},'${name}')">Corriger</button>`}function gradeChoice(a,name){let v=document.querySelector(`input[name=${name}]:checked`);if(!v)return;let ok=+v.value===a;bump(ok);$('#analysis').innerHTML=`<div class="${ok?'feedback':'warning'}"><b>${ok?'Bonne réponse':'Réponse incorrecte'}</b><p>Bonne réponse : ${a+1}. Analyse la fonction de la phrase et élimine les choix qui répètent seulement un mot entendu.</p></div>`}
function training(){let body='';if(mode==='Reading'){let x=APP_DATA.reading[idx%APP_DATA.reading.length],q=x.questions[0];body=`<small>READ AN ACADEMIC PASSAGE</small><h2>${x.title}</h2><div class="lesson">${x.text}</div>${qhtml(q)}`}
if(mode==='Listening'){let types=['short','conversation','announcement','talk'],type=types[idx%4];if(type==='short'){let x=rand(APP_DATA.listening.short);body=`<small>LISTEN AND CHOOSE A RESPONSE · 3–5 S</small><h2>Écoute puis choisis la réponse naturelle.</h2><div class="audio"><button class="primary" onclick='speak(${JSON.stringify(x[0])})'>▶ Écouter</button></div>${qhtml(['Choose the best response.',x[1],x[2]])}` }else{let key=type==='conversation'?'conversations':type==='announcement'?'announcements':'talks',x=rand(APP_DATA.listening[key]),text=x.script?x.script.map(y=>y[0]+': '+y[1]).join(' '):x.text;body=`<small>${type.toUpperCase()}</small><h2>${x.title}</h2><div class="audio"><button class="primary" onclick='speak(${JSON.stringify(text)},.92)'>▶ Écouter l'audio</button><p class="meta">Les questions apparaissent après l'écoute, comme entraînement.</p></div>${qhtml(x.questions[0])}`}}
if(mode==='Writing'){if(idx%3===0){let x=rand(APP_DATA.writing.build);body=`<small>BUILD A SENTENCE</small><h2>Remets les groupes dans le bon ordre.</h2><div class="wordbank">${x.parts.sort(()=>Math.random()-.5).map(p=>`<button class="secondary" onclick="addPart(this)">${p}</button>`).join('')}</div><p><input id="sentence" type="text" placeholder="Construct your sentence..."></p><button class="primary" onclick='checkSentence(${JSON.stringify(x.answer)})'>Corriger</button>`}else if(idx%3===1){let x=rand(APP_DATA.writing.emails);body=`<small>WRITE AN EMAIL</small><h2>To: ${x.to}</h2><p class="prompt">${x.context}</p><ul>${x.tasks.map(t=>`<li>${t}</li>`).join('')}</ul><textarea id="response" placeholder="Write your email in English..."></textarea><p><button class="primary" onclick="analyzeText('email')">✦ Analyser avec l'IA</button></p>`}else{let t=rand(APP_DATA.writing.discussions);body=`<small>ACADEMIC DISCUSSION</small><h2>${t}</h2><p><b>Student A:</b> A common policy can make expectations clear.</p><p><b>Student B:</b> Flexibility may be more equitable.</p><textarea id="response" placeholder="Write your contribution..."></textarea><p><button class="primary" onclick="analyzeText('discussion')">✦ Analyser avec l'IA</button></p>`}}
if(mode==='Speaking'){if(idx%2===0){let x=rand(APP_DATA.speaking.repeat);body=`<small>LISTEN AND REPEAT</small><h2>Écoute puis répète exactement la phrase.</h2><div class="audio"><button class="primary" onclick='speak(${JSON.stringify(x)})'>▶ Écouter</button></div><button id="recBtn" class="primary" onclick="toggleRec()">● Enregistrer</button> <audio id="player" controls></audio><p><button class="secondary" onclick='analyzeSpeech(${JSON.stringify(x)})'>Transcrire et comparer</button></p>`}else{let x=rand(APP_DATA.speaking.interviews);body=`<small>TAKE AN INTERVIEW · ${x.topic}</small><h2 id="iq">${x.questions[0]}</h2><div class="audio"><button class="primary" onclick="playInterview()">▶ Lire la question</button></div><button id="recBtn" class="primary" onclick="toggleRec()">● Enregistrer</button> <audio id="player" controls></audio><p><button class="secondary" onclick="analyzeSpeech('Interview response')">Analyser cette réponse</button></p><script type="application/json" id="interviewData">${JSON.stringify(x.questions)}</script>`}}
layout(`<div class="card span12">${tabs()}<div class="resultline"><span class="meta">VARIANTE ${idx+1}</span><button class="secondary" onclick="idx++;training()">Nouvel exercice →</button></div>${body}<div id="analysis"></div></div>`)}
function addPart(b){let i=$('#sentence');i.value+=(i.value?' ':'')+b.textContent;b.disabled=true}function norm(s){return s.toLowerCase().replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim()}function checkSentence(a){let ok=norm($('#sentence').value)===norm(a);bump(ok);$('#analysis').innerHTML=`<div class="${ok?'feedback':'warning'}"><b>${ok?'Phrase correcte':'À corriger'}</b><p>${a}</p></div>`}
async function analyzeText(kind) {
  const responseElement = document.querySelector("#response");
  const analysisElement = document.querySelector("#analysis");
  const text = responseElement?.value.trim() || "";

  if (text.length < 40) {
    analysisElement.innerHTML = `
      <div class="warning">
        Développe davantage ta réponse avant de demander une analyse.
      </div>
    `;
    return;
  }

  analysisElement.innerHTML = `
    <div class="feedback">Analyse IA en cours…</div>
  `;

  const prompt = `
Évalue cette production selon les critères du TOEFL 2026.

Type de tâche : ${kind}

Les conseils et explications doivent être en français.
L'exemple amélioré doit obligatoirement rester en anglais.

Retourne uniquement un objet JSON valide, sans bloc Markdown et sans texte
avant ou après le JSON :

{
  "score": 0,
  "strengths": ["point fort 1", "point fort 2"],
  "improvements": ["amélioration 1", "amélioration 2"],
  "rewrite": "Improved answer in English"
}

Le score doit être un nombre entier compris entre 0 et 30.

Production de l'élève :

${text}
  `;

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ prompt })
    });

    const result = await response.json();

    if (!result.ok) {
      throw new Error(result.error || "Analyse indisponible");
    }

    const analysis = parseAIResponse(result.data?.response);

    if (!analysis) {
      analysisElement.innerHTML = `
        <div class="warning">
          <b>Réponse IA illisible</b>
          <p>
            L’IA n’a pas renvoyé le format attendu. Relance l’analyse.
          </p>
        </div>
      `;
      return;
    }

    const score = Math.max(
      0,
      Math.min(30, Math.round(Number(analysis.score) || 0))
    );

    const strengths = Array.isArray(analysis.strengths)
      ? analysis.strengths
      : [];

    const improvements = Array.isArray(analysis.improvements)
      ? analysis.improvements
      : [];

    bump(score >= 20, score);

    analysisElement.innerHTML = `
      <div class="feedback">
        <h3>${score}/30 estimé</h3>

        <h4>Points forts</h4>
        ${
          strengths.length
            ? `<ul>
                ${strengths
                  .map(item => `<li>${esc(item)}</li>`)
                  .join("")}
               </ul>`
            : "<p>Aucun point fort détaillé par l’IA.</p>"
        }

        <h4>Priorités d’amélioration</h4>
        ${
          improvements.length
            ? `<ul>
                ${improvements
                  .map(item => `<li>${esc(item)}</li>`)
                  .join("")}
               </ul>`
            : "<p>Aucune priorité détaillée par l’IA.</p>"
        }

        ${
          analysis.rewrite
            ? `
              <h4>Exemple amélioré en anglais</h4>
              <p>${esc(analysis.rewrite)}</p>
            `
            : ""
        }
      </div>
    `;
  } catch (error) {
    analysisElement.innerHTML = `
      <div class="warning">
        <b>Analyse indisponible</b>
        <p>${esc(error.message)}</p>
      </div>
    `;
  }
}

function parseAIResponse(rawResponse) {
  if (rawResponse && typeof rawResponse === "object") {
    return rawResponse;
  }

  let text = String(rawResponse || "").trim();

  text = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
*   .trim();

  for (let attempt = *; attempt < 2; attempt++) {
    tr* {
      const parsed = JSON.parse*text);

      if (parsed && typeof*parsed === "object") {
        ret*rn parsed;
      }

      if (type*f parsed === "string") {
        t*xt = parsed;
        continue;
   *  }
    } catch {
      break;
   *}
  }

  const start = text.indexO*("{");
  const end = text.lastInde*Of("}");

  if (start >= 0 && end * start) {
    try {
      return J*ON.parse(text.slice(start, end + 1*);
    } catch {
      return null*
    }
  }

  return null;
}
async function toggleRec(){if(rec&&rec.state==='recording'){rec.stop();return}let stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];rec=new MediaRecorder(stream);rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=()=>{lastAudio=new Blob(chunks,{type:'audio/webm'});$('#player').src=URL.createObjectURL(lastAudio);$('#recBtn').textContent='● Réenregistrer';stream.getTracks().forEach(t=>t.stop())};rec.start();$('#recBtn').textContent='■ Arrêter'}
async function analyzeSpeech(target){if(!lastAudio)return $('#analysis').innerHTML='<div class="warning">Enregistre d’abord une réponse.</div>';$('#analysis').innerHTML='<div class="feedback">Transcription Whisper…</div>';let r=await fetch('/api/transcribe',{method:'POST',headers:{'content-type':'audio/webm'},body:lastAudio}).then(x=>x.json()).catch(e=>({ok:false,error:e.message}));if(!r.ok)return $('#analysis').innerHTML=`<div class="warning">${esc(r.error)}</div>`;let tr=r.text||'',tw=new Set(norm(target).split(' ')),rw=norm(tr).split(' '),match=rw.filter(w=>tw.has(w)).length,score=target==='Interview response'?null:Math.round(Math.min(1,match/Math.max(1,tw.size))*30);if(score!=null)bump(score>=20,score);$('#analysis').innerHTML=`<div class="feedback"><b>Transcription</b><p>${esc(tr)}</p>${score!=null?`<p>Fidélité lexicale estimée : <b>${score}/30</b>. Cette mesure ne remplace pas une évaluation phonétique.</p>`:'<p>Utilise maintenant le Coach IA pour une analyse plus détaillée du contenu.</p>'}</div>`}
function playInterview(){let q=$('#iq').textContent;speak(q,.92)}
function mock(){layout(`<div class="card span12"><h2>10 simulations complètes</h2><p>Chaque simulation possède un thème et un ensemble distincts. Durée d'entraînement : environ 90 minutes.</p></div>${MOCKS.map(t=>`<div class="card span4"><small>SIMULATION ${String(t.id).padStart(2,'0')}</small><h3>${t.title}</h3><p class="topic">${t.topic}</p><button class="primary" onclick="location.href='mock.html?id=${t.id}'">Commencer</button></div>`).join('')}`)}
function progress(){let s=state();layout(`<div class="card span12"><h2>Progression locale</h2><p>${s.attempts} exercices · ${s.correct} réponses objectives correctes</p>${Object.entries(s.scores).map(([k,v])=>`<p>${k}: <b>${v}/30</b></p><div class="bar"><i style="width:${v/30*100}%"></i></div>`).join('')}<p><button class="secondary" onclick="if(confirm('Effacer la progression ?')){localStorage.removeItem('coachV5');render()}">Réinitialiser</button></p></div>`)}
function settings(){layout(`<div class="card span12"><h2>Cloudflare Workers AI</h2><p>Whisper transcrit l'audio et Llama 3.1 analyse les productions. L'audio et le texte sont donc envoyés à Cloudflare pendant l'analyse. La progression reste dans ce navigateur.</p><button class="primary" onclick="testAI()">Tester la connexion</button><div id="analysis"></div></div>`)}async function testAI(){let r=await fetch('/api/status').then(x=>x.json()).catch(()=>null);$('#analysis').innerHTML=r?.online?'<div class="feedback">IA Cloudflare disponible.</div>':'<div class="warning">API indisponible. Vérifie le déploiement Worker.</div>';if(r?.online){$('#aiDot').style.background='#13866f';$('#aiStatus').textContent='IA connectée'}}
function render(){({dashboard,courses,training,mock,progress,settings})[page]()}render();
