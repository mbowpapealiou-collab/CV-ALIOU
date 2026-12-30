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
  reverse = false,
}: {
  items: LogoItem[];
  repeat?: number;
  className?: string;
  reverse?: boolean;
}) {
  const repeated: Array<LogoItem & { isDup: boolean }> = [];
  for (let r = 0; r < repeat; r += 1) {
    items.forEach((item) => {
      repeated.push({ ...item, isDup: r > 0 });
    });
  }

  return (
    <div className={`marquee-track ${reverse ? 'marquee-reverse' : ''} ${className}`}>
      <div className="marquee-inner">
        <div className="marquee-set">
          {repeated.map((item, idx) => (
            <figure
              key={`${item.alt}-${idx}`}
              className={`logo-figure ${item.isDup ? 'logo-dup' : ''}`}
              aria-hidden={item.isDup || undefined}
            >
              <div className="logo-img-box">
                <img src={item.src} alt={item.alt} loading="lazy" />
              </div>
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
              <div className="logo-img-box">
                <img src={item.src} alt={item.alt} loading="lazy" />
              </div>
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
      <span className="portfolio-btn-label">{children}</span>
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
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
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

function SectionBackdrop({
  word,
  variant = 'default',
}: {
  word: string;
  variant?: 'default' | 'warm' | 'compact';
}) {
  return (
    <div
      className={`section-motion-bg section-motion-bg--${variant}`}
      aria-hidden="true"
    >
      <div className="section-aura" />
      <div className="section-giant-wrap">
        <span className="section-giant">{word}</span>
        <span className="section-giant-outline">{word}</span>
      </div>
    </div>
  );
}

function SectionHeading({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="section-heading-wrap reveal-title">
      <h2 className={`section-heading-text ${className}`}>{children}</h2>
      <span className="section-heading-bar" aria-hidden="true" />
    </div>
  );
}

const firstNameChars = ['A', 'l', 'i', 'o', 'u'];
const lastNameChars = ['M', 'b', 'o', 'w', '.'];

export default function App() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('#hero');

  useEffect(() => {
    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
      setScrollProgress(progress);

      const sections = Array.from(document.querySelectorAll<HTMLElement>('main section[id]'));
      const marker = scrollTop + window.innerHeight * 0.35;
      let current = '#hero';
      for (const sec of sections) {
        if (sec.offsetTop <= marker) {
          current = `#${sec.id}`;
        }
      }
      setActiveSection(current);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  useEffect(() => {
    const revealSelector = '.reveal-up, .reveal-title, .portfolio-row';
    const ambientSelector = '.section-motion-bg';

    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll(`${revealSelector}, ${ambientSelector}`).forEach((el) => {
        el.classList.add('is-visible');
      });
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    const ambientObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-visible', entry.isIntersecting);
        });
      },
      { threshold: 0.02 }
    );

    document.querySelectorAll(revealSelector).forEach((el) => revealObserver.observe(el));
    document.querySelectorAll(ambientSelector).forEach((el) => ambientObserver.observe(el));

    return () => {
      revealObserver.disconnect();
      ambientObserver.disconnect();
    };
  }, []);

  return (
    <>
      <nav className="portfolio-nav fixed inset-x-0 top-0 z-50 flex items-center justify-between sm:justify-center gap-[6px] sm:gap-[18px] px-3 sm:px-[14px] pb-[14px] text-[clamp(10.5px,3.2vw,14px)] sm:text-[14px]">
        {navLinks.map((link) => {
          const isActive = activeSection === link.href;
          return (
            <a
              key={link.href}
              href={link.href}
              className={`nav-link whitespace-nowrap transition-colors ${
                isActive ? 'is-active text-[#fbbf24]' : 'text-inherit hover:text-[#fbbf24]'
              }`}
            >
              {link.label}
            </a>
          );
        })}
        <span
          className="scroll-progress-bar"
          aria-hidden="true"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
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
            <p className="hero-fade hero-fade-1 font-bold text-[1.25rem] sm:text-[1.4rem]">
              Bonjour, je suis
            </p>

            <h1
              aria-label="Aliou Mbow"
              className="text-[clamp(3.2rem,14vw,11.5rem)]"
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

            <p className="hero-fade hero-fade-2 font-bold text-[#fbbf24] text-[0.98rem] sm:text-[1.05rem] mt-2">
              Management Informatisé des Organisations, marketing digital et community management.
            </p>

            <div className="hero-fade hero-fade-3">
              <MagneticLink href={DRIVE_URL} external>
                Voir mes projets
              </MagneticLink>
              <MagneticLink href={WHATSAPP_URL} external>
                M’écrire sur WhatsApp
              </MagneticLink>
            </div>

            <div className="hero-fade hero-fade-4 portfolio-hero-stats flex flex-wrap gap-6 sm:gap-10 mt-10 sm:mt-14">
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
        <section id="apropos" className="portfolio-section motion-section bg-[#0b1224]">
          <SectionBackdrop word="À propos" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(3rem,9vw,7rem)]">À propos</SectionHeading>
            <div className="about-statement reveal-up">
              <span className="about-accent-line" aria-hidden="true" />
              <p className="text-[1.08rem] sm:text-[1.22rem] leading-relaxed max-w-[780px]">
                Étudiant en 3ème année de MIO à l’Université Iba Der Thiam de Thiès, à l’intersection
                du management, de l’informatique de gestion et de la communication numérique. Rigoureux
                et autonome, je cherche une opportunité en management, gestion ou marketing digital.
              </p>
            </div>
          </div>
        </section>

        {/* EXPERTISE */}
        <section id="expertise" className="portfolio-section motion-section">
          <SectionBackdrop word="Expertise" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(2.5rem,9vw,7rem)]">Expertise</SectionHeading>

            <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))]">
              {expertiseCards.map((card, i) => (
                <div
                  key={card.title}
                  className="portfolio-card reveal-up"
                  style={{ '--delay': `${i * 110}ms` } as React.CSSProperties}
                >
                  <h3 className="text-[1.8rem] mb-2">{card.title}</h3>
                  <p>{card.description}</p>
                </div>
              ))}
            </div>

            <div className="expertise-group reveal-up" style={{ '--delay': '80ms' } as React.CSSProperties}>
              <h3 className="expertise-subtitle text-[clamp(1.25rem,4.5vw,1.8rem)] mt-10 sm:mt-12 mb-3">
                Régies publicitaires
              </h3>
              <Marquee items={regiesLogos} repeat={3} className="expertise-marquee" />
            </div>

            <div className="expertise-group reveal-up" style={{ '--delay': '120ms' } as React.CSSProperties}>
              <h3 className="expertise-subtitle text-[clamp(1.25rem,4.5vw,1.8rem)] mt-8 sm:mt-10 mb-3">
                Réseaux sociaux
              </h3>
              <Marquee items={socialLogos} className="expertise-marquee" reverse />
            </div>

            <div className="expertise-group reveal-up" style={{ '--delay': '160ms' } as React.CSSProperties}>
              <h3 className="expertise-subtitle text-[clamp(1.25rem,4.5vw,1.8rem)] mt-8 sm:mt-10 mb-3">
                Montage vidéo et motion design
              </h3>
              <Marquee items={videoLogos} repeat={4} className="expertise-marquee" />
            </div>

            <div className="expertise-group reveal-up" style={{ '--delay': '200ms' } as React.CSSProperties}>
              <h3 className="expertise-subtitle text-[clamp(1.25rem,4.5vw,1.8rem)] mt-8 sm:mt-10 mb-3">
                Outils
              </h3>
              <Marquee items={toolLogos} className="expertise-marquee" reverse />
            </div>
          </div>
        </section>

        {/* LANGAGES */}
        <section id="langages" className="portfolio-section-compact motion-section bg-[#0b1224]">
          <SectionBackdrop word="Langages" variant="compact" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(1.85rem,6vw,2.8rem)]">Langages</SectionHeading>
            <Marquee items={languageLogos} />
          </div>
        </section>

        {/* ORGANISATIONS */}
        <section id="organisations" className="portfolio-section-compact motion-section bg-[#0b1224]">
          <SectionBackdrop word="Organisations" variant="compact" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(1.85rem,6vw,2.8rem)]">
              Entreprise, associations et formation
            </SectionHeading>
            <Marquee items={organizationLogos} className="marquee-slow" reverse />
          </div>
        </section>

        {/* SERVICES */}
        <section id="services" className="portfolio-section motion-section">
          <SectionBackdrop word="Services" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(3rem,9vw,7rem)]">Services</SectionHeading>
            {services.map((service, i) => (
              <article
                key={service.title}
                className={`portfolio-row ${i % 2 === 1 ? 'is-alt' : ''}`}
                style={{ '--delay': `${i * 80}ms` } as React.CSSProperties}
              >
                <div className="portfolio-mask">
                  <img src={service.image} alt={service.alt} loading="lazy" />
                </div>
                <div className="service-copy">
                  <span className="service-index" aria-hidden="true">
                    0{i + 1}
                  </span>
                  <h3 className="text-[1.8rem] mb-2">{service.title}</h3>
                  <p>{service.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* PROJETS */}
        <section id="projets" className="portfolio-section motion-section bg-[#0b1224]">
          <SectionBackdrop word="Projets" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(2.5rem,9vw,7rem)]">Projets</SectionHeading>
            <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))]">
              {projects.map((project, i) => (
                <a
                  key={project.title}
                  href={project.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="portfolio-card project-card reveal-up"
                  style={{ '--delay': `${i * 110}ms` } as React.CSSProperties}
                >
                  <h3 className="text-[1.8rem] mb-2">{project.title}</h3>
                  <p>{project.description}</p>
                  <b className="project-cta block mt-4 text-[#fbbf24]">
                    Voir sur Drive <span className="project-arrow" aria-hidden="true">→</span>
                  </b>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* PARCOURS */}
        <section id="parcours" className="portfolio-section motion-section">
          <SectionBackdrop word="Parcours" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(3rem,9vw,7rem)]">Parcours</SectionHeading>
            <ul className="parcours-list list-none p-0">
              {parcoursItems.map((item, i) => (
                <li
                  key={`${item.title}-${item.org}`}
                  className="parcours-item reveal-up py-6"
                  style={{ '--delay': `${i * 85}ms` } as React.CSSProperties}
                >
                  <span className="parcours-dot" aria-hidden="true" />
                  <span className="text-[#fbbf24] text-sm font-semibold uppercase tracking-wide">
                    {item.tag}
                  </span>
                  <h3 className="text-[1.8rem] mt-1">{item.title}</h3>
                  <p className="text-[#cbd5e1]">{item.org}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* MA MÉTHODE */}
        <section id="methode" className="portfolio-section motion-section bg-[#9a3412]">
          <SectionBackdrop word="Méthode" variant="warm" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(2.5rem,9vw,7rem)]">Ma méthode</SectionHeading>
            <ol className="list-none p-0 grid gap-5 grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))]">
              {methodSteps.map((step, i) => (
                <li
                  key={step.number}
                  className="method-card reveal-up"
                  style={{ '--delay': `${i * 110}ms` } as React.CSSProperties}
                >
                  <i className="method-num text-[5rem] block">{step.number}</i>
                  <h3 className="text-[1.8rem] mt-1 mb-2">{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="portfolio-section motion-section">
          <SectionBackdrop word="Contact" />
          <div className="motion-section-inner">
            <SectionHeading className="text-[clamp(2.5rem,9vw,7rem)]">
              Travaillons ensemble
            </SectionHeading>
            <p className="contact-location reveal-up flex items-center gap-2.5 text-[1.08rem]">
              <span className="contact-beacon" aria-hidden="true" />
              Dakar et Thiès, Sénégal
            </p>
            <div className="reveal-up" style={{ '--delay': '120ms' } as React.CSSProperties}>
              <MagneticLink href={`mailto:${EMAIL}`}>{EMAIL}</MagneticLink>
              <MagneticLink href={PHONE_HREF}>{PHONE_DISPLAY}</MagneticLink>
              <MagneticLink href={LINKEDIN_URL} external>
                LinkedIn
              </MagneticLink>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
