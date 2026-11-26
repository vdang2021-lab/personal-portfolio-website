import { useEffect, useRef, useState } from 'react';
import Starfield from '../components/Starfield';
import './atlas.css';

const chapters = ['Home', 'Work', 'Contact'];

export default function Home() {
  const main = useRef<HTMLElement>(null);
  const [chapter, setChapter] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const sections = [...main.current!.querySelectorAll('section')];
    let frame = 0;
    function update() {
      frame = 0;
      let active = 0;
      sections.forEach((section, i) => {
        const top = section.getBoundingClientRect().top;
        if (top < innerHeight * .49) active = i;
        section.style.setProperty('--reveal', String(Math.max(.16, Math.min(1, (innerHeight - top) / (innerHeight * .27)))));
      });
      setChapter(active);
    }
    function queue() { if (!frame) frame = requestAnimationFrame(update); }
    const observer = new ResizeObserver(queue);
    observer.observe(main.current!);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'instant' });
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);

  return <div className="night">
    <Starfield chapter={chapter} paused={paused}/>
    <a className="skip-night" href="#story">Skip to content</a>
    <header><nav aria-label="Main navigation">{chapters.map((name, i) =>
      <a key={name} href={'#' + name.toLowerCase()} aria-current={chapter === i ? 'location' : undefined}>{name}</a>
    )}</nav></header>
    <main ref={main} id="story">
      <section id="home">
        <h1>Vinny Dang</h1>
        <p className="role">Data Analyst | AI &amp; Analytics Engineering</p>
        <p>Hey, I'm Vinny! I'm a data analyst at Triumph Financial, where I build AI-powered analytics workflows and help teams use them across payments, marketing, and sales.</p>
        <p>My work spans business intelligence, applied machine learning, and helping analysts adopt AI in their day-to-day work. Before Triumph, I worked in marketing analytics at Marcus Thomas and started my career in audit at Grant Thornton.</p>
      </section>
      <section id="work" aria-labelledby="work-heading">
        <h2 id="work-heading" className="sr-only">Work</h2>
        <p>Currently at Triumph Financial, working across analytics, AI development, and business intelligence.</p>
        <p>Previously at Marcus Thomas and Grant Thornton, with experience spanning marketing analytics and financial auditing.</p>
        <a href="/vinny-dang-resume.pdf">View résumé</a>
      </section>
      <section id="contact">
        <h2>Get In Touch</h2>
        <p>Feel free to reach out, always open to connecting.</p>
        <p><a href="mailto:vdang2021@gmail.com">vdang2021@gmail.com</a></p>
        <div className="contact-links">
          <a href="https://www.linkedin.com/in/vincent-dangg">LinkedIn (/vincent-dangg)</a>
          <a href="https://x.com/vinnnnnyd">X (@vinnnnnyd)</a>
          <a href="/vinny-dang-resume.pdf" download>Resume</a>
        </div>
      </section>
    </main>
    <button className="sky-control" type="button" aria-pressed={paused} aria-label="Pause sky motion" onClick={() => setPaused(!paused)}>{paused ? 'Resume sky' : 'Pause sky'}</button>
  </div>;
}
