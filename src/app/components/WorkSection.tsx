import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import dewalt from '../../assets/work-brands/dewalt.png';
import craftsman from '../../assets/work-brands/craftsman.png';
import dexcom from '../../assets/work-brands/dex.svg';
import irwin from '../../assets/work-brands/irwin.png';
import jeff from '../../assets/work-brands/jeff.png';
import lenox from '../../assets/work-brands/lenox.png';
import gold from '../../assets/work-brands/gold.png';
import './work.css';

const companies = {
  triumph: 'Triumph Financial',
  marcus: 'Marcus Thomas',
  grant: 'Grant Thornton',
};
type Company = keyof typeof companies;
const brands = [
  ['DEWALT', dewalt], ['CRAFTSMAN', craftsman], ['Dexcom', dexcom],
  ['IRWIN', irwin], ["Jeff Ruby's", jeff], ['LENOX', lenox], ['Gold Star Chili', gold],
];

export default function WorkSection({ onExpansionChange }: { onExpansionChange: (open: boolean) => void }) {
  const [selected, setSelected] = useState<Company | null>(null);
  const strip = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    onExpansionChange(selected !== null);
    if (selected === 'marcus') strip.current?.scrollTo({left: 0, behavior: 'instant'});
  }, [selected, onExpansionChange]);

  function trigger(id: Company) {
    return <button type="button" className="company-name" aria-expanded={selected === id}
      aria-controls={'work-' + id} onClick={() => setSelected(current => current === id ? null : id)}>
      {companies[id]}
    </button>;
  }

  function disclosure(id: Company, children: ReactNode) {
    const open = selected === id;
    return <div className="work-reveal" id={'work-' + id} data-open={open} aria-hidden={!open}>
      <div className="work-clip"><div className="work-content">{children}</div></div>
    </div>;
  }

  return <section id="work" aria-labelledby="work-heading">
    <h2 id="work-heading" className="sr-only">Work</h2>
    <p>Currently at <span className="company-phrase">{trigger('triumph')},</span> working across analytics, AI development, and business intelligence.</p>
    {disclosure('triumph', <p>A financial technology company building a modern, secure network for freight transactions. Triumph connects brokers, carriers, shippers, and factors to make freight payments and information more transparent, efficient, and reliable.</p>)}
    <p>Previously at {trigger('marcus')} and <span className="company-phrase">{trigger('grant')},</span> with experience spanning marketing analytics and financial auditing.</p>
    {disclosure('marcus', <>
      <p>An independent advertising agency where I worked on marketing analytics for brands including DEWALT, CRAFTSMAN, Dexcom, IRWIN, Jeff Ruby's, LENOX, and Gold Star Chili.</p>
      <figure className="brand-collection">
        <figcaption id="brand-caption">Selected brands I supported at Marcus Thomas.</figcaption>
        <ul className="brand-strip" ref={strip} aria-labelledby="brand-caption" tabIndex={selected === 'marcus' ? 0 : -1}>
          {brands.map(([name, src], index) => <li key={name} data-brand={name}>
            <img src={src} alt={name} style={{transitionDelay: selected === 'marcus' ? (70 + index * 32) + 'ms' : '0ms'}} />
          </li>)}
        </ul>
      </figure>
    </>)}
    {disclosure('grant', <p>A global accounting and advisory firm where I began my career in financial auditing, working with financial reporting, internal controls, and risk assessment.</p>)}
    <a href="/vinny-dang-resume.pdf">View résumé</a>
  </section>;
}
