// Dots that link up when they are close, like systems being connected. Small bright points carry data along the links.
const calm = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.particles').forEach(canvas => {
  const pen = canvas.getContext('2d'), area = canvas.parentElement, reach = 135, mouse_reach = 190;
  let width, height, dots = [], packets = [], mouse = null, visible = false, frame = 0, last = 0, next_packet = 0;

  function resize() {
    const box = area.getBoundingClientRect(), sharp = Math.min(devicePixelRatio || 1, 2);
    if (box.width === width && box.height === height) return;
    const old_width = width || box.width, old_height = height || box.height;
    width = box.width; height = box.height;
    canvas.width = width * sharp; canvas.height = height * sharp;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    dots.forEach(dot => { dot.x *= width / old_width; dot.y *= height / old_height; });
    const wanted = Math.min(95, Math.round(width * height / 9500));
    while (dots.length < wanted) {
      const way = Math.random() * Math.PI * 2, speed = 9 + Math.random() * 15;
      dots.push({ x: Math.random() * width, y: Math.random() * height, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed, size: 1.2 + Math.random() * 1.6 });
    }
    dots.length = wanted;
    packets = [];
    draw(0);
  }

  function line(a, b, strength) {
    pen.strokeStyle = `rgba(150, 185, 240, ${strength})`;
    pen.beginPath(); pen.moveTo(a.x, a.y); pen.lineTo(b.x, b.y); pen.stroke();
  }

  function draw(seconds) {
    pen.clearRect(0, 0, width, height);
    const links = [];
    for (const dot of dots) {
      dot.x += dot.vx * seconds; dot.y += dot.vy * seconds;
      if (dot.x < 0 || dot.x > width) { dot.vx *= -1; dot.x = Math.max(0, Math.min(width, dot.x)); }
      if (dot.y < 0 || dot.y > height) { dot.vy *= -1; dot.y = Math.max(0, Math.min(height, dot.y)); }
    }
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const far = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
        if (far < reach) { line(dots[i], dots[j], .55 * (1 - far / reach)); links.push([dots[i], dots[j]]); }
      }
      if (mouse) {
        const far = Math.hypot(dots[i].x - mouse.x, dots[i].y - mouse.y);
        if (far < mouse_reach) line(dots[i], mouse, .6 * (1 - far / mouse_reach));
      }
      pen.fillStyle = 'rgba(190, 212, 248, .7)';
      pen.beginPath(); pen.arc(dots[i].x, dots[i].y, dots[i].size, 0, 7); pen.fill();
    }
    next_packet -= seconds;
    if (seconds && next_packet <= 0 && links.length && packets.length < 9) {
      const [from, to] = links[Math.floor(Math.random() * links.length)];
      packets.push({ from, to, way: 0 });
      next_packet = .3;
    }
    pen.fillStyle = '#fff';
    packets = packets.filter(packet => {
      packet.way += seconds / 1.1;
      if (packet.way >= 1) return false;
      const { from, to, way } = packet;
      pen.beginPath(); pen.arc(from.x + (to.x - from.x) * way, from.y + (to.y - from.y) * way, 2.4, 0, 7); pen.fill();
      return true;
    });
  }

  function step(now) {
    draw(Math.min((now - last) / 1000, .05));
    last = now;
    frame = requestAnimationFrame(step);
  }
  // Moves only while it can be seen, so it doesn't use the battery for nothing.
  function start_or_stop() {
    cancelAnimationFrame(frame);
    if (visible && !calm.matches) { last = performance.now(); frame = requestAnimationFrame(step); }
  }

  new ResizeObserver(resize).observe(area);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start_or_stop(); }).observe(area);
  calm.addEventListener('change', start_or_stop);
  area.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const box = area.getBoundingClientRect();
    mouse = { x: e.clientX - box.left, y: e.clientY - box.top };
  });
  area.addEventListener('pointerleave', () => { mouse = null; });
});

// Parts further down rise into place when they are reached.
if (!calm.matches) {
  const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('seen');
    watcher.unobserve(entry.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.demo > *, .panel, .projects li, .skills dl > div, .jobs li, main h2').forEach(part => {
    if (part.closest('.panel, .demo') && part.tagName === 'H2') return;
    if (part.getBoundingClientRect().top < innerHeight) return;
    part.style.setProperty('--after', ([...part.parentElement.children].indexOf(part) % 2) * .1 + 's');
    part.classList.add('wait');
    watcher.observe(part);
  });
}
