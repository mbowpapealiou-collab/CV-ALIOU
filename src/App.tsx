import React, { useEffect, useRef, useState } from 'react';
import {
  DRIVE_URL,
  EMAIL,
  expertiseCards,
  languageLogos,
  LINKEDIN_URL,
  LogoItem,
  methodSteps,
  navLinks,
  organizationLogos,
  parcoursItems,
  PHONE_DISPLAY,
  PHONE_HREF,
  PORTRAIT_SRC,
  projects,
  regiesLogos,
  services,
  socialLogos,
  toolLogos,
  videoLogos,
  WHATSAPP_URL,
} from './data/newPortfolioData';

function Marquee({
  items,
  repeat = 1,
  className = '',
}: {
  items: LogoItem[];
  repeat?: number;
  className?: string;
}) {
  const repeated: Array<LogoItem & { isDup: boolean }> = [];
  for (let r = 0; r < repeat; r += 1) {
    items.forEach((item) => {
      repeated.push({ ...item, isDup: r > 0 });
    });
  }

  return (
    <div className={`marquee-track ${className}`}>
      <div className="marquee-inner">
        <div className="marquee-set">
          {repeated.map((item, idx) => (
            <figure
              key={`${item.alt}-${idx}`}
              className={`logo-figure ${item.isDup ? 'logo-dup' : ''}`}
              aria-hidden={item.isDup || undefined}
            >
              <img src={item.src} alt={item.alt} loading="lazy" />
              <figcaption>{item.label}</figcaption>
            </figure>
          ))}
        </div>
        <div className="marquee-set marquee-set-dup" aria-hidden="true">
          {repeated.map((item, idx) => (
            <figure
              key={`${item.alt}-dup-${idx}`}
              className={`logo-figure ${item.isDup ? 'logo-dup' : ''}`}
            >
              <img src={item.src} alt={item.alt} loading="lazy" />
              <figcaption>{item.label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

function MagneticLink({
  href,
  children,
  external = false,
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const tx = (e.clientX - r.left - r.width / 2) * 0.15;
    const ty = (e.clientY - r.top - r.height / 2) * 0.3;
    el.style.transform = `translate(${tx}px, ${ty}px)`;
  };

  const handlePointerLeave = () => {
    if (ref.current) {
      ref.current.style.transform = '';
    }
  };

  return (
    <a
      ref={ref}
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="portfolio-btn"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </a>
  );
}

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }

    let rafId = 0;
    let start: number | null = null;
    setValue(0);

    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / 1500, 1);
      setValue(Math.round(target * progress));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  return (
    <b className="block font-[Anton,Impact,sans-serif] text-[2.4rem] sm:text-[3rem] font-normal leading-none text-[#10b981]">
      {value}
      {suffix}
    </b>
  );
}

const firstNameChars = ['A', 'l', 'i', 'o', 'u'];
const lastNameChars = ['M', 'b', 'o', 'w', '.'];

export default function App() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal-up, .portfolio-row').forEach((el) => {
        el.classList.add('is-visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );

    const targets = document.querySelectorAll('.reveal-up, .portfolio-row');
    targets.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <>
      <nav className="fixed inset-x-0 top-0 z-50 flex items-center justify-between sm:justify-center gap-[6px] sm:gap-[18px] px-3 sm:px-[14px] py-[14px] bg-[#020617dd] text-[clamp(11px,3.5vw,14px)] sm:text-[14px]">
        {navLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="text-inherit no-underline whitespace-nowrap hover:text-[#fbbf24] transition-colors"
          >
            {link.label}
          </a>
        ))}
      </nav>

      <main>
        {/* HERO */}
        <section id="hero" className="portfolio-section portfolio-hero">
          <div className="portfolio-stage">
            <div className="portfolio-aura" aria-hidden="true" />
            <div className="portfolio-giant-wrap" aria-hidden="true">
              <span className="portfolio-giant">Portfolio</span>
              <span className="portfolio-giant-outline">Portfolio</span>
            </div>
            <img
              src={PORTRAIT_SRC}
              alt="Aliou Mbow"
              className="portfolio-portrait"
            />
          </div>

          <div className="portfolio-hero-content">
            <p className="font-bold text-[1.25rem] sm:text-[1.4rem]">Bonjour, je suis</p>

            <h1
              aria-label="Aliou Mbow"
              className="text-[clamp(3.6rem,15vw,11.5rem)]"
            >
              <span className="hero-word">
                {firstNameChars.map((ch, i) => (
                  <span
                    key={`f-${i}`}
                    className="hero-char"
                    style={{ '--i': i } as React.CSSProperties}
                  >
                    {ch}
                  </span>
                ))}
              </span>{' '}
              <span className="hero-word">
                {lastNameChars.map((ch, i) => (
                  <span
                    key={`l-${i}`}
                    className="hero-char"
                    style={{ '--i': i + 5 } as React.CSSProperties}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            </h1>

            <p className="font-bold text-[#fbbf24] text-[0.98rem] sm:text-[1.05rem] mt-2">
              Management Informatisé des Organisations, marketing digital et community management.
            </p>

            <div>
              <MagneticLink href={DRIVE_URL} external>
                Voir mes projets
              </MagneticLink>
              <MagneticLink href={WHATSAPP_URL} external>
                M’écrire sur WhatsApp
              </MagneticLink>
            </div>

            <div className="portfolio-hero-stats flex flex-wrap gap-6 sm:gap-10 mt-10 sm:mt-14">
              <div>
                <b className="block font-[Anton,Impact,sans-serif] text-[2.2rem] sm:text-[3rem] font-normal leading-none text-[#10b981]">
                  3e
                </b>
                année de MIO
              </div>
              <div>
                <AnimatedCounter target={3} />
                commissions
              </div>
              <div>
                <AnimatedCounter target={10} suffix="+" />
                outils et bases
              </div>
            </div>
          </div>
        </section>

        {/* À PROPOS */}
        <section id="apropos" className="portfolio-section bg-[#0b1224]">
          <h2 className="text-[clamp(3rem,9vw,7rem)] mb-10">À propos</h2>
          <p className="reveal-up">
            Étudiant en 3ème année de MIO à l’Université Iba Der Thiam de Thiès, à l’intersection
            du management, de l’informatique de gestion et de la communication numérique. Rigoureux
            et autonome, je cherche une opportunité en management, gestion ou marketing digital.
          </p>
        </section>

        {/* EXPERTISE */}
        <section id="expertise" className="portfolio-section">
          <h2 className="text-[clamp(3rem,9vw,7rem)] mb-10">Expertise</h2>

          <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
            {expertiseCards.map((card) => (
              <div key={card.title} className="portfolio-card reveal-up">
                <h3 className="text-[1.8rem] mb-2">{card.title}</h3>
                <p>{card.description}</p>
              </div>
            ))}
          </div>

          <h3 className="text-[1.8rem] mt-10 mb-4">Régies publicitaires</h3>
          <Marquee items={regiesLogos} repeat={3} className="expertise-marquee" />

          <h3 className="text-[1.8rem] mt-10 mb-4">Réseaux sociaux</h3>
          <Marquee items={socialLogos} className="expertise-marquee" />

          <h3 className="text-[1.8rem] mt-10 mb-4">Montage vidéo et motion design</h3>
          <Marquee items={videoLogos} repeat={4} className="expertise-marquee" />

          <h3 className="text-[1.8rem] mt-10 mb-4">Outils</h3>
          <Marquee items={toolLogos} className="expertise-marquee" />
        </section>

        {/* LANGAGES */}
        <section id="langages" className="portfolio-section-compact bg-[#0b1224]">
          <h2 className="text-[2.2rem] mb-10">Langages</h2>
          <Marquee items={languageLogos} />
        </section>

        {/* ORGANISATIONS */}
        <section id="organisations" className="portfolio-section-compact bg-[#0b1224]">
          <h2 className="text-[2.2rem] mb-10">Entreprise, associations et formation</h2>
          <Marquee items={organizationLogos} className="marquee-slow" />
        </section>

        {/* SERVICES */}
        <section id="services" className="portfolio-section">
          <h2 className="text-[clamp(3rem,9vw,7rem)] mb-10">Services</h2>
          {services.map((service) => (
            <article key={service.title} className="portfolio-row">
              <div className="portfolio-mask">
                <img src={service.image} alt={service.alt} loading="lazy" />
              </div>
              <div>
                <h3 className="text-[1.8rem] mb-2">{service.title}</h3>
                <p>{service.description}</p>
              </div>
            </article>
          ))}
        </section>

        {/* PROJETS */}
        <section id="projets" className="portfolio-section bg-[#0b1224]">
          <h2 className="text-[clamp(3rem,9vw,7rem)] mb-10">Projets</h2>
          <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
            {projects.map((project) => (
              <a
                key={project.title}
                href={project.href}
                target="_blank"
                rel="noopener noreferrer"
                className="portfolio-card reveal-up"
              >
                <h3 className="text-[1.8rem] mb-2">{project.title}</h3>
                <p>{project.description}</p>
                <b className="block mt-4 text-[#fbbf24]">Voir sur Drive</b>
              </a>
            ))}
          </div>
        </section>

        {/* PARCOURS */}
        <section id="parcours" className="portfolio-section">
          <h2 className="text-[clamp(3rem,9vw,7rem)] mb-10">Parcours</h2>
          <ul className="list-none p-0">
            {parcoursItems.map((item) => (
              <li
                key={`${item.title}-${item.org}`}
                className="reveal-up border-t border-[#334155] py-6"
              >
                <span className="text-[#fbbf24]">{item.tag}</span>
                <h3 className="text-[1.8rem]">{item.title}</h3>
                <p>{item.org}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* MA MÉTHODE */}
        <section id="methode" className="portfolio-section bg-[#9a3412]">
          <h2 className="text-[clamp(3rem,9vw,7rem)] mb-10">Ma méthode</h2>
          <ol className="list-none p-0 grid gap-4 grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
            {methodSteps.map((step) => (
              <li key={step.number} className="reveal-up">
                <i className="text-[5rem] opacity-50 block">{step.number}</i>
                <h3 className="text-[1.8rem]">{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* CONTACT */}
        <section id="contact" className="portfolio-section">
          <h2 className="text-[clamp(3rem,9vw,7rem)] mb-10">Travaillons ensemble</h2>
          <p>Dakar et Thiès, Sénégal</p>
          <div>
            <MagneticLink href={`mailto:${EMAIL}`}>{EMAIL}</MagneticLink>
            <MagneticLink href={PHONE_HREF}>{PHONE_DISPLAY}</MagneticLink>
            <MagneticLink href={LINKEDIN_URL} external>
              LinkedIn
            </MagneticLink>
          </div>
        </section>
      </main>
    </>
  );
}
