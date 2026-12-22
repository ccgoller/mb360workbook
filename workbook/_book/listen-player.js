(() => {
  "use strict";

  const MANIFEST_URL = "./audio/manifest.json";
  const STORAGE_VOICE = "mb360-listen-voice";
  const STORAGE_SPEED = "mb360-listen-speed";
  const STORAGE_AUTONEXT = "mb360-listen-autonext";

  const SPEAKER_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
    '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
    '<path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>' +
    "</svg>";

  const PLAY_SVG =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
  const PAUSE_SVG =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
  const PREV_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><polygon points="19 20 9 12 19 4 19 20"></polygon><rect x="5" y="4" width="2" height="16"></rect></svg>';
  const NEXT_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"></polygon><rect x="17" y="4" width="2" height="16"></rect></svg>';
  const CLOSE_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  const getModuleKey = () => {
    const file = (window.location.pathname.split("/").pop() || "").toLowerCase();
    const match = file.match(/^(module-0[1-8])\.html$/);
    return match ? match[1] : null;
  };

  const formatTime = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? "0" : ""}${r}`;
  };

  const safeGet = (key, fallback) => {
    try {
      const v = window.localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch {
      return fallback;
    }
  };

  const safeSet = (key, value) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* ignore storage errors */
    }
  };

  const getSectionSpeechText = (sectionEl) => {
    const clone = sectionEl.cloneNode(true);
    clone
      .querySelectorAll("script, style, iframe, .anchorjs-link, .slide-link, .listen-section-btn, .mobile-toc, #refs, .references, input")
      .forEach((n) => n.remove());
    return (clone.textContent || "").replace(/\s+/g, " ").trim();
  };

  const init = async () => {
    const modKey = getModuleKey();
    if (!modKey) return;

    let manifest;
    try {
      const resp = await fetch(MANIFEST_URL, { cache: "no-cache" });
      if (!resp.ok) return;
      manifest = await resp.json();
    } catch {
      return;
    }

    const modData = manifest.modules && manifest.modules[modKey];
    if (!modData || !Array.isArray(modData.sections) || modData.sections.length === 0) return;

    const voices = manifest.voices || {};
    const voiceKeys = Object.keys(voices);
    if (voiceKeys.length === 0) return;

    let currentVoice = safeGet(STORAGE_VOICE, manifest.defaultVoice || voiceKeys[0]);
    if (!voices[currentVoice]) currentVoice = voiceKeys[0];
    let currentSpeed = parseFloat(safeGet(STORAGE_SPEED, "1")) || 1;
    let autoNext = safeGet(STORAGE_AUTONEXT, "true") !== "false";
    let currentIdx = -1;
    let usingFallbackSpeech = false;
    let isFallbackPaused = false;
    let isSeeking = false;

    const modNum = modKey.replace("module-0", "");
    const sections = modData.sections;
    const sectionButtons = new Map();
    const audio = new Audio();
    audio.preload = "none";

    // Build docked accessible player
    const player = document.createElement("aside");
    player.id = "mb360-listen-player";
    player.className = "listen-player";
    player.setAttribute("aria-label", "Module audio player");
    player.hidden = true;

    const live = document.createElement("div");
    live.className = "visually-hidden";
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    const announce = (msg) => {
      live.textContent = "";
      setTimeout(() => {
        live.textContent = msg;
      }, 40);
    };

    const controls = document.createElement("div");
    controls.className = "listen-player-controls";

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "listen-ctrl-btn";
    prevBtn.setAttribute("aria-label", "Previous section");
    prevBtn.innerHTML = PREV_SVG;

    const playPauseBtn = document.createElement("button");
    playPauseBtn.type = "button";
    playPauseBtn.className = "listen-ctrl-btn is-primary";
    playPauseBtn.setAttribute("aria-label", "Play audio");
    playPauseBtn.innerHTML = PLAY_SVG;

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "listen-ctrl-btn";
    nextBtn.setAttribute("aria-label", "Next section");
    nextBtn.innerHTML = NEXT_SVG;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "listen-ctrl-btn";
    closeBtn.setAttribute("aria-label", "Stop and close audio player");
    closeBtn.innerHTML = CLOSE_SVG;

    controls.append(prevBtn, playPauseBtn, nextBtn, closeBtn);

    const trackWrap = document.createElement("div");
    trackWrap.className = "listen-player-track";
    const meta = document.createElement("div");
    meta.className = "listen-track-meta";
    const trackTitle = document.createElement("span");
    trackTitle.className = "listen-track-title";
    trackTitle.textContent = `Module ${modNum}`;
    const trackTime = document.createElement("span");
    trackTime.className = "listen-track-time";
    trackTime.textContent = "0:00 / 0:00";
    meta.append(trackTitle, trackTime);

    const seek = document.createElement("input");
    seek.type = "range";
    seek.className = "listen-seek";
    seek.min = "0";
    seek.max = "100";
    seek.step = "0.5";
    seek.value = "0";
    seek.setAttribute("aria-label", "Audio seek position");
    trackWrap.append(meta, seek);

    const opts = document.createElement("div");
    opts.className = "listen-player-options";

    const voiceLabel = document.createElement("label");
    voiceLabel.className = "visually-hidden";
    voiceLabel.htmlFor = "listen-voice-select";
    voiceLabel.textContent = "Narrator voice";
    const voiceSelect = document.createElement("select");
    voiceSelect.id = "listen-voice-select";
    voiceSelect.className = "listen-select";
    voiceSelect.setAttribute("aria-label", "Narrator voice");
    voiceKeys.forEach((vk) => {
      const opt = document.createElement("option");
      opt.value = vk;
      opt.textContent = voices[vk].label || vk;
      if (vk === currentVoice) opt.selected = true;
      voiceSelect.append(opt);
    });

    const speedLabel = document.createElement("label");
    speedLabel.className = "visually-hidden";
    speedLabel.htmlFor = "listen-speed-select";
    speedLabel.textContent = "Playback speed";
    const speedSelect = document.createElement("select");
    speedSelect.id = "listen-speed-select";
    speedSelect.className = "listen-select";
    speedSelect.setAttribute("aria-label", "Playback speed");
    [0.75, 1, 1.25, 1.5, 1.75, 2].forEach((spd) => {
      const opt = document.createElement("option");
      opt.value = String(spd);
      opt.textContent = `${spd}×`;
      if (Math.abs(spd - currentSpeed) < 0.01) opt.selected = true;
      speedSelect.append(opt);
    });

    const autoLabel = document.createElement("label");
    autoLabel.className = "listen-autonext";
    const autoCheck = document.createElement("input");
    autoCheck.type = "checkbox";
    autoCheck.checked = autoNext;
    autoLabel.append(autoCheck, document.createTextNode("Auto-next"));

    opts.append(voiceLabel, voiceSelect, speedLabel, speedSelect, autoLabel);
    player.append(controls, trackWrap, opts, live);
    document.body.append(player);

    // Module-level "Listen to Module" button inside .slide-link
    let moduleBtn = null;
    const slideLink = document.querySelector("#quarto-document-content .slide-link");
    if (slideLink) {
      moduleBtn = document.createElement("button");
      moduleBtn.type = "button";
      moduleBtn.className = "btn btn-listen-module";
      moduleBtn.setAttribute("aria-pressed", "false");
      moduleBtn.setAttribute("aria-label", `Listen to Module ${modNum}`);
      moduleBtn.innerHTML = `${SPEAKER_SVG}<span>Listen to Module</span>`;
      slideLink.prepend(moduleBtn);
    }

    // Section-level "Listen" buttons
    sections.forEach((sec, idx) => {
      const secEl = document.getElementById(sec.id);
      if (!secEl) return;
      const h2 = secEl.querySelector(":scope > h2");
      if (!h2) return;

      const row = document.createElement("div");
      row.className = "section-heading-row";
      h2.replaceWith(row);
      row.append(h2);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "listen-section-btn";
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", `Listen to ${sec.title}`);
      btn.innerHTML = `${SPEAKER_SVG}<span>Listen</span>`;
      btn.addEventListener("click", () => {
        if (currentIdx === idx && !player.hidden) {
          togglePlayPause();
        } else {
          playSection(idx, 0);
        }
      });
      row.append(btn);
      sectionButtons.set(idx, btn);
    });

    const isPlayingNow = () => {
      if (usingFallbackSpeech && "speechSynthesis" in window) {
        return window.speechSynthesis.speaking && !isFallbackPaused;
      }
      return !audio.paused && !audio.ended;
    };

    const syncUI = () => {
      const playing = isPlayingNow();
      playPauseBtn.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
      playPauseBtn.setAttribute("aria-label", playing ? "Pause audio" : "Play audio");

      if (moduleBtn) {
        const modActive = !player.hidden && playing;
        moduleBtn.setAttribute("aria-pressed", String(modActive));
        moduleBtn.innerHTML = `${SPEAKER_SVG}<span>${modActive ? "Pause Module" : "Listen to Module"}</span>`;
        moduleBtn.setAttribute(
          "aria-label",
          modActive ? `Pause Module ${modNum} audio` : `Listen to Module ${modNum}`
        );
      }

      sections.forEach((sec, idx) => {
        const el = document.getElementById(sec.id);
        const btn = sectionButtons.get(idx);
        const active = !player.hidden && idx === currentIdx;
        if (el) {
          if (active) el.setAttribute("data-listening", "true");
          else el.removeAttribute("data-listening");
        }
        if (btn) {
          const btnPlaying = active && playing;
          btn.setAttribute("aria-pressed", String(btnPlaying));
          btn.innerHTML = `${SPEAKER_SVG}<span>${btnPlaying ? "Pause" : "Listen"}</span>`;
          btn.setAttribute(
            "aria-label",
            btnPlaying ? `Pause ${sec.title}` : `Listen to ${sec.title}`
          );
        }
      });

      prevBtn.disabled = currentIdx <= 0;
      nextBtn.disabled = currentIdx >= sections.length - 1;
    };

    const stopSpeechFallback = () => {
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* ignore */
        }
      }
      usingFallbackSpeech = false;
      isFallbackPaused = false;
    };

    const pickRealisticSpeechVoice = (gender) => {
      const list = window.speechSynthesis.getVoices() || [];
      const en = list.filter((v) => /^en[-_]/i.test(v.lang));
      const pool = en.length ? en : list;
      const femaleRe = /ava|aria|jenny|samantha|victoria|karen|zira|natural|google us english/i;
      const maleRe = /andrew|guy|david|daniel|alex|natural|google uk english male/i;
      const targetRe = gender === "male" ? maleRe : femaleRe;
      return pool.find((v) => targetRe.test(v.name)) || pool[0] || null;
    };

    const playSpeechFallback = (idx) => {
      if (!("speechSynthesis" in window)) {
        announce("Audio playback is unavailable in this browser.");
        return;
      }
      const sec = sections[idx];
      const secEl = document.getElementById(sec.id);
      if (!secEl) return;
      stopSpeechFallback();
      usingFallbackSpeech = true;
      isFallbackPaused = false;
      const utter = new SpeechSynthesisUtterance(getSectionSpeechText(secEl));
      const gender = voices[currentVoice]?.gender || "female";
      const chosen = pickRealisticSpeechVoice(gender);
      if (chosen) utter.voice = chosen;
      utter.rate = currentSpeed;
      utter.onend = () => {
        usingFallbackSpeech = false;
        if (autoNext && currentIdx < sections.length - 1 && !player.hidden) {
          playSection(currentIdx + 1, 0);
        } else {
          syncUI();
        }
      };
      utter.onerror = () => {
        usingFallbackSpeech = false;
        syncUI();
      };
      trackTime.textContent = "Device voice";
      window.speechSynthesis.speak(utter);
      syncUI();
    };

    const playSection = (idx, startTime = 0) => {
      if (idx < 0 || idx >= sections.length) return;
      stopSpeechFallback();
      currentIdx = idx;
      const sec = sections[idx];
      const src = `./${sec.files[currentVoice]}`;
      const plannedDur = sec.durations ? sec.durations[currentVoice] || 0 : 0;

      player.hidden = false;
      document.body.classList.add("has-listen-player");
      trackTitle.textContent = `Module ${modNum} · ${sec.title}`;
      trackTime.textContent = `${formatTime(startTime)} / ${formatTime(plannedDur)}`;
      seek.value = "0";
      seek.disabled = false;

      const secEl = document.getElementById(sec.id);
      if (secEl) {
        const rect = secEl.getBoundingClientRect();
        if (rect.top < 70 || rect.top > window.innerHeight - 160) {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          secEl.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        }
      }

      if (audio.dataset.srcPath !== src) {
        audio.src = src;
        audio.dataset.srcPath = src;
      }
      audio.defaultPlaybackRate = currentSpeed;
      audio.playbackRate = currentSpeed;

      const applyStartAndPlay = () => {
        audio.defaultPlaybackRate = currentSpeed;
        audio.playbackRate = currentSpeed;
        if (startTime > 0 && Number.isFinite(audio.duration) && startTime < audio.duration) {
          audio.currentTime = startTime;
        }
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch((err) => {
            if (err && err.name === "NotAllowedError") {
              syncUI();
            } else {
              playSpeechFallback(idx);
            }
          });
        }
        syncUI();
      };

      if (startTime > 0 && audio.readyState < 1) {
        audio.addEventListener("loadedmetadata", applyStartAndPlay, { once: true });
        audio.load();
      } else {
        applyStartAndPlay();
      }
      announce(`Now playing ${sec.title}`);
    };

    const togglePlayPause = () => {
      if (currentIdx < 0) {
        playSection(0, 0);
        return;
      }
      if (usingFallbackSpeech && "speechSynthesis" in window) {
        if (isFallbackPaused) {
          window.speechSynthesis.resume();
          isFallbackPaused = false;
          announce("Resumed");
        } else {
          window.speechSynthesis.pause();
          isFallbackPaused = true;
          announce("Paused");
        }
        syncUI();
        return;
      }
      if (audio.paused) {
        audio.play().catch(() => {});
        announce("Playing");
      } else {
        audio.pause();
        announce("Paused");
      }
      syncUI();
    };

    const closePlayer = () => {
      stopSpeechFallback();
      audio.pause();
      audio.currentTime = 0;
      player.hidden = true;
      document.body.classList.remove("has-listen-player");
      currentIdx = -1;
      syncUI();
      announce("Audio player closed");
    };

    if (moduleBtn) {
      moduleBtn.addEventListener("click", () => {
        if (player.hidden || currentIdx < 0) {
          playSection(0, 0);
        } else {
          togglePlayPause();
        }
      });
    }

    playPauseBtn.addEventListener("click", togglePlayPause);
    prevBtn.addEventListener("click", () => {
      if (currentIdx > 0) playSection(currentIdx - 1, 0);
    });
    nextBtn.addEventListener("click", () => {
      if (currentIdx < sections.length - 1) playSection(currentIdx + 1, 0);
    });
    closeBtn.addEventListener("click", closePlayer);

    player.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closePlayer();
    });

    voiceSelect.addEventListener("change", () => {
      currentVoice = voiceSelect.value;
      safeSet(STORAGE_VOICE, currentVoice);
      if (currentIdx >= 0 && !player.hidden) {
        const resumeAt = usingFallbackSpeech ? 0 : audio.currentTime || 0;
        playSection(currentIdx, resumeAt);
        announce(`Switched voice to ${voices[currentVoice]?.label || currentVoice}`);
      }
    });

    speedSelect.addEventListener("change", () => {
      currentSpeed = parseFloat(speedSelect.value) || 1;
      safeSet(STORAGE_SPEED, String(currentSpeed));
      audio.defaultPlaybackRate = currentSpeed;
      audio.playbackRate = currentSpeed;
      announce(`Playback speed ${currentSpeed} times`);
    });

    autoCheck.addEventListener("change", () => {
      autoNext = autoCheck.checked;
      safeSet(STORAGE_AUTONEXT, String(autoNext));
    });

    seek.addEventListener("input", () => {
      isSeeking = true;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        const target = (parseFloat(seek.value) / 100) * audio.duration;
        trackTime.textContent = `${formatTime(target)} / ${formatTime(audio.duration)}`;
      }
    });

    seek.addEventListener("change", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (parseFloat(seek.value) / 100) * audio.duration;
      }
      isSeeking = false;
    });

    audio.addEventListener("play", syncUI);
    audio.addEventListener("pause", syncUI);
    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        trackTime.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
      }
    });
    audio.addEventListener("timeupdate", () => {
      if (isSeeking || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      seek.value = String((audio.currentTime / audio.duration) * 100);
      trackTime.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
    });
    audio.addEventListener("ended", () => {
      if (autoNext && currentIdx < sections.length - 1 && !player.hidden) {
        playSection(currentIdx + 1, 0);
      } else {
        syncUI();
      }
    });
    audio.addEventListener("error", () => {
      if (currentIdx >= 0 && !player.hidden) {
        playSpeechFallback(currentIdx);
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
