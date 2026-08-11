/* ==========================================================
   表白网站交互逻辑
   功能：背景星空+飘浮爱心、打字机告白、分屏切换、
         "再想想"按钮躲避、点击爱心烟花、Web Audio 背景音乐
   ========================================================== */

(function () {
  "use strict";

  /* ---------- 1. 背景画布：星空 + 飘浮爱心 ---------- */
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, stars = [], hearts = [];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  // 初始化星星
  function initStars() {
    stars = [];
    const count = Math.min(140, Math.floor((W * H) / 9000));
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.4 + 0.3,
        a: Math.random(),
        twinkle: Math.random() * 0.02 + 0.005,
        dir: Math.random() > 0.5 ? 1 : -1
      });
    }
  }
  initStars();

  // 生成一个上升的爱心
  function spawnHeart() {
    hearts.push({
      x: Math.random() * W,
      y: H + 20,
      size: Math.random() * 14 + 8,
      speed: Math.random() * 0.8 + 0.4,
      drift: (Math.random() - 0.5) * 0.6,
      alpha: Math.random() * 0.4 + 0.3,
      hue: 330 + Math.random() * 30,
      rot: Math.random() * 0.4 - 0.2,
      life: 1
    });
  }

  // 绘制爱心
  function drawHeart(x, y, size, alpha, hue, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(size / 30, size / 30);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.bezierCurveTo(-15, -25, -30, -5, 0, 15);
    ctx.bezierCurveTo(30, -5, 15, -25, 0, -10);
    ctx.closePath();
    ctx.fillStyle = `hsla(${hue}, 100%, 70%, ${alpha})`;
    ctx.shadowColor = `hsla(${hue}, 100%, 70%, ${alpha})`;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.restore();
  }

  // 动画主循环
  function loop() {
    ctx.clearRect(0, 0, W, H);

    // 星星闪烁
    for (const s of stars) {
      s.a += s.twinkle * s.dir;
      if (s.a <= 0.1 || s.a >= 1) s.dir *= -1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 245, 248, ${s.a})`;
      ctx.fill();
    }

    // 飘浮爱心
    if (Math.random() < 0.04) spawnHeart();
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      if (h.burst) {
        // 爆破爱心：向四周扩散，带重力下落
        h.x += h.drift;
        h.y += h.vy;
        h.vy += 0.08; // 重力
        h.life -= 0.012;
      } else {
        // 上浮爱心
        h.y -= h.speed;
        h.x += h.drift;
        h.life -= 0.0015;
      }
      if (h.life <= 0 || h.y < -40 || h.y > H + 40) {
        hearts.splice(i, 1);
        continue;
      }
      drawHeart(h.x, h.y, h.size, h.alpha * h.life, h.hue, h.rot);
    }

    requestAnimationFrame(loop);
  }
  loop();

  /* ---------- 2. 分屏切换 ---------- */
  const screens = {
    intro: document.getElementById("screen-intro"),
    letter: document.getElementById("screen-letter"),
    question: document.getElementById("screen-question"),
    yes: document.getElementById("screen-yes"),
  };

  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove("active"));
    screens[name].classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.getElementById("start-btn").addEventListener("click", () => {
    showScreen("letter");
    startTyping();
  });

  document.getElementById("letter-next").addEventListener("click", () => {
    showScreen("question");
    initDodge();
  });

  document.getElementById("restart-btn").addEventListener("click", () => {
    location.reload();
  });

  /* ---------- 3. 打字机告白 ---------- */
  // 【自定义区】把下面这段话改成你想对TA说的话即可
  const LETTER = `不知道从什么时候起，
你的名字总在我心里打转。

看到好笑的事，第一个想分享给你；
听到喜欢的歌，第一个想发给你听。

我好像，有一点喜欢你。
不，是很多很多喜欢你。

所以，把这封信写给你，
也把接下来的问题，留给你。`;

  const typedEl = document.getElementById("typed-text");
  const cursor = document.querySelector(".cursor");
  const nextBtn = document.getElementById("letter-next");
  let typing = false;

  function startTyping() {
    if (typing) return;
    typing = true;
    typedEl.textContent = "";
    cursor.classList.remove("hidden");
    let i = 0;
    const timer = setInterval(() => {
      typedEl.textContent += LETTER.charAt(i);
      i++;
      if (i >= LETTER.length) {
        clearInterval(timer);
        typing = false;
        cursor.classList.add("hidden");
        nextBtn.classList.remove("hidden");
        nextBtn.classList.add("show");
      }
    }, 80);
  }

  /* ---------- 4. "再想想"按钮躲避 ---------- */
  const noBtn = document.getElementById("no-btn");
  const yesBtn = document.getElementById("yes-btn");
  const teaseText = document.getElementById("tease-text");
  let dodgeCount = 0;

  const TEASES = [
    "诶？再考虑一下嘛～",
    "这个按钮好像有点调皮 🙈",
    "真的不再想想吗？",
    "它好像不想被点到呢…",
    "好啦，点另一个吧 💗",
    "点不到我点不到我～",
  ];

  function initDodge() {
    dodgeCount = 0;
    noBtn.classList.remove("dodge");
    noBtn.style.opacity = "1";
  }

  function dodge() {
    dodgeCount++;
    if (dodgeCount >= 5) {
      // 躲够了就直接消失，引导点"愿意"
      noBtn.style.opacity = "0";
      noBtn.style.pointerEvents = "none";
      teaseText.textContent = "看来只能点「我愿意」啦 💕";
      teaseText.classList.add("show");
      return;
    }

    noBtn.classList.add("dodge");
    const bw = noBtn.offsetWidth;
    const bh = noBtn.offsetHeight;
    const maxX = window.innerWidth - bw - 20;
    const maxY = window.innerHeight - bh - 20;
    const x = Math.max(20, Math.random() * maxX);
    const y = Math.max(80, Math.random() * maxY);
    noBtn.style.left = x + "px";
    noBtn.style.top = y + "px";
    // 越躲越小
    const scale = Math.max(0.5, 1 - dodgeCount * 0.12);
    noBtn.style.transform = `scale(${scale})`;

    teaseText.textContent = TEASES[Math.min(dodgeCount - 1, TEASES.length - 1)];
    teaseText.classList.add("show");
  }

  noBtn.addEventListener("mouseenter", dodge);
  noBtn.addEventListener("touchstart", (e) => { e.preventDefault(); dodge(); }, { passive: false });
  noBtn.addEventListener("click", dodge);

  /* ---------- 5. 点"我愿意" → 爱心烟花 ---------- */
  yesBtn.addEventListener("click", () => {
    burstHearts(window.innerWidth / 2, window.innerHeight / 2, 60);
    setTimeout(() => {
      burstHearts(window.innerWidth * 0.3, window.innerHeight * 0.4, 35);
      burstHearts(window.innerWidth * 0.7, window.innerHeight * 0.4, 35);
    }, 300);
    setTimeout(() => showScreen("yes"), 700);
  });

  // 点击屏幕任意处冒出小爱心
  document.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    burstHearts(e.clientX, e.clientY, 12);
  });

  function burstHearts(cx, cy, count) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = Math.random() * 4 + 2;
      hearts.push({
        x: cx,
        y: cy,
        size: Math.random() * 16 + 8,
        speed: -speed,
        drift: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        hue: 330 + Math.random() * 30,
        rot: Math.random() * 0.6 - 0.3,
        life: 1,
        burst: true
      });
    }
  }

  /* ---------- 6. Web Audio 背景音乐（自动生成轻柔旋律） ---------- */
  const musicBtn = document.getElementById("music-toggle");
  const musicIcon = document.getElementById("music-icon");
  let audioCtx = null;
  let musicPlaying = false;
  let melodyTimer = null;

  // C大调轻柔旋律（简谱音名），用作循环
  const MELODY = [
    { n: 523.25, d: 0.5 }, { n: 587.33, d: 0.5 }, { n: 659.25, d: 0.5 },
    { n: 698.46, d: 0.5 }, { n: 659.25, d: 0.75 }, { n: 587.33, d: 0.75 },
    { n: 659.25, d: 0.5 }, { n: 523.25, d: 0.5 }, { n: 440.00, d: 1 },
    { n: 0, d: 0.5 },
    { n: 523.25, d: 0.5 }, { n: 659.25, d: 0.5 }, { n: 783.99, d: 0.5 },
    { n: 659.25, d: 0.75 }, { n: 587.33, d: 0.75 }, { n: 523.25, d: 1 },
    { n: 0, d: 0.5 },
  ];

  function playNote(freq, duration, startAt) {
    if (freq === 0) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(0.12, startAt + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startAt);
    osc.stop(startAt + duration);
  }

  function playMelody() {
    if (!audioCtx) return;
    let t = audioCtx.currentTime + 0.05;
    for (const note of MELODY) {
      playNote(note.n, note.d * 0.95, t);
      t += note.d;
    }
    // 循环
    melodyTimer = setTimeout(playMelody, (t - audioCtx.currentTime) * 1000);
  }

  musicBtn.addEventListener("click", () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();

    if (!musicPlaying) {
      musicPlaying = true;
      musicBtn.classList.add("playing");
      musicIcon.textContent = "🎶";
      playMelody();
    } else {
      musicPlaying = false;
      musicBtn.classList.remove("playing");
      musicIcon.textContent = "🎵";
      if (melodyTimer) clearTimeout(melodyTimer);
    }
  });

  /* ---------- 7. 首次交互后自动尝试播放音乐（需用户已点击页面） ---------- */
  // 浏览器策略：音频必须在用户交互后才能发声，这里在点击"开启这封信"时静默准备
  document.getElementById("start-btn").addEventListener("click", () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }, { once: true });

})();
