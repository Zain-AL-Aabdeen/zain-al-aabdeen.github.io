const canvas = document.getElementById('particles-canvas');
const ctx = canvas.getContext('2d');

let width = 0;
let height = 0;
let particles = [];
let animationId = null;
let resizeTimer = null;
let lastTime = 0;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fewer particles and no glow on small screens, so phones stay smooth
const isSmallScreen = () => window.innerWidth < 768;
const maxParticles = () => (isSmallScreen() ? 40 : 90);

function initCanvas() {
    width = canvas.width = canvas.clientWidth;
    height = canvas.height = canvas.clientHeight;
}

class Particle {
    constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.6;
        this.vy = (Math.random() - 0.5) * 0.6;
        this.radius = Math.random() * 2 + 1;
        this.alpha = Math.random() * 0.5 + 0.3;
    }

    update(step) {
        this.x += this.vx * step;
        this.y += this.vy * step;

        if (this.x < 0) { this.x = 0; this.vx = Math.abs(this.vx); }
        else if (this.x > width) { this.x = width; this.vx = -Math.abs(this.vx); }
        if (this.y < 0) { this.y = 0; this.vy = Math.abs(this.vy); }
        else if (this.y > height) { this.y = height; this.vy = -Math.abs(this.vy); }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(56, 189, 248, ${this.alpha})`;
        ctx.fill();
    }
}

function createParticles() {
    particles = [];
    const count = Math.min(Math.floor((width * height) / 12000), maxParticles());
    for (let i = 0; i < count; i++) {
        particles.push(new Particle());
    }
}

function drawParticles() {
    // Glow is set once per frame (not per particle) and only on larger screens
    ctx.shadowBlur = isSmallScreen() ? 0 : 8;
    ctx.shadowColor = '#38bdf8';
    particles.forEach(p => p.draw());
    ctx.shadowBlur = 0;
}

function connectParticles() {
    const maxDist = 130;
    ctx.lineWidth = 0.8;
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < maxDist) {
                const alpha = (1 - dist / maxDist) * 0.25;
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
                ctx.stroke();
            }
        }
    }
}

function drawStaticFrame() {
    ctx.clearRect(0, 0, width, height);
    connectParticles();
    drawParticles();
}

function animate(now) {
    if (document.hidden) {
        animationId = null;
        return;
    }
    animationId = requestAnimationFrame(animate);

    if (!lastTime) lastTime = now;
    const elapsed = now - lastTime;

    // Phones: draw at ~30fps to keep scrolling smooth
    if (isSmallScreen() && elapsed < 29) return;
    lastTime = now;

    // Move by elapsed time (1 = one 60fps frame), so speed looks the same at any frame rate
    const step = Math.min(elapsed, 50) / 16.667;

    ctx.clearRect(0, 0, width, height);
    particles.forEach(p => p.update(step));
    connectParticles();
    drawParticles();
}

function startAnimation() {
    if (animationId === null && !document.hidden) {
        lastTime = 0;
        animationId = requestAnimationFrame(animate);
    }
}

// Debounced resize. The canvas height is fixed in CSS (100lvh), so the phone's
// address bar showing/hiding no longer resizes or clears the canvas.
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        if (canvas.clientWidth === width && canvas.clientHeight === height) return;
        const widthChanged = canvas.clientWidth !== width;
        initCanvas();
        if (widthChanged) createParticles();
        if (prefersReducedMotion) drawStaticFrame();
    }, 150);
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    } else if (!prefersReducedMotion) {
        startAnimation();
    }
});

initCanvas();
createParticles();

if (prefersReducedMotion) {
    drawStaticFrame();
} else {
    startAnimation();
}
