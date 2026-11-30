import { FormEvent, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Home as HomeIcon,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Mountain,
  Phone,
  X,
} from 'lucide-react';
import { useHotel } from '../store';
import { useToast } from './Toast';

const navItems = [
  ['/', 'Home'],
  ['/rooms', 'Rooms'],
  ['/story', 'Our Story'],
  ['/experience', 'Experiences'],
  ['/gallery', 'Gallery'],
  ['/contact', 'Contact'],
  ['/lookup', 'My Booking'],
] as const;

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className={`flex items-center gap-3 ${light ? 'text-white' : 'text-forest'}`}>
      <span
        className={`grid size-10 place-items-center rounded-full border ${light ? 'border-white/25' : 'border-forest/20'
          }`}
      >
        <Mountain size={18} strokeWidth={1.4} />
      </span>
      <span>
        <strong className="block font-display text-[22px] font-medium leading-none tracking-[.14em]">
          HILL HOUSE
        </strong>
        <span
          className={`mt-1 block text-[7px] tracking-[.28em] ${light ? 'text-white/60' : 'text-forest/55'
            }`}
        >
          KOTAGIRI · THE NILGIRIS
        </span>
      </span>
    </Link>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-forest/10 bg-cream/92 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1380px] items-center justify-between px-5 lg:px-9">
        <Logo />
        <nav className="hidden items-center gap-6 lg:flex">
          {navItems.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `text-xs transition ${isActive ? 'font-medium text-forest' : 'text-charcoal/55 hover:text-forest'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 sm:flex">
          <Link
            to="/booking"
            className="rounded-full bg-forest px-5 py-3 text-xs font-medium text-white transition hover:bg-olive"
          >
            Book Your Stay
          </Link>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden"
          aria-label="Toggle navigation"
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-forest/10 bg-cream px-5 py-5 lg:hidden">
          <nav className="flex flex-col gap-4 text-sm">
            {navItems.map(([to, label]) => (
              <Link onClick={() => setOpen(false)} key={to} to={to} className="text-forest">
                {label}
              </Link>
            ))}
            <Link
              onClick={() => setOpen(false)}
              to="/booking"
              className="rounded-full bg-forest px-5 py-3 text-center text-white"
            >
              Book Your Stay
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { settings, subscribeNewsletter } = useHotel();
  const { toast } = useToast();
  const [email, setEmail] = useState('');

  function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    const res = subscribeNewsletter(email);
    if (res.ok) {
      toast('Thank you for subscribing to Hill House seasonal notes.', 'success');
      setEmail('');
    } else {
      toast(res.error || 'Unable to subscribe.', 'error');
    }
  }

  return (
    <footer className="bg-forest px-6 py-16 text-white">
      <div className="mx-auto grid max-w-[1280px] gap-12 lg:grid-cols-[1.2fr_.9fr_1.1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-xs leading-6 text-white/65">
            {settings.tagline}
          </p>
          <div className="mt-6 space-y-2.5 text-xs text-white/70">
            <p className="flex items-start gap-2.5">
              <MapPin size={14} className="mt-0.5 shrink-0 text-gold" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone size={14} className="shrink-0 text-gold" />
              <a href={`tel:${settings.phone}`} className="hover:text-white">
                {settings.phone}
              </a>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail size={14} className="shrink-0 text-gold" />
              <a href={`mailto:${settings.email}`} className="hover:text-white">
                {settings.email}
              </a>
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
                'Hello Hill House Kotagiri, I would like to enquire about a stay.',
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs text-white/85 transition hover:border-gold hover:text-gold"
            >
              <MessageCircle size={14} /> WhatsApp Concierge
            </a>
            <a
              href={settings.socialLinks.instagram}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-white/15 px-3.5 py-2 text-xs text-white/70 hover:text-white"
            >
              Instagram
            </a>
            <a
              href={settings.socialLinks.facebook}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-white/15 px-3.5 py-2 text-xs text-white/70 hover:text-white"
            >
              Facebook
            </a>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-gold">
            Explore
          </p>
          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-xs text-white/75">
            <Link to="/rooms" className="hover:text-gold">Rooms</Link>
            <Link to="/story" className="hover:text-gold">Our Story</Link>
            <Link to="/experience" className="hover:text-gold">Experiences</Link>
            <Link to="/gallery" className="hover:text-gold">Gallery</Link>
            <Link to="/contact" className="hover:text-gold">Contact</Link>
            <Link to="/admin" className="hover:text-gold">Admin</Link>
            <Link to="/booking" className="hover:text-gold">Plan Your Stay</Link>
            <Link to="/lookup" className="hover:text-gold">Booking Lookup</Link>
          </div>
          <div className="mt-7">
            <Link
              to="/booking"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 text-xs font-semibold text-forest transition hover:bg-[#cbb07a]"
            >
              Plan Your Stay <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-gold">
            Letters from Kotagiri
          </p>
          <p className="mt-3 text-xs leading-6 text-white/65">
            Receive seasonal hill notes, harvest updates, and quiet retreat offers.
          </p>
          <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              aria-label="Newsletter email"
              className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs text-white placeholder:text-white/45 focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-gold px-5 py-2.5 text-xs font-semibold text-forest transition hover:bg-[#cbb07a]"
            >
              Subscribe
            </button>
          </form>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-[1280px] flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[11px] text-white/45">
        <p>© {new Date().getFullYear()} Hill House – Kotagiri · The Nilgiris. All rights reserved.</p>
        <div className="flex flex-wrap gap-5">
          <Link to="/policies/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link to="/policies/terms" className="hover:text-white">Terms & Conditions</Link>
          <Link to="/policies/cancellation" className="hover:text-white">Cancellation Policy</Link>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-cream text-charcoal">
      <Header />
      <main className="pt-[76px]">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro: string;
}) {
  return (
    <section className="border-b border-forest/10 px-6 py-10 md:py-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-[1240px]"
      >
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl font-serif text-5xl leading-[1.04] text-forest md:text-7xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-charcoal/60 md:text-base">{intro}</p>
      </motion.div>
    </section>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-forest/10 bg-white p-12 text-center">
      <HomeIcon className="mx-auto text-gold" />
      <p className="mt-4 text-sm text-charcoal/50">{text}</p>
    </div>
  );
}

export function NotFound() {
  return (
    <section className="grid min-h-[65vh] place-items-center px-6 text-center">
      <div>
        <p className="font-serif text-7xl text-gold">404</p>
        <h1 className="mt-3 font-serif text-4xl text-forest">This path has wandered off.</h1>
        <Link
          to="/"
          className="mt-7 inline-flex rounded-full bg-forest px-6 py-3 text-sm text-white"
        >
          Return home
        </Link>
      </div>
    </section>
  );
}
