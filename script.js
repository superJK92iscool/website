const canvas = document.getElementById('constellation-canvas');
const ctx = canvas.getContext('2d');

let width, height;
let particles = [];

// Configuration for tuning behavior
const CONFIG = {
  // Density: ~1 particle per 14,000 px^2 for a clean, non-cluttered look
  particleAreaDensity: 14000,
  minParticles: 45,
  maxParticles: 120,
  
  // Base passive speed (slowed down significantly for a gentle drift)
  baseSpeed: 0.22,
  
  // Connection line distance
  connectDistance: 135,
  
  // Mouse repulsion settings (gentle push)
  mouseRadius: 130,       // Distance within which repulsion activates
  repelForce: 0.045,      // Acceleration pushed away per frame (subtle)
  maxPushSpeed: 1.0,      // Maximum speed clamp when pushed
  friction: 0.985         // Inertia decay back to baseline speed
};

const mouse = {
  x: null,
  y: null
};

class Particle {
  constructor(x, y) {
    this.x = x || Math.random() * width;
    this.y = y || Math.random() * height;
    
    // Assign gentle random natural velocities
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.3 + Math.random() * 0.7) * CONFIG.baseSpeed;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    
    this.baseVx = this.vx;
    this.baseVy = this.vy;
    this.radius = 1.6 + Math.random() * 1.4;
    this.alpha = 0.55 + Math.random() * 0.35;
  }

  update() {
    // Mouse repulsion logic
    if (mouse.x !== null && mouse.y !== null) {
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;
      const dist = Math.hypot(dx, dy);

      if (dist < CONFIG.mouseRadius && dist > 0) {
        // Smooth falloff factor (stronger closer, zero at boundary)
        const factor = (1 - dist / CONFIG.mouseRadius);
        const push = factor * CONFIG.repelForce;
        
        const nx = dx / dist;
        const ny = dy / dist;
        
        this.vx += nx * push;
        this.vy += ny * push;

        // Clamp pushed velocity so it never shoots away too violently
        const currentSpeed = Math.hypot(this.vx, this.vy);
        if (currentSpeed > CONFIG.maxPushSpeed) {
          this.vx = (this.vx / currentSpeed) * CONFIG.maxPushSpeed;
          this.vy = (this.vy / currentSpeed) * CONFIG.maxPushSpeed;
        }
      }
    }

    // Apply friction to naturally ease back down from mouse nudge towards base speed
    this.vx = this.vx * CONFIG.friction + this.baseVx * (1 - CONFIG.friction);
    this.vy = this.vy * CONFIG.friction + this.baseVy * (1 - CONFIG.friction);

    this.x += this.vx;
    this.y += this.vy;

    // Wrap around screen boundaries with margin
    const margin = 20;
    if (this.x < -margin) this.x = width + margin;
    if (this.x > width + margin) this.x = -margin;
    if (this.y < -margin) this.y = height + margin;
    if (this.y > height + margin) this.y = -margin;
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${this.alpha})`;
    ctx.fill();
  }
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Compute desired particle count based on screen area
  const count = Math.min(
    CONFIG.maxParticles,
    Math.max(CONFIG.minParticles, Math.floor((width * height) / CONFIG.particleAreaDensity))
  );

  particles = [];
  for (let i = 0; i < count; i++) {
    particles.push(new Particle());
  }
}

function drawConnections() {
  const maxDist = CONFIG.connectDistance;
  const numParticles = particles.length;

  for (let i = 0; i < numParticles; i++) {
    for (let j = i + 1; j < numParticles; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const dist = Math.hypot(dx, dy);

      if (dist < maxDist) {
        const opacity = (1 - dist / maxDist) * 0.35;
        ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.stroke();
      }
    }
  }
}

function animate() {
  ctx.clearRect(0, 0, width, height);

  // Update and draw all particles
  for (let i = 0; i < particles.length; i++) {
    particles[i].update();
    particles[i].draw();
  }

  // Draw linking constellation lines
  drawConnections();

  requestAnimationFrame(animate);
}

// Event Listeners
window.addEventListener('resize', resize);

window.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

window.addEventListener('mouseleave', () => {
  mouse.x = null;
  mouse.y = null;
});

// Touch support for mobile devices
window.addEventListener('touchmove', (e) => {
  if (e.touches.length > 0) {
    mouse.x = e.touches[0].clientX;
    mouse.y = e.touches[0].clientY;
  }
}, { passive: true });

window.addEventListener('touchend', () => {
  mouse.x = null;
  mouse.y = null;
});

// Initialization
resize();
animate();
