// Drifting particle network behind the UI
(() => {
  const c = document.getElementById("bg"), x = c.getContext("2d");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let w, h, pts;
  const init = () => {
    w = c.width = innerWidth; h = c.height = innerHeight;
    const n = Math.min(90, Math.floor(w*h/16000));
    pts = Array.from({length:n}, () => ({x:Math.random()*w, y:Math.random()*h, vx:(Math.random()-.5)*.35, vy:(Math.random()-.5)*.35}));
  };
  const D = 130;
  const tick = () => {
    x.clearRect(0,0,w,h);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x<0||p.x>w) p.vx*=-1; if (p.y<0||p.y>h) p.vy*=-1;
      x.fillStyle = "rgba(39,240,255,.7)"; x.fillRect(p.x, p.y, 2, 2);
    }
    for (let i=0;i<pts.length;i++) for (let j=i+1;j<pts.length;j++) {
      const dx=pts[i].x-pts[j].x, dy=pts[i].y-pts[j].y, d=Math.hypot(dx,dy);
      if (d<D) { x.strokeStyle = `rgba(122,92,255,${(1-d/D)*.35})`; x.beginPath(); x.moveTo(pts[i].x,pts[i].y); x.lineTo(pts[j].x,pts[j].y); x.stroke(); }
    }
    requestAnimationFrame(tick);
  };
  addEventListener("resize", init); init(); tick();
})();
