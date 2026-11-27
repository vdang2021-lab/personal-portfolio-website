import { useEffect, useRef } from 'react';

import { createGalacticFilaments } from './galacticFilaments';

const groups = [
  [[.67,.38],[.71,.34],[.74,.36],[.78,.29]],
  [[.55,.57],[.58,.52],[.61,.53],[.65,.48],[.69,.49]],
  [[.51,.63],[.55,.6],[.59,.64],[.63,.58]]
];

function makeStars() {
  let seed = 45881;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  return Array.from({ length: 1850 }, () => ({
    x: random() * 1.12 - .06, y: random() * 1.24 - .12,
    radius: .32 + random() ** 6 * 1.05,
    alpha: .22 + random() ** 2 * .61,
    speed: .28 + random() * .66, phase: random() * Math.PI * 2,
    color: ['198,214,239','213,224,245','234,216,194'][Math.floor(random() * 3)]
  }));
}
const stars = makeStars();

function nextMeteor(start: number) {
  const rightward = Math.random() < .5;
  return {
    start: start + 12 + Math.random() * 13,
    duration: .76 + Math.random() * .56,
    x: rightward ? .26 + Math.random() * .39 : .58 + Math.random() * .30,
    y: .14 + Math.random() * .42,
    angle: (.20 + Math.random() * .43) * (rightward ? 1 : -1),
    direction: rightward ? 1 : -1,
    distance: .16 + Math.random() * .12,
    trail: Math.random() < .16 ? .45 : .24 + Math.random() * .12,
    brightness: .68 + Math.random() * .26,
  };
}

function drawMeteor(c: CanvasRenderingContext2D, meteor: ReturnType<typeof nextMeteor>, phase: number, width: number, height: number) {
  const distance = Math.min(width, height * 1.4) * meteor.distance;
  const angle = meteor.direction > 0 ? meteor.angle : Math.PI + meteor.angle;
  const length = distance * meteor.trail * Math.min(1, phase * 6);
  const light = meteor.brightness * Math.sin(Math.PI * phase) ** .85;
  c.save();
  c.translate(width * meteor.x + Math.cos(angle) * distance * phase,
    height * meteor.y + Math.sin(angle) * distance * phase);
  c.rotate(angle);
  const trail = c.createLinearGradient(-length, 0, 0, 0);
  trail.addColorStop(0, 'rgba(171,193,222,0)');
  trail.addColorStop(.63, `rgba(185,205,233,${light * .46})`);
  trail.addColorStop(1, `rgba(245,242,229,${light})`);
  c.fillStyle = trail;
  c.beginPath();
  c.moveTo(-length, 0);
  c.lineTo(0, -.95);
  c.quadraticCurveTo(2, 0, 0, .95);
  c.closePath();
  c.fill();
  const glow = c.createRadialGradient(0,0,0,0,0,6);
  glow.addColorStop(0, `rgba(240,241,232,${light})`);
  glow.addColorStop(.3, `rgba(207,222,244,${light * .45})`);
  glow.addColorStop(1, 'rgba(183,199,226,0)');
  c.fillStyle = glow;
  c.fillRect(-6,-6,12,12);
  c.restore();
}

export default function Starfield({ chapter, paused }: { chapter: number; paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dust = useRef<HTMLDivElement>(null);
  const gas = useRef<HTMLCanvasElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const scene = useRef(chapter);
  const pauseSky = useRef<(value: boolean) => void>(() => {});
  useEffect(() => { scene.current = chapter; }, [chapter]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const filaments = createGalacticFilaments(gas.current!);
    let frozen = false;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const far = document.createElement('canvas');
    let width = 1, height = 1, ratio = 1;
    let frame = 0, previous = 0, time = 0, lastChapter = scene.current, discovered = 0;
    let meteor = nextMeteor(0);
    let progress = 0;
    function resize() {
      width = canvas.clientWidth; height = canvas.clientHeight;
      ratio = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx!.setTransform(ratio,0,0,ratio,0,0);
      far.width = Math.round((width+100)*ratio);
      far.height = Math.round((height+160)*ratio);
      const layer = far.getContext('2d')!;
      layer.setTransform(ratio,0,0,ratio,50*ratio,80*ratio);
      for (const s of stars.slice(width < 650 ? 1000 : 130)) {
        layer.fillStyle = `rgba(${s.color},${s.alpha})`;
        layer.beginPath(); layer.arc(s.x*width,s.y*height,s.radius,0,2*Math.PI); layer.fill();
      }
      paint();
    }
    function paint() {
      const still = media.matches;
      if (!frozen) {
        progress = still ? 0 : Math.max(0, Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight-height)));
      }
      const dx = still ? 0 : Math.sin(time*.019)*10 + progress*18;
      const dy = still ? 0 : Math.sin(time*.026)*7 - progress*54;
      dust.current!.style.transform = `translate3d(${dx*.56}px,${dy*.49}px,0) scale(${1.012 + .008*Math.sin(time*.016)})`;
      dust.current!.style.opacity = String(.95 + .05*Math.sin(time*.034 + progress*2));
      // A translucent filament follows the same dust lane on a slower current.
      filaments?.draw(time);
      const current = Math.sin(time * .044 + .8) + .4 * Math.sin(time * .079);
      veil.current!.style.transform = `translate3d(${dx*.48 + current*6.5}px,${dy*.43 - current*3.5}px,0) scale(1.017)`;
      veil.current!.style.opacity = String(.28 + .06 * Math.sin(time*.102) + .022 * Math.sin(time*.173 + 1.2));
      const c = ctx!;
      c.clearRect(0,0,width,height);
      c.drawImage(far,-50+dx*.38,-80+dy*.45,far.width/ratio,far.height/ratio);
      c.save();
      c.translate(dx,dy);
      const count = width < 650 ? 54 : 130;
      for (let i=0;i<count;i++) {
        const s = stars[i];
        const depth = .15 + s.radius * .25;
        const x = s.x*width + dx*depth, y = s.y*height + dy*depth;
        const beacon = i % 9 === 0;
        const wave = .5 + .34 * Math.sin(time * (s.speed + .39) + s.phase)
          + .16 * Math.sin(time * s.speed * 1.73 - s.phase);
        const light = beacon ? .23 + .75 * wave : s.alpha * (.30 + .70 * wave);
        let color = s.color;
        if (beacon) {
          // Only the nearest stars resolve into a luminous core and a soft halo.
          const tint = Math.round(12 * Math.sin(time * s.speed * .49 + s.phase));
          color = `${224 + tint},226,${242 - tint}`;
          const halo = 4.5 + 7.5 * wave;
          const glow = c.createRadialGradient(x,y,0,x,y,halo);
          glow.addColorStop(0,`rgba(${color},${light*.90})`);
          glow.addColorStop(.28,`rgba(${color},${light*.39})`);
          glow.addColorStop(.62,`rgba(${color},${light*.07})`);
          glow.addColorStop(1,`rgba(${color},0)`);
          c.fillStyle=glow; c.fillRect(x-halo,y-halo,halo*2,halo*2);
        }
        const radius = beacon ? 1.04 + wave * 1.05 : s.radius + .15 + wave * .32;
        c.fillStyle=`rgba(${color},${light})`;
        c.beginPath(); c.arc(x,y,radius,0,Math.PI*2); c.fill();
      }
      if (lastChapter !== scene.current) { lastChapter = scene.current; discovered = time; }
      const age = time-discovered;
      const bloom = still ? 0 : Math.max(0, Math.min(1, age/2.3, (8-age)/3));
      groups.forEach((group,index) => {
        const lit = index === lastChapter ? bloom : 0;
        group.forEach(([x,y],i) => {
          c.fillStyle=`rgba(216,230,255,${.64+lit*.33})`;
          c.beginPath(); c.arc(x*width,y*height,1+lit*.6,0,Math.PI*2); c.fill();
          if (!i || !lit) return;
          const fraction = Math.max(0,Math.min(1,(age-.75-(i-1)*.48)/1.35));
          const [px,py] = group[i-1];
          c.strokeStyle=`rgba(207,220,239,${lit*.26})`; c.lineWidth=.7;
          c.beginPath(); c.moveTo(px*width,py*height);
          c.lineTo((px+(x-px)*fraction)*width,(py+(y-py)*fraction)*height); c.stroke();
        });
      });
      c.restore();
      const phase = (time - meteor.start) / meteor.duration;
      if (!still && phase > 0 && phase < 1) drawMeteor(c, meteor, phase, width, height);
      if (phase >= 1) meteor = nextMeteor(meteor.start);
    }
    function tick(now: number) {
      if (frozen || media.matches || document.hidden) return;
      if (now-previous >= 33) {
        if (previous) time += Math.min(.1,(now-previous)/1000);
        previous=now; paint();
      }
      frame=requestAnimationFrame(tick);
    }
    function restart() {
      cancelAnimationFrame(frame); previous=0;
      if (!frozen) paint();
      if (!document.hidden && !media.matches && !frozen) frame=requestAnimationFrame(tick);
    }
    pauseSky.current = value => { frozen = value; restart(); };
    resize(); restart();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    document.addEventListener('visibilitychange',restart);
    media.addEventListener('change',restart);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      filaments?.dispose();
      document.removeEventListener('visibilitychange',restart);
      media.removeEventListener('change',restart);
    };
  }, []);
  useEffect(() => { pauseSky.current(paused); }, [paused]);
  return <div className="universe" aria-hidden="true"><div className="dust" ref={dust}/><div className="dust dust-veil" ref={veil}><canvas ref={gas} style={{ visibility: 'hidden' }}/></div><canvas ref={ref}/></div>;
}
