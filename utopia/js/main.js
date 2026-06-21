/**
 * 乌托邦 · Utopia — 交互逻辑
 * 包含：粒子背景、昼夜切换、语录轮播、滚动动画、理想之墙
 */
(() => {

  /* ============================================
     1. 粒子背景
     ============================================ */
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');

  let particles = [];
  const PARTICLE_COUNT = 80;
  let mouseX = -1000;
  let mouseY = -1000;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  class Particle {
    constructor() {
      this.reset();
      this.y = Math.random() * canvas.height;
    }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = -10;
      this.size = Math.random() * 2.5 + 0.5;
      this.speedY = Math.random() * 0.4 + 0.1;
      this.speedX = (Math.random() - 0.5) * 0.3;
      this.opacity = Math.random() * 0.6 + 0.1;
      this.twinkle = Math.random() * Math.PI * 2;
    }
    update() {
      this.y += this.speedY;
      this.x += this.speedX;
      this.twinkle += 0.02;

      // 鼠标交互
      const dx = this.x - mouseX;
      const dy = this.y - mouseY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        const angle = Math.atan2(dy, dx);
        this.x += Math.cos(angle) * 1.2;
        this.y += Math.sin(angle) * 1.2;
      }

      if (this.y > canvas.height + 10 || this.x < -10 || this.x > canvas.width + 10) {
        this.reset();
        this.y = -10;
      }
    }
    draw() {
      const twinkleAlpha = this.opacity + Math.sin(this.twinkle) * 0.15;
      const alpha = Math.max(0.05, Math.min(0.7, twinkleAlpha));
      const isDark = document.body.classList.contains('light-mode');
      const color = isDark ? `rgba(80,80,120,${alpha})` : `rgba(200,200,240,${alpha})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function initParticles() {
    particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(new Particle());
    }
  }

  function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });
    requestAnimationFrame(animateParticles);
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    initParticles();
  });

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // 触摸支持
  document.addEventListener('touchmove', (e) => {
    mouseX = e.touches[0].clientX;
    mouseY = e.touches[0].clientY;
  }, { passive: true });

  /* ============================================
     2. 昼夜模式切换
     ============================================ */
  const themeToggle = document.getElementById('themeToggle');
  const body = document.body;

  // 默认夜间模式（深色）
  const savedTheme = localStorage.getItem('utopia-theme');
  if (savedTheme === 'light') {
    body.classList.add('light-mode');
  }

  themeToggle.addEventListener('click', () => {
    body.classList.toggle('light-mode');
    const isLight = body.classList.contains('light-mode');
    localStorage.setItem('utopia-theme', isLight ? 'light' : 'dark');
  });

  /* ============================================
     3. 滚动渐入动画
     ============================================ */
  const observerOptions = {
    threshold: 0.15,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

  /* ============================================
     4. 语录轮播
     ============================================ */
  const track = document.getElementById('carouselTrack');
  const dotsContainer = document.getElementById('carouselDots');
  const slides = track.querySelectorAll('.quote-slide');
  let currentSlide = 0;
  let autoSlideInterval;

  // 创建圆点
  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.classList.add('dot');
    if (i === 0) dot.classList.add('active');
    dot.setAttribute('aria-label', `第 ${i + 1} 条语录`);
    dot.addEventListener('click', () => goToSlide(i));
    dotsContainer.appendChild(dot);
  });

  const dots = dotsContainer.querySelectorAll('.dot');

  function goToSlide(index) {
    currentSlide = index;
    track.style.transform = `translateX(-${currentSlide * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
    resetAutoSlide();
  }

  function nextSlide() {
    goToSlide((currentSlide + 1) % slides.length);
  }

  function resetAutoSlide() {
    clearInterval(autoSlideInterval);
    autoSlideInterval = setInterval(nextSlide, 5000);
  }

  // 触摸滑动
  let touchStartX = 0;
  track.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  track.addEventListener('touchend', (e) => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goToSlide(Math.min(currentSlide + 1, slides.length - 1));
      else goToSlide(Math.max(currentSlide - 1, 0));
    }
  });

  resetAutoSlide();

  /* ============================================
     5. 理想之墙
     ============================================ */
  const dreamInput = document.getElementById('dreamInput');
  const dreamSubmit = document.getElementById('dreamSubmit');
  const dreamsWall = document.getElementById('dreamsWall');

  // 从 localStorage 加载已有的「理想」
  let dreams = [];
  try {
    const saved = localStorage.getItem('utopia-dreams');
    if (saved) dreams = JSON.parse(saved);
  } catch (_) { /* ignore */ }

  function renderDreams() {
    dreamsWall.innerHTML = '';
    dreams.forEach((dream, i) => {
      const bubble = document.createElement('div');
      bubble.className = 'dream-bubble';
      bubble.style.animationDelay = `${i * 0.05}s`;
      bubble.textContent = dream;
      bubble.title = '点击移除';
      bubble.addEventListener('click', () => {
        dreams.splice(i, 1);
        saveAndRender();
      });
      dreamsWall.appendChild(bubble);
    });
  }

  function saveAndRender() {
    localStorage.setItem('utopia-dreams', JSON.stringify(dreams));
    renderDreams();
  }

  function addDream() {
    const text = dreamInput.value.trim();
    if (!text) return;
    if (dreams.length >= 20) {
      dreams.shift(); // 保持最多 20 条
    }
    dreams.push(text);
    dreamInput.value = '';
    saveAndRender();

    // 输入框动画反馈
    dreamInput.classList.add('dream-added');
    setTimeout(() => dreamInput.classList.remove('dream-added'), 500);
  }

  dreamSubmit.addEventListener('click', addDream);
  dreamInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addDream();
  });

  // 初始渲染
  renderDreams();

  /* ============================================
     6. 启动
     ============================================ */
  resizeCanvas();
  initParticles();
  animateParticles();

  console.log('🏛️  欢迎来到乌托邦。');
  console.log('    "理想并不在远方，它在你每一次选择的起点。"');

})();
