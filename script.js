(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cover = document.getElementById("cover");
  const openBtn = document.getElementById("open-btn");
  const closeBtn = document.getElementById("close-btn");
  const letter = document.getElementById("letter");
  const progressBar = document.getElementById("progress-bar");
  const wishBtn = document.getElementById("wish-btn");
  const audioEl = document.getElementById("bg-audio");
  const audioBtn = document.getElementById("audio-btn");

  document.body.classList.add("is-sealed");

  /* --------------------------------------------
     0. Consistent Emoji Rendering (Twemoji SVG)
     -------------------------------------------- */
  const TWEMOJI_BASE = "https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.3/assets/";
  const TWEMOJI_FALLBACK_BASE = "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/";

  function parseEmojis(root = document.body) {
    if (!window.twemoji || !root) return;
    window.twemoji.parse(root, {
      base: TWEMOJI_BASE,
      folder: "svg",
      ext: ".svg",
      className: "twemoji-img"
    });

    // Retry from fallback mirror once, then gracefully fall back to native Unicode text
    root.querySelectorAll("img.twemoji-img").forEach((img) => {
      if (img.dataset.boundError) return;
      img.dataset.boundError = "1";
      img.addEventListener("error", () => {
        if (!img.dataset.triedFallback) {
          img.dataset.triedFallback = "1";
          const file = img.src.split("/").pop();
          img.src = `${TWEMOJI_FALLBACK_BASE}${file}`;
          return;
        }
        img.replaceWith(document.createTextNode(img.alt || ""));
      });
    });
  }

  parseEmojis(document.body);

  /* --------------------------------------------
     0b. Soft Background Music (Fade In / Out)
     -------------------------------------------- */
  const TARGET_VOLUME = 0.45;
  let fadeTimer = null;
  let userMuted = false;
  let isLetterOpen = false;

  function setAudioUI(playing) {
    if (!audioBtn) return;
    audioBtn.classList.toggle("is-muted", !playing);
    audioBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    audioBtn.setAttribute(
      "aria-label",
      playing ? "Mute background music" : "Play background music"
    );
  }

  function clearFade() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function fadeInAudio() {
    if (!audioEl || userMuted) {
      setAudioUI(false);
      return;
    }
    clearFade();
    audioEl.volume = Math.min(audioEl.volume || 0, TARGET_VOLUME);
    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          setAudioUI(true);
          let step = 0;
          const steps = 30;
          const startVol = audioEl.volume;
          fadeTimer = setInterval(() => {
            step += 1;
            const next = startVol + (TARGET_VOLUME - startVol) * (step / steps);
            audioEl.volume = Math.min(TARGET_VOLUME, next);
            if (step >= steps) {
              clearFade();
            }
          }, 55);
        })
        .catch(() => {
          // Browser blocked playback — show muted state so user can tap to play
          setAudioUI(false);
        });
    }
  }

  function fadeOutAudio() {
    if (!audioEl) return;
    clearFade();
    if (audioEl.paused) {
      setAudioUI(false);
      return;
    }
    const startVol = audioEl.volume;
    let step = 0;
    const steps = 16;
    fadeTimer = setInterval(() => {
      step += 1;
      audioEl.volume = Math.max(0, startVol * (1 - step / steps));
      if (step >= steps) {
        clearFade();
        audioEl.pause();
        audioEl.volume = 0;
        setAudioUI(false);
      }
    }, 35);
  }

  if (audioEl) {
    audioEl.volume = 0;
    setAudioUI(false);
  }

  if (audioBtn) {
    audioBtn.addEventListener("click", () => {
      if (!audioEl) return;
      if (audioEl.paused) {
        userMuted = false;
        fadeInAudio();
      } else {
        userMuted = true;
        fadeOutAudio();
      }
    });
  }

  /* --------------------------------------------
     1. Open / Fold Letter Transition
     -------------------------------------------- */
  let revealObserver = null;

  function setupReveals() {
    const items = document.querySelectorAll(".reveal");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-inview"));
      return;
    }

    if (revealObserver) {
      revealObserver.disconnect();
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-inview");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );

    items.forEach((el, index) => {
      el.style.transitionDelay = index < 4 ? `${index * 85}ms` : "0ms";
      revealObserver.observe(el);
    });
  }

  function openLetter() {
    isLetterOpen = true;
    letter.hidden = false;
    cover.classList.add("is-leaving");
    document.body.classList.remove("is-sealed");
    document.body.classList.add("is-open");
    fadeInAudio();

    requestAnimationFrame(() => {
      letter.classList.add("is-visible");
      setupReveals();
      window.scrollTo({ top: 0, behavior: "auto" });
      updateProgress();
      sparkBurst(window.innerWidth * 0.5, window.innerHeight * 0.42, 22);
    });

    setTimeout(() => {
      if (cover.classList.contains("is-leaving")) {
        cover.style.display = "none";
      }
    }, 700);
  }

  function foldLetter() {
    isLetterOpen = false;
    fadeOutAudio();
    cover.style.display = "flex";
    requestAnimationFrame(() => {
      cover.classList.remove("is-leaving");
      letter.classList.remove("is-visible");
      document.body.classList.add("is-sealed");
      document.body.classList.remove("is-open");
    });

    setTimeout(() => {
      if (!cover.classList.contains("is-leaving")) {
        letter.hidden = true;
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    }, 650);
  }

  openBtn.addEventListener("click", openLetter);
  closeBtn.addEventListener("click", foldLetter);

  /* --------------------------------------------
     2. Reading Progress Hairline
     -------------------------------------------- */
  function updateProgress() {
    if (letter.hidden) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    progressBar.style.width = `${progress}%`;
  }

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });

  /* --------------------------------------------
     3. Subtle Interactive Sparkle Burst
     -------------------------------------------- */
  wishBtn.addEventListener("click", () => {
    const rect = wishBtn.getBoundingClientRect();
    sparkBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 34);
    wishBtn.classList.add("is-sent");
    wishBtn.setAttribute("aria-pressed", "true");
    const label = wishBtn.querySelector(".wish-btn-text");
    label.textContent = "Send another sparkle ✨";
    parseEmojis(label);
  });

  /* --------------------------------------------
     4. Ambient Warm Snow & Champagne Sparkles
     -------------------------------------------- */
  const canvas = document.getElementById("ambient-canvas");
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let motes = [];
  let sparks = [];
  let rafId = null;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = width < 700 ? 28 : 48;
    if (motes.length !== targetCount) {
      motes = Array.from({ length: targetCount }, () => createMote(true));
    }
  }

  function createMote(randomY = false) {
    const isGold = Math.random() < 0.35;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -8,
      r: isGold ? 1.1 + Math.random() * 1.6 : 1.2 + Math.random() * 2.1,
      vy: 0.22 + Math.random() * 0.42,
      vx: (Math.random() - 0.5) * 0.25,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.008 + Math.random() * 0.012,
      alpha: isGold ? 0.28 + Math.random() * 0.3 : 0.38 + Math.random() * 0.38,
      color: isGold ? "172, 133, 77" : "255, 252, 245"
    };
  }

  function sparkBurst(x, y, count = 20) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 1.2 + Math.random() * 3.4;
      const isGold = Math.random() < 0.72;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.9,
        r: 1.5 + Math.random() * 2.4,
        life: 1,
        decay: 0.013 + Math.random() * 0.018,
        color: isGold ? "184, 144, 84" : "255, 250, 240"
      });
    }
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.sway += m.swaySpeed;
      m.x += m.vx + Math.sin(m.sway) * 0.22;
      m.y += m.vy;

      if (m.y > height + 10) {
        motes[i] = createMote(false);
        continue;
      }
      if (m.x < -10) m.x = width + 10;
      if (m.x > width + 10) m.x = -10;

      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${m.color}, ${m.alpha})`;
      ctx.fill();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.04;
      s.vx *= 0.985;
      s.life -= s.decay;

      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.color}, ${s.life * 0.85})`;
      ctx.fill();
    }

    rafId = requestAnimationFrame(drawFrame);
  }

  if (!prefersReducedMotion) {
    resizeCanvas();
    drawFrame();
    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (audioEl && !audioEl.paused) {
          clearFade();
          audioEl.pause();
        }
      } else {
        if (!rafId) {
          drawFrame();
        }
        if (isLetterOpen && !userMuted) {
          fadeInAudio();
        }
      }
    });
  } else {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && audioEl && !audioEl.paused) {
        clearFade();
        audioEl.pause();
      } else if (!document.hidden && isLetterOpen && !userMuted) {
        fadeInAudio();
      }
    });
  }
})();
