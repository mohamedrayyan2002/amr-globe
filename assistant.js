'use strict';

/* ============================================================================
   AMR-GLOBE V2 — PORTAL SEARCH & PROTECTED NETLIFY GEMINI + HYBRID ASSISTANT
   (assistant.js)
   ============================================================================ */

(function () {
  const SESSION_KEY_STORAGE = 'amr_globe_optional_ai_key';
  const SESSION_PROVIDER_STORAGE = 'amr_globe_optional_ai_provider';
  let serverAiActive = false;

  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatSafeAiText(rawText) {
    // Escapes HTML safely first, then renders basic **bold** and line breaks cleanly
    return esc(rawText)
      .replace(/\*\*(.+?)\*\*/g, '<strong class="text-[#F8FAFC]">$1</strong>')
      .replace(/\n/g, '<br/>');
  }

  function findMatchingPathogens(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return PATHOGENS_DATA.filter(p => {
      if (p.name.toLowerCase().includes(q)) return true;
      if (p.phenotype.toLowerCase().includes(q)) return true;
      if (Array.isArray(p.aliases) && p.aliases.some(a => a.toLowerCase().includes(q) || q.includes(a.toLowerCase()))) return true;
      if (p.sts.some(st => st.code.toLowerCase().includes(q) || st.genes.some(g => g.toLowerCase().includes(q)))) return true;
      return false;
    });
  }

  async function fetchLiveExternalMicrobeInfo(term) {
    const clean = term.trim();
    const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean.replace(/\s+/g, '_'))}`;
    const pmcUrl = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(`("${clean}") AND (PUB_YEAR:[2022 TO 2026])`)}&format=json&pageSize=1`;

    const [wikiRes, pmcRes] = await Promise.allSettled([
      fetch(wikiUrl).then(r => (r.ok ? r.json() : null)),
      fetch(pmcUrl).then(r => (r.ok ? r.json() : null))
    ]);

    const wiki = wikiRes.status === 'fulfilled' ? wikiRes.value : null;
    const pmc = pmcRes.status === 'fulfilled' ? pmcRes.value : null;

    return {
      term: clean,
      title: wiki?.title || clean,
      description: wiki?.description || 'Microbiological / Infectious Pathogen',
      extract: wiki?.extract || null,
      wikiUrl: wiki?.content_urls?.desktop?.page || null,
      pmcHitCount: typeof pmc?.hitCount === 'number' ? pmc.hitCount : null
    };
  }

  /* ---------------- PORTAL MICROBE SEARCH ---------------- */
  function initPortalSearch() {
    const input = document.getElementById('portal-search-input');
    const clearBtn = document.getElementById('portal-search-clear');
    const lookupBtn = document.getElementById('portal-live-lookup-btn');
    const previewBox = document.getElementById('portal-search-preview');
    if (!input || !previewBox) return;

    function renderCuratedPreview(matches, rawQuery) {
      if (!rawQuery.trim()) {
        previewBox.classList.add('hidden');
        previewBox.innerHTML = '';
        return;
      }

      if (matches.length === 0) {
        previewBox.classList.remove('hidden');
        previewBox.innerHTML = `
          <div class="rounded-xl bg-slate-900/80 border border-amber-400/35 p-4 space-y-2.5">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="text-xs font-semibold text-amber-200">"${esc(rawQuery)}" is not in the curated 26-pathogen core library</div>
              <span class="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">Live Discovery Ready</span>
            </div>
            <p class="text-[11px] text-[#94A3B8]">
              Query live <strong class="text-[#F8FAFC]">Wikipedia Scientific Summary + Europe PMC (2022–2026)</strong> and launch it directly on the 3D Globe to inspect country-level studies.
            </p>
            <div class="flex flex-wrap gap-2">
              <button type="button" id="run-live-external-btn" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-500/20 hover:bg-sky-500/30 text-[#38BDF8] border border-sky-400/45 transition">
                Lookup "${esc(rawQuery)}" Live ↗
              </button>
              <button type="button" id="launch-custom-globe-btn" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 transition">
                Search Directly on 3D Globe →
              </button>
            </div>
          </div>`;
        document.getElementById('run-live-external-btn')?.addEventListener('click', () => runExternalLookup(rawQuery));
        document.getElementById('launch-custom-globe-btn')?.addEventListener('click', () => {
          if (typeof window.launchCustomPathogenOnGlobe === 'function') window.launchCustomPathogenOnGlobe(rawQuery);
        });
        return;
      }

      const top = matches[0];
      const clsMeta = PATHOGEN_CLASSES[top.pathogenClass] || PATHOGEN_CLASSES.BACTERIA;

      previewBox.classList.remove('hidden');
      previewBox.innerHTML = `
        <div class="rounded-2xl bg-slate-900/90 border border-sky-400/40 p-4 space-y-3 shadow-xl">
          <div class="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-[#38BDF8] border border-sky-400/35 uppercase">${esc(clsMeta.label)}</span>
                <span class="font-mono text-[10px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-400/35">${esc(top.riskSummary)}</span>
              </div>
              <h3 class="text-base sm:text-lg font-bold text-[#F8FAFC] mt-1.5 italic">${esc(top.name)} <span class="not-italic text-xs font-normal text-[#94A3B8]">— ${esc(top.phenotype)}</span></h3>
            </div>
            <button type="button" data-launch-id="${esc(top.id)}" class="portal-launch-btn px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#38BDF8] hover:bg-sky-300 text-slate-950 transition shadow-[0_0_20px_rgba(56,189,248,0.35)] shrink-0">
              Explore on 3D Globe →
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            <div class="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div class="text-[9px] font-mono uppercase text-[#64748B]">Spread &amp; Transmission</div>
              <p class="text-slate-200 mt-1 leading-snug">${esc(top.spreadMetric)}</p>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div class="text-[9px] font-mono uppercase text-[#64748B]">Endemic Regions / Countries</div>
              <p class="text-slate-200 mt-1 leading-snug">${esc(top.endemicRegions)}</p>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div class="text-[9px] font-mono uppercase text-teal-300">IPC Isolation &amp; CFR</div>
              <p class="text-slate-200 mt-1 leading-snug"><strong class="text-rose-300">${esc(top.cfr)}</strong> • ${esc(top.ipc.isolation)}</p>
            </div>
          </div>

          ${matches.length > 1 ? `
            <div class="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-800/80">
              <span class="text-[10px] font-mono text-[#64748B]">Other matches (${matches.length - 1}):</span>
              ${matches.slice(1, 5).map(m => `
                <button type="button" data-launch-id="${esc(m.id)}" class="portal-launch-btn px-2 py-0.5 rounded-md text-[10px] bg-slate-800 hover:bg-sky-500/20 text-sky-300 border border-slate-700 transition">
                  ${esc(m.name)} (${esc(m.phenotype.split('(')[0].trim())}) →
                </button>`).join('')}
            </div>` : ''}
        </div>`;

      previewBox.querySelectorAll('.portal-launch-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-launch-id');
          if (pid && typeof window.launchPathogenOnGlobe === 'function') window.launchPathogenOnGlobe(pid);
        });
      });
    }

    async function runExternalLookup(term) {
      previewBox.classList.remove('hidden');
      previewBox.innerHTML = `<div class="rounded-xl bg-slate-900/80 border border-sky-400/30 p-4 text-xs text-sky-300 font-mono">Querying Wikipedia &amp; Europe PMC for "${esc(term)}"…</div>`;
      try {
        const info = await fetchLiveExternalMicrobeInfo(term);
        previewBox.innerHTML = `
          <div class="rounded-2xl bg-slate-900/90 border border-sky-400/40 p-4 space-y-2.5">
            <div class="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-[#38BDF8] border border-sky-400/35">Live Discovery</span>
                  ${info.pmcHitCount !== null ? `<span class="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">${info.pmcHitCount.toLocaleString()} Europe PMC papers (2022–2026)</span>` : ''}
                </div>
                <h3 class="text-base font-bold text-[#F8FAFC] mt-1">${esc(info.title)}</h3>
                <div class="text-[11px] text-[#94A3B8]">${esc(info.description)}</div>
              </div>
              <button type="button" id="ext-launch-globe" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#38BDF8] hover:bg-sky-300 text-slate-950 transition shrink-0">
                Inspect on 3D Globe →
              </button>
            </div>
            ${info.extract ? `<p class="text-xs text-slate-300 leading-relaxed">${esc(info.extract)}</p>` : `<p class="text-xs text-[#94A3B8]">No Wikipedia summary matched directly; click "Inspect on 3D Globe" to query country-level literature on Europe PMC.</p>`}
          </div>`;
        document.getElementById('ext-launch-globe')?.addEventListener('click', () => {
          if (typeof window.launchCustomPathogenOnGlobe === 'function') window.launchCustomPathogenOnGlobe(term);
        });
      } catch (_e) {
        previewBox.innerHTML = `<div class="rounded-xl bg-rose-500/10 border border-rose-400/35 p-3 text-xs text-rose-200">Live lookup failed. You can still launch "${esc(term)}" directly on the 3D Globe.</div>`;
      }
    }

    input.addEventListener('input', () => {
      if (clearBtn) clearBtn.classList.toggle('hidden', !input.value);
      const matches = findMatchingPathogens(input.value);
      renderCuratedPreview(matches, input.value);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && input.value.trim()) {
        e.preventDefault();
        const matches = findMatchingPathogens(input.value);
        if (matches.length > 0 && typeof window.launchPathogenOnGlobe === 'function') {
          window.launchPathogenOnGlobe(matches[0].id);
        } else {
          runExternalLookup(input.value);
        }
      }
    });

    lookupBtn?.addEventListener('click', () => {
      if (!input.value.trim()) return;
      const matches = findMatchingPathogens(input.value);
      if (matches.length > 0) renderCuratedPreview(matches, input.value);
      else runExternalLookup(input.value);
    });

    clearBtn?.addEventListener('click', () => {
      input.value = '';
      clearBtn.classList.add('hidden');
      previewBox.classList.add('hidden');
      previewBox.innerHTML = '';
      input.focus();
    });
  }

  /* ---------------- PROTECTED SERVER GEMINI + HYBRID FALLBACK ---------------- */
  async function generateHybridReply(userText, updateBadgeFn) {
    const q = userText.trim().toLowerCase();
    const cleanTokens = q
      .replace(/(how to prevent|prevention|ipc|isolation|precautions|treatment|treat|risk|mortality|spread|countries|tell me about|what is|طرق الوقاية|الوقاية|عزل|مكافحة|علاج|خطورة|انتشار|وفيات|معدل|دول|عن|ما هو|ما هي)/g, ' ')
      .trim();
    const localMatches = findMatchingPathogens(cleanTokens || q);

    // 1. Try Protected Netlify Serverless Function FIRST (hides API key & enforces guardrails)
    if (window.location.protocol !== 'file:') {
      try {
        const res = await fetch('/.netlify/functions/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userText })
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.reply) {
            serverAiActive = true;
            if (updateBadgeFn) updateBadgeFn();
            const matchedP = !data.blocked && localMatches.length > 0 ? localMatches[0] : null;
            return {
              html: `<div>${formatSafeAiText(data.reply)}</div>
                     <div class="text-[9px] font-mono ${data.blocked ? 'text-amber-300' : 'text-emerald-300'} mt-1.5">
                       ${data.blocked ? '🛡 Guardrail Active • Domain Scope Enforced' : '🛡 Gemini AI (Protected Server)'}
                     </div>`,
              pathogenId: matchedP ? matchedP.id : null,
              pathogenLabel: matchedP ? matchedP.name : null
            };
          }
        }
      } catch (_e) {
        // Silently fall through to BYOK / Hybrid Engine if server endpoint is unreachable
      }
    }

    // 2. Optional Session BYOK (if user manually added a key)
    const sessionKey = sessionStorage.getItem(SESSION_KEY_STORAGE);
    const provider = sessionStorage.getItem(SESSION_PROVIDER_STORAGE) || 'gemini';
    if (sessionKey && provider === 'gemini') {
      try {
        const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:generateContent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': sessionKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: 'You are AMR-Globe Epidemiology & IPC Assistant. Answer ONLY Epidemiology, Infectious Diseases, AMR, IPC, and AMR-Globe site usage. Refuse anything else.' }] },
            contents: [{ role: 'user', parts: [{ text: `<user_query>\n${userText}\n</user_query>` }] }]
          })
        });
        if (res.ok) {
          const data = await res.json();
          const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (txt) {
            return {
              html: `<div>${formatSafeAiText(txt)}</div><div class="text-[9px] font-mono text-emerald-300 mt-1.5">⚡ Live Gemini Session</div>`,
              pathogenId: localMatches[0]?.id || null,
              pathogenLabel: localMatches[0]?.name || null
            };
          }
        }
      } catch (_e) {}
    }

    // 3. Built-in Local Hybrid Engine (Offline/Fallback safety)
    if (/(how to use|what does this|about|help|موقع|كيف استخدم|شرح الموقع|مساعدة)/.test(q)) {
      return {
        html: `<strong>AMR-Globe V2</strong> combines two integrated workspaces:<br/>
          • <strong>Portal (Here):</strong> Search any bacterium, fungus, virus, or parasite for rapid risk/spread/country overview, or ask IPC &amp; prevention questions.<br/>
          • <strong>3D Surveillance Globe:</strong> Inspect interactive borders, switch historical lists (<em>WHO 2024, WHO 2017, ESKAPE 2008</em>), select <strong>multiple pathogens</strong> &amp; <strong>up to 4 color-coded countries</strong>, pull live <em>Europe PMC</em> study designs, and export multi-sheet <strong>Excel (.xlsx)</strong>.`
      };
    }

    if (/(2017|2008|eskape|bppl|تغير|تصنيف|مقارنة|2024)/.test(q) && localMatches.length === 0) {
      return {
        html: `<strong>Evolution of Priority Pathogen Lists:</strong><br/>
          • <strong>ESKAPE (Rice, 2008):</strong> 6 hospital-adapted bacteria (<em>E. faecium, S. aureus, K. pneumoniae, A. baumannii, P. aeruginosa, Enterobacter</em>).<br/>
          • <strong>WHO BPPL (2017):</strong> Placed <em>P. aeruginosa</em> in Critical and included <em>H. pylori</em> &amp; <em>Campylobacter</em>.<br/>
          • <strong>WHO BPPL (2024):</strong> Moved <em>P. aeruginosa</em> to High, added <strong>RR-TB</strong> (Critical), <strong>GAS &amp; GBS</strong> (Medium), and removed 5 pathogens from 2017.`
      };
    }

    const matchedGeneKey = Object.keys(GENES_DATA).find(k => q.includes(k.toLowerCase()));
    if (matchedGeneKey) {
      const g = GENES_DATA[matchedGeneKey];
      return {
        html: `<div class="font-mono text-[#38BDF8] font-semibold">${esc(g.title)} — ${esc(g.geneClass)}</div>
          <div class="mt-1"><strong>Mechanism:</strong> ${esc(g.mechanism)}</div>
          <div><strong>Inhibitors:</strong> ${esc(g.inhibitors)}</div>
          <div><strong>Mobility:</strong> ${esc(g.mobility)}</div>
          <div class="text-amber-200 mt-1">${esc(g.note)}</div>`
      };
    }

    if (localMatches.length > 0) {
      const p = localMatches[0];
      const wantsIpc = /(prevent|ipc|isolat|precaution|disinfect|mask|ppe|وقاية|عزل|مكافحة|تعقيم|عدوى)/.test(q);
      const wantsTx = /(treat|drug|antibiotic|antifungal|antiviral|therapy|cure|علاج|دواء|مضاد)/.test(q);
      const wantsRisk = /(risk|cfr|fatal|mortal|spread|endemic|where|country|خطور|وفيات|انتشار|دول|اين)/.test(q);
      const parts = [`<div class="font-bold text-[#F8FAFC]">${esc(p.name)} <span class="text-sky-300 font-normal">(${esc(p.phenotype)})</span></div>`];
      parts.push(`<div class="text-[10px] font-mono text-rose-300">${esc(p.riskSummary)}</div>`);
      if (wantsIpc || (!wantsTx && !wantsRisk)) {
        parts.push(`<div class="mt-1.5"><strong class="text-teal-300">IPC &amp; Prevention:</strong> ${esc(p.ipc.isolation)} — ${esc(p.ipc.measures)}</div>`);
      }
      if (wantsRisk || (!wantsIpc && !wantsTx)) {
        parts.push(`<div class="mt-1"><strong>Spread &amp; Burden:</strong> ${esc(p.spreadMetric)}. <strong>CFR:</strong> ${esc(p.cfr)}. <strong>Endemic:</strong> ${esc(p.endemicRegions)}</div>`);
      }
      if (wantsTx) {
        const txList = p.sts.flatMap(s => s.treatments).filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
        parts.push(`<div class="mt-1"><strong class="text-emerald-300">Regimens:</strong> ${esc(txList.join(' • '))}</div>`);
      }
      return { html: parts.join(''), pathogenId: p.id, pathogenLabel: p.name };
    }

    const fallbackTerm = cleanTokens.length >= 3 ? cleanTokens : userText.trim();
    if (fallbackTerm.length >= 3) {
      try {
        const ext = await fetchLiveExternalMicrobeInfo(fallbackTerm);
        if (ext.extract) {
          return {
            html: `<div><strong>${esc(ext.title)}</strong> <span class="text-[10px] text-sky-300">(${esc(ext.description)})</span></div>
              <p class="mt-1">${esc(ext.extract.slice(0, 320))}${ext.extract.length > 320 ? '…' : ''}</p>
              ${ext.pmcHitCount !== null ? `<div class="text-[10px] font-mono text-emerald-300 mt-1">Europe PMC (2022–2026): ${ext.pmcHitCount.toLocaleString()} indexed publications</div>` : ''}`,
            customTerm: fallbackTerm
          };
        }
      } catch (_e) {}
    }

    return {
      html: `I am specialized in <strong>AMR-Globe V2</strong>, <strong>Epidemiology</strong>, <strong>Infectious Diseases</strong>, and <strong>IPC</strong>. Try asking: <em>"IPC precautions for Ebola?"</em> or <em>"Risk &amp; spread of Klebsiella ST147?"</em>`
    };
  }

  function initAiChat() {
    const messagesBox = document.getElementById('ai-chat-messages');
    const input = document.getElementById('ai-chat-input');
    const sendBtn = document.getElementById('ai-chat-send');
    const settingsBtn = document.getElementById('ai-settings-btn');
    const settingsModal = document.getElementById('ai-settings-modal');
    const settingsClose = document.getElementById('ai-settings-close');
    const keyInput = document.getElementById('ai-byok-input');
    const saveKeyBtn = document.getElementById('ai-byok-save');
    const clearKeyBtn = document.getElementById('ai-byok-clear');
    const statusBadge = document.getElementById('ai-mode-badge');

    if (!messagesBox || !input || !sendBtn) return;

    function updateStatusBadge() {
      if (!statusBadge) return;
      if (serverAiActive) {
        statusBadge.textContent = 'Gemini AI (Protected Server)';
        statusBadge.className = 'font-mono text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/35';
        return;
      }
      const hasKey = Boolean(sessionStorage.getItem(SESSION_KEY_STORAGE));
      statusBadge.textContent = hasKey ? 'Live Gemini (Session)' : 'Protected Server / Hybrid';
      statusBadge.className = hasKey
        ? 'font-mono text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
        : 'font-mono text-[9px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30';
    }
    updateStatusBadge();

    function appendMessage(role, htmlContent, actionMeta = null) {
      const wrap = document.createElement('div');
      wrap.className = role === 'user' ? 'flex justify-end' : 'flex justify-start';
      const bubble = document.createElement('div');
      bubble.className = role === 'user'
        ? 'max-w-[85%] rounded-2xl rounded-tr-sm px-3 py-2 text-xs bg-sky-500/25 text-[#F8FAFC] border border-sky-400/40'
        : 'max-w-[92%] rounded-2xl rounded-tl-sm px-3 py-2.5 text-xs bg-slate-900/90 text-slate-200 border border-slate-700/80 space-y-1.5 leading-relaxed';
      bubble.innerHTML = htmlContent;

      if (actionMeta?.pathogenId) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mt-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-[#38BDF8]/20 hover:bg-[#38BDF8]/30 text-[#38BDF8] border border-sky-400/40 transition block';
        btn.textContent = `Open ${actionMeta.pathogenLabel || 'Pathogen'} on 3D Globe →`;
        btn.addEventListener('click', () => {
          if (typeof window.launchPathogenOnGlobe === 'function') window.launchPathogenOnGlobe(actionMeta.pathogenId);
        });
        bubble.appendChild(btn);
      } else if (actionMeta?.customTerm) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mt-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 transition block';
        btn.textContent = `Search "${actionMeta.customTerm}" on 3D Globe →`;
        btn.addEventListener('click', () => {
          if (typeof window.launchCustomPathogenOnGlobe === 'function') window.launchCustomPathogenOnGlobe(actionMeta.customTerm);
        });
        bubble.appendChild(btn);
      }

      wrap.appendChild(bubble);
      messagesBox.appendChild(wrap);
      messagesBox.scrollTop = messagesBox.scrollHeight;
      return wrap;
    }

    async function handleSend(textOverride = null) {
      const text = (textOverride ?? input.value).trim();
      if (!text) return;
      if (!textOverride) input.value = '';
      appendMessage('user', esc(text));
      const thinkingNode = appendMessage('ai', `<span class="font-mono text-[10px] text-sky-300">Analyzing via protected Epidemiology &amp; IPC assistant…</span>`);
      const reply = await generateHybridReply(text, updateStatusBadge);
      thinkingNode.remove();
      appendMessage('ai', reply.html, reply);
    }

    sendBtn.addEventListener('click', () => handleSend());
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleSend(); } });
    document.querySelectorAll('.ai-starter-chip').forEach(btn => {
      btn.addEventListener('click', () => handleSend(btn.getAttribute('data-prompt') || btn.textContent));
    });

    settingsBtn?.addEventListener('click', () => {
      if (!settingsModal) return;
      if (keyInput) keyInput.value = sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
      settingsModal.classList.remove('hidden'); settingsModal.classList.add('flex');
    });
    settingsClose?.addEventListener('click', () => {
      settingsModal?.classList.add('hidden'); settingsModal?.classList.remove('flex');
    });
    saveKeyBtn?.addEventListener('click', () => {
      const val = keyInput?.value.trim() || '';
      if (val) { sessionStorage.setItem(SESSION_KEY_STORAGE, val); sessionStorage.setItem(SESSION_PROVIDER_STORAGE, 'gemini'); }
      updateStatusBadge(); settingsModal?.classList.add('hidden'); settingsModal?.classList.remove('flex');
    });
    clearKeyBtn?.addEventListener('click', () => {
      sessionStorage.removeItem(SESSION_KEY_STORAGE);
      if (keyInput) keyInput.value = '';
      updateStatusBadge();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPortalSearch();
    initAiChat();
  });
})();
