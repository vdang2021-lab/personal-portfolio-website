import { createRenderer, type Layout, type View } from './renderer';

type Settings = { view: View; chapter: number; expanded: boolean; paused: boolean };

function framing({ chapter, expanded, view }: Settings) {
  const work = chapter === 1;
  return {
    size: work ? (expanded ? .53 : .74) : chapter === 2 ? .92 : 1,
    intensity: work ? (expanded ? .25 : .54) : chapter === 2 ? .93 : 1,
    elevation: view.elevation,
  };
}

export function startScene(canvas: HTMLCanvasElement, initial: Settings, unavailable: (failed: boolean) => void) {
  let renderer: ReturnType<typeof createRenderer> | undefined;
  let settings = initial;
  let current = framing(initial);
  let from = current;
  let target = current;
  let progress = 1;
  let frame = 0;
  let time = 0;
  let last = 0;
  let frames = 0;
  let elapsed = 0;
  let quality = 1;
  let width = 0, height = 0, textRight = 0, textBottom = 0, roleTop = 0;
  const home = document.querySelector<HTMLElement>('#home')!;
  const lastLine = home.querySelector<HTMLElement>('p:last-child')!;

  function layout(): Layout {
    const portrait = width-textRight < 210 || (height > 590 && textRight > width*.56);
    const ratio = Math.min(devicePixelRatio, portrait ? 2 : 1.6, Math.sqrt(2800000/(width*height))) * quality;
    const gap = height - 60 - textBottom;
    // When there is no space below the last line, use the open area
    // to the right of the name and above the role.
    const compact = portrait && gap < 56;
    const size = compact ? Math.min(width*.20, roleTop*.42)
      : portrait ? Math.min(width*.39, gap*.53)
      : Math.min(height*.30, (width-textRight)*.36);
    const scale = size / 10.4 * current.size;
    const cx = compact ? .74 : portrait ? .54 - size*.17/width : Math.max(.72, .5 + textRight/width*.52) - size*.19/width;
    const top = compact ? roleTop*.63 : portrait ? textBottom + gap*.52 : .50*height;
    return {
      width: Math.max(1,Math.round(width*ratio)), height: Math.max(1,Math.round(height*ratio)),
      scale: scale*ratio, intensity: current.intensity, cx, cy: 1-top/height, portrait, compact,
      veil: compact ? [.52, .69] : portrait ? [textBottom/height, (top-size*.39)/height] :
        [textRight/width, Math.min(cx, (textRight+width*.15)/width)],
    };
  }

  function schedule() {
    if (!frame && renderer && !document.hidden && width && height) frame = requestAnimationFrame(draw);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    textRight = home.getBoundingClientRect().right;
    roleTop = home.querySelector('.role')!.getBoundingClientRect().top - home.getBoundingClientRect().top;
    textBottom = lastLine.getBoundingClientRect().bottom - home.getBoundingClientRect().top;
    schedule();
  }

  function draw(now: number) {
    frame = 0;
    const dt = last ? (now-last)/1000 : 0;
    last = now;
    if (!settings.paused) {
      time += Math.min(.08,dt);
      progress = Math.min(1,progress + Math.min(.08,dt)/1.25);
      // Use sustained frame cost, ignoring startup and camera transitions.
      if (progress === 1 && dt > 0) {
        frames++;
        elapsed += dt;
        if (elapsed >= 1.5) {
          const rate = frames/elapsed;
          if (rate < 47) quality = Math.max(.57,quality*.84);
          else if (rate > 57) quality = Math.min(1,quality+.04);
          frames = elapsed = 0;
        }
      }
    }
    const t = progress*progress*(3-2*progress);
    current = {
      size: from.size + (target.size-from.size)*t,
      intensity: from.intensity + (target.intensity-from.intensity)*t,
      elevation: from.elevation + (target.elevation-from.elevation)*t,
    };
    try {
      renderer!.draw({ ...settings.view, elevation: current.elevation }, layout(), time);
    } catch (error) {
      fail(error);
      return;
    }
    if (!settings.paused) schedule();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = last = frames = elapsed = 0;
  }
  function visibility() {
    stop();
    if (!document.hidden) resize();
  }
  function fail(error: unknown) {
    stop();
    renderer?.dispose();
    renderer = undefined;
    unavailable(true);
    console.warn('Using the static portfolio sky.', error);
  }
  function lost(event: Event) {
    event.preventDefault();
    stop();
    renderer = undefined;
    unavailable(true);
  }
  function init() {
    try {
      renderer = createRenderer(canvas);
      unavailable(false);
      resize();
    } catch (error) { fail(error); }
  }

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', init);
  document.addEventListener('visibilitychange', visibility);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(lastLine);
  init();

  return {
    update(next: Settings) {
      const chapterChanged = next.chapter !== settings.chapter ||
        (next.chapter === 1 && next.expanded !== settings.expanded);
      if (chapterChanged) {
        from = current;
        target = framing(next);
        progress = next.paused ? 1 : 0;
      } else if (next.view.elevation !== settings.view.elevation) {
        from = { ...from, elevation: next.view.elevation };
        target = { ...target, elevation: next.view.elevation };
      }
      if (next.paused !== settings.paused) stop();
      settings = next;
      schedule();
    },
    dispose() {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', init);
      renderer?.dispose();
    },
  };
}
