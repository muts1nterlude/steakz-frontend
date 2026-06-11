import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { Link } from 'react-router-dom';

function useScrollReveal(): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const targets = el.querySelectorAll<HTMLElement>('.reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    targets.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, []);
  return ref;
}

const BRANCHES = [
  { name: 'London HQ',   city: 'London',      address: 'Canary Wharf Corporate Centre', phone: '+44 20 7000 0001' },
  { name: 'Manchester',  city: 'Manchester',  address: 'Spinningfields',         phone: '+44 161 000 0002' },
  { name: 'Mayfair',     city: 'Mayfair',     address: 'Mount Street',            phone: '+44 20 7111 0003' },
  { name: 'Birmingham',        city: 'Birmingham',        address: 'Bullring', phone: '+44 121 000 0004' },
];

const VALUES = [
  {
    title: 'Excellence',
    description: 'We source only the finest cuts — dry-aged in-house, prepared by master chefs, and served at the peak of perfection.',
    icon: '🥩',
  },
  {
    title: 'Community',
    description: 'Our restaurants are more than dining rooms. They are gathering places where families celebrate, deals are made, and memories last.',
    icon: '🤝',
  },
  {
    title: 'Integrity',
    description: 'From farm to fork we take responsibility for every step — ethical sourcing, fair wages, and zero compromise on quality.',
    icon: '⚖️',
  },
];

export default function HomePage() {
  const pageRef = useScrollReveal();

  return (
    <div ref={pageRef} className="space-y-0 -mx-6 sm:-mx-10 -mt-6">

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative h-[90vh] min-h-[560px] flex items-end overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&q=80&w=1800"
          alt="STEAKZ signature tomahawk"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="relative z-10 px-8 sm:px-16 pb-16 sm:pb-24 max-w-3xl">
          <span className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-bold">
            the UK's Premier Steakhouse
          </span>
          <h1 className="mt-3 text-5xl sm:text-7xl font-serif font-light leading-none tracking-tight text-shimmer">
            STEAKZ
          </h1>
          <p className="mt-4 text-lg sm:text-xl text-white/80 font-light max-w-xl leading-relaxed">
            Where fire meets flavour. Four locations across the United Kingdom, one uncompromising standard of excellence.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/menu"
              className="px-8 py-3.5 bg-brand-gold text-white text-sm font-semibold uppercase tracking-wider rounded-lg hover:bg-[#b08e4f] transition"
            >
              Order Now
            </Link>
            <Link
              to="/reservations"
              className="px-8 py-3.5 border border-white/50 text-white text-sm font-semibold uppercase tracking-wider rounded-lg hover:bg-white/10 transition"
            >
              Book a Table
            </Link>
            <a
              href="#our-story"
              className="px-8 py-3.5 border border-white/50 text-white text-sm font-semibold uppercase tracking-wider rounded-lg hover:bg-white/10 transition"
            >
              Our Story
            </a>
          </div>
        </div>
      </section>

      {/* ── Our Story ────────────────────────────────────────────────────────── */}
      <section id="our-story" className="px-8 sm:px-16 py-20 bg-bg-nude-canvas">
        <div className="max-w-6xl mx-auto grid gap-12 lg:grid-cols-2 items-center">
          <div className="space-y-6 reveal">
            <span className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-bold">Our Story</span>
            <h2 className="text-4xl font-serif font-light text-text-main leading-snug">
              Born from a passion for the perfect cut.
            </h2>
            <p className="text-text-muted leading-relaxed">
              Founded in 2019 in the heart of London, STEAKZ was born from a singular obsession — the perfect steak.
              What started as a single intimate dining room has grown into a multi-branch restaurant group spanning
              the UK's most vibrant cities.
            </p>
            <p className="text-text-muted leading-relaxed">
              Every STEAKZ location carries the same DNA: exceptional dry-aged cuts, open-fire cooking techniques
              refined over decades, and a dining room designed to make every guest feel like a regular. We didn't
              set out to build a chain. We set out to build a legacy.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 h-96 reveal">
            <div className="img-zoom rounded-2xl overflow-hidden h-full">
              <img
                src="https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800"
                alt="Dry-aged tomahawk steak"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="grid grid-rows-2 gap-4">
              <div className="img-zoom rounded-2xl overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&q=80&w=800"
                  alt="Chef at the grill"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="img-zoom rounded-2xl overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&q=80&w=800"
                  alt="STEAKZ dining room"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Mission ──────────────────────────────────────────────────────────── */}
      <section className="px-8 sm:px-16 py-20 bg-text-main text-white">
        <div className="max-w-3xl mx-auto text-center space-y-6 reveal">
          <span className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-bold">Our Mission</span>
          <blockquote className="text-3xl sm:text-4xl font-serif font-light leading-snug text-white/90">
            "To deliver an unforgettable dining experience built on exceptional meat, expert craftsmanship,
            and genuine hospitality — at every table, every time."
          </blockquote>
        </div>
      </section>

      {/* ── Values ───────────────────────────────────────────────────────────── */}
      <section className="px-8 sm:px-16 py-20 bg-bg-nude-canvas">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14 space-y-3">
            <span className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-bold">What We Stand For</span>
            <h2 className="text-4xl font-serif font-light text-text-main">Our Values</h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {VALUES.map((v) => (
              <div key={v.title} className="reveal card-lift rounded-3xl border border-brand-warm/50 bg-white p-8 shadow-sm text-center space-y-4">
                <div className="text-4xl">{v.icon}</div>
                <h3 className="text-xl font-serif font-semibold text-text-main">{v.title}</h3>
                <p className="text-sm text-text-muted leading-relaxed">{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Gallery strip ────────────────────────────────────────────────────── */}
      <section className="overflow-hidden">
        <div className="flex h-64">
          {[
            'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=600',
            'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&q=80&w=600',
            'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&q=80&w=600',
            'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&q=80&w=600',
          ].map((src, i) => (
            <div key={i} className="img-zoom flex-1">
              <img src={src} alt="" className="w-full h-64 object-cover" />
            </div>
          ))}
        </div>
      </section>

      {/* ── Locations ────────────────────────────────────────────────────────── */}
      <section id="locations" className="px-8 sm:px-16 py-20 bg-bg-nude-sidebar">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14 space-y-3">
            <span className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-bold">Find Us</span>
            <h2 className="text-4xl font-serif font-light text-text-main">Our Locations</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BRANCHES.map((branch) => (
              <div key={branch.name} className="reveal card-lift rounded-3xl border border-brand-warm/50 bg-white p-6 shadow-sm space-y-3">
                <h3 className="text-lg font-serif font-semibold text-text-main">{branch.name}</h3>
                <div className="space-y-1 text-sm text-text-muted">
                  <p>📍 {branch.address}</p>
                  <p>🏙️ {branch.city}</p>
                  <p>📞 {branch.phone}</p>
                </div>
                <Link to="/menu" className="inline-block text-xs font-bold uppercase tracking-wider text-brand-gold hover:underline">
                  Order from here →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact & Social ─────────────────────────────────────────────────── */}
      <section id="contact" className="px-8 sm:px-16 py-20 bg-bg-nude-canvas">
        <div className="max-w-6xl mx-auto grid gap-12 lg:grid-cols-2">
          {/* Contact */}
          <div className="space-y-6 reveal">
            <span className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-bold">Get In Touch</span>
            <h2 className="text-3xl font-serif font-light text-text-main">Contact Us</h2>
            <div className="space-y-4 text-sm text-text-muted">
              <p className="flex items-center gap-3">
                <span className="text-xl">📧</span>
                <a href="mailto:contact@steakz.uk" className="hover:text-brand-gold transition">contact@steakz.uk</a>
              </p>
              <p className="flex items-center gap-3">
                <span className="text-xl">📞</span>
                <a href="tel:+27120000000" className="hover:text-brand-gold transition">+44 20 7000 0000 (HQ)</a>
              </p>
              <p className="flex items-center gap-3">
                <span className="text-xl">📍</span>
                <span>Canary Wharf Corporate Centre, London, UK</span>
              </p>
              <p className="flex items-center gap-3">
                <span className="text-xl">🕐</span>
                <span>Mon – Sun: 11:00 – 22:00</span>
              </p>
            </div>
          </div>

          {/* Social */}
          <div className="space-y-6 reveal">
            <span className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-bold">Follow Our Journey</span>
            <h2 className="text-3xl font-serif font-light text-text-main">Social Media</h2>
            <div className="flex flex-col gap-4">
              <a
                href="https://instagram.com/steakz_uk"
                target="_blank"
                rel="noopener noreferrer"
                className="card-lift flex items-center gap-4 rounded-2xl border border-brand-warm/50 bg-white p-4 shadow-sm hover:border-brand-gold transition group"
              >
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center text-white font-bold text-lg shrink-0">
                  IG
                </div>
                <div>
                  <p className="font-semibold text-text-main group-hover:text-brand-gold transition">@steakz_uk</p>
                  <p className="text-xs text-text-muted">Follow us on Instagram</p>
                </div>
              </a>
              <a
                href="https://facebook.com/steakzuk"
                target="_blank"
                rel="noopener noreferrer"
                className="card-lift flex items-center gap-4 rounded-2xl border border-brand-warm/50 bg-white p-4 shadow-sm hover:border-brand-gold transition group"
              >
                <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg shrink-0">
                  f
                </div>
                <div>
                  <p className="font-semibold text-text-main group-hover:text-brand-gold transition">STEAKZ SA</p>
                  <p className="text-xs text-text-muted">Like us on Facebook</p>
                </div>
              </a>
              <a
                href="https://tiktok.com/@steakz_uk"
                target="_blank"
                rel="noopener noreferrer"
                className="card-lift flex items-center gap-4 rounded-2xl border border-brand-warm/50 bg-white p-4 shadow-sm hover:border-brand-gold transition group"
              >
                <div className="h-10 w-10 rounded-xl bg-black flex items-center justify-center text-white font-bold text-base shrink-0">
                  TT
                </div>
                <div>
                  <p className="font-semibold text-text-main group-hover:text-brand-gold transition">@steakz_uk</p>
                  <p className="text-xs text-text-muted">Watch us on TikTok</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer CTA ───────────────────────────────────────────────────────── */}
      <section className="px-8 sm:px-16 py-16 bg-text-main text-white text-center space-y-6">
        <h2 className="text-3xl font-serif font-light reveal">Ready to experience STEAKZ?</h2>
        <p className="text-white/70 text-sm max-w-md mx-auto">
          Book a table or order online. Our kitchen is waiting.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            to="/menu"
            className="px-8 py-3.5 bg-brand-gold text-white text-sm font-semibold uppercase tracking-wider rounded-lg hover:bg-[#b08e4f] transition"
          >
            Order Now
          </Link>
          <Link
            to="/reservations"
            className="px-8 py-3.5 border border-white/40 text-white text-sm font-semibold uppercase tracking-wider rounded-lg hover:bg-white/10 transition"
          >
            Book a Table
          </Link>
          <Link
            to="/register"
            className="px-8 py-3.5 border border-white/40 text-white text-sm font-semibold uppercase tracking-wider rounded-lg hover:bg-white/10 transition"
          >
            Create Account
          </Link>
        </div>
      </section>

    </div>
  );
}
