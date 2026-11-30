import { FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, Clock3, Image, MapPin, MessageCircle, Phone, Plus, Send, X } from 'lucide-react';
import { assetUrl } from '../engine';
import { slugify, useHotel } from '../store';
import { ContentPage, GalleryItem } from '../types';
import { NotFound, PageHero } from '../components/Layout';
import { useToast } from '../components/Toast';

export function ContentForm({
  type,
  onClose,
  initial,
  onSaved,
}: {
  type: 'story' | 'experience';
  onClose: () => void;
  initial?: ContentPage;
  onSaved?: () => void;
}) {
  const { saveStory, saveExperience } = useHotel();
  const navigate = useNavigate();
  const [image, setImage] = useState(initial?.image || '/images/hill-house-hero.png');

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const title = String(data.get('title'));
    const page: ContentPage = {
      slug: initial?.slug || slugify(title),
      title,
      summary: String(data.get('summary')),
      body: String(data.get('body')),
      image: String(data.get('image')) || image,
    };
    type === 'story' ? saveStory(page) : saveExperience(page);
    if (onSaved) onSaved();
    else navigate(`/${type}/${page.slug}`);
  }

  function upload(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.readAsDataURL(file);
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-forest/75 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <form
        onSubmit={submit}
        onMouseDown={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-auto rounded-3xl bg-cream p-7"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="eyebrow">
              {initial ? 'Edit' : 'New'} {type} page
            </p>
            <h2 className="mt-2 font-serif text-3xl text-forest">
              {initial ? 'Update this page' : 'Create a page'}
            </h2>
          </div>
          <button type="button" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="mt-7 space-y-4">
          <label className="field">
            <span>Page title</span>
            <input required name="title" defaultValue={initial?.title} />
          </label>
          <label className="field">
            <span>Short summary</span>
            <input required name="summary" defaultValue={initial?.summary} />
          </label>
          <label className="field">
            <span>Full story</span>
            <textarea required name="body" rows={7} defaultValue={initial?.body} />
          </label>
          <label className="field">
            <span>Image URL</span>
            <input
              name="image"
              defaultValue={initial?.image}
              placeholder="/images/..."
              onChange={(e) => e.target.value && setImage(e.target.value)}
            />
          </label>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-forest/25 p-4 text-xs text-forest">
            <Image size={16} /> Upload picture
            <input
              className="hidden"
              type="file"
              accept="image/*"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </label>
          {image && <img src={assetUrl(image)} className="h-32 w-full rounded-xl object-cover" alt="Preview" />}
        </div>
        <button className="mt-6 w-full rounded-full bg-forest py-3.5 text-sm text-white">
          {initial ? 'Save changes' : 'Create page'}
        </button>
      </form>
    </div>
  );
}

export function ContentIndex({ type }: { type: 'story' | 'experience' }) {
  const { stories, experiences } = useHotel();
  const [creating, setCreating] = useState(false);
  const pages = type === 'story' ? stories : experiences;

  return (
    <>
      <PageHero
        eyebrow={type === 'story' ? 'Our heritage' : 'Experiences'}
        title={
          type === 'story'
            ? 'A home with a hill-country heart.'
            : 'Make room for the mountain.'
        }
        intro={
          type === 'story'
            ? 'Stories of place, people and a slower kind of hospitality in Kotagiri.'
            : 'Mountain views, nature walks, tea estate trails, bonfire evenings, and local dining.'
        }
      />
      <section className="px-6 py-14 md:py-20">
        <div className="mx-auto max-w-[1240px]">
          <div className="mb-8 flex justify-end">
            <button
              onClick={() => setCreating(true)}
              className="flex items-center gap-2 rounded-full border border-forest/20 px-5 py-3 text-xs text-forest"
            >
              <Plus size={15} />{' '}
              {type === 'story' ? 'Create New Story Page' : 'Add Experience Page'}
            </button>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {pages.map((page) => (
              <Link
                key={page.slug}
                to={`/${type}/${page.slug}`}
                className="group overflow-hidden rounded-2xl border border-forest/10 bg-white"
              >
                <img
                  src={assetUrl(page.image)}
                  alt={page.title}
                  className="aspect-[16/9] w-full object-cover transition duration-700 group-hover:scale-[1.02]"
                />
                <div className="p-6">
                  <h2 className="font-serif text-3xl text-forest">{page.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-charcoal/55">{page.summary}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-xs text-forest">
                    Read more <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      {creating && <ContentForm type={type} onClose={() => setCreating(false)} />}
    </>
  );
}

export function ContentDetail({ type }: { type: 'story' | 'experience' }) {
  const { slug } = useParams();
  const { stories, experiences, comments, addComment } = useHotel();
  const { toast } = useToast();
  const [author, setAuthor] = useState('');
  const [commentBody, setCommentBody] = useState('');

  const page = (type === 'story' ? stories : experiences).find((p) => p.slug === slug);
  if (!page) return <NotFound />;

  const pageComments = comments.filter((c) => c.pageSlug === page.slug);

  function handlePostComment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!page || !commentBody.trim()) return;
    addComment(page.slug, author, commentBody);
    setAuthor('');
    setCommentBody('');
    toast('Thank you — your comment has been posted.', 'success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <article>
      <div className="relative h-[52vh] min-h-[400px]">
        <img src={assetUrl(page.image)} alt={page.title} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest/85 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1000px] px-6 pb-12 text-white">
          <p className="text-xs uppercase tracking-widest text-gold">{type}</p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-[-0.01em] drop-shadow-[0_2px_16px_rgba(10,25,19,0.55)] sm:text-5xl md:text-7xl">{page.title}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="font-serif text-2xl leading-relaxed text-forest md:text-3xl">{page.summary}</p>
        {page.body
          .split('\n')
          .filter(Boolean)
          .map((p, i) => (
            <p key={i} className="mt-6 text-base leading-8 text-charcoal/70">
              {p}
            </p>
          ))}
        <Link to={`/${type}`} className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-forest">
          <ArrowLeft size={15} /> Back to all {type === 'story' ? 'stories' : 'experiences'}
        </Link>

        {/* Guest Comments Section */}
        <div className="mt-14 border-t border-forest/15 pt-10">
          <p className="eyebrow">Guest Reflections</p>
          <h2 className="mt-2 font-serif text-3xl text-forest">Leave a comment</h2>

          <form
            onSubmit={handlePostComment}
            className="mt-6 space-y-4 rounded-3xl border border-forest/10 bg-white p-6 shadow-sm"
          >
            <label className="field">
              <span>Your Name</span>
              <input
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g., Meera"
              />
            </label>
            <label className="field">
              <span>Comment</span>
              <textarea
                required
                rows={4}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Share your thoughts or memories of Kotagiri..."
              />
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-medium text-white transition hover:bg-olive"
            >
              <Send size={14} /> Post Comment
            </button>
          </form>

          {pageComments.length > 0 && (
            <div className="mt-6 space-y-4">
              {pageComments.map((c) => (
                <div key={c.id} className="rounded-2xl border border-forest/10 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="font-serif text-xl text-forest">{c.author}</strong>
                    <span className="text-xs text-charcoal/45">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-charcoal/70">{c.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

const galleryCategories: ('All' | GalleryItem['category'])[] = [
  'All',
  'Exterior',
  'Bedrooms',
  'Interiors',
  'Mountain Views',
  'Gardens',
  'Dining',
  'Experiences',
];

export function Gallery() {
  const { gallery } = useHotel();
  const [filter, setFilter] = useState<'All' | GalleryItem['category']>('All');

  const items = filter === 'All' ? gallery : gallery.filter((g) => g.category === filter);

  return (
    <>
      <PageHero
        eyebrow="Curated Photography"
        title="A glimpse of slower days."
        intro="Property exteriors, bedrooms, interiors, mountain views, gardens, dining, and guest experiences in Kotagiri."
      />
      <section className="px-6 py-12">
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-8 flex flex-wrap gap-2">
            {galleryCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-full px-4 py-2 text-xs transition ${
                  filter === cat
                    ? 'bg-forest text-white'
                    : 'border border-forest/15 bg-white text-forest hover:bg-beige/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className={`group overflow-hidden rounded-3xl border border-forest/10 bg-white ${
                  idx === 0 && filter === 'All' ? 'lg:col-span-2' : ''
                }`}
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={assetUrl(item.image)}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5">
                  <p className="text-[10px] uppercase tracking-widest text-gold">{item.category}</p>
                  <h2 className="mt-1 font-serif text-2xl text-forest">{item.title}</h2>
                  <p className="mt-1 text-xs text-charcoal/55">{item.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function Contact() {
  const { settings, submitInquiry } = useHotel();
  const { toast } = useToast();
  const [sent, setSent] = useState(false);

  function handleInquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    submitInquiry({
      name: String(data.get('name')),
      email: String(data.get('email')),
      phone: String(data.get('phone')),
      subject: String(data.get('subject')),
      message: String(data.get('message')),
    });
    setSent(true);
    toast('Your inquiry has been received. Our Kotagiri host team will respond shortly.', 'success');
    e.currentTarget.reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      <PageHero
        eyebrow="Contact & location"
        title="Find us in Kotagiri."
        intro="Hill House sits in the Nilgiris, surrounded by tea country, mountain roads, and cool air."
      />
      <section className="px-6 py-14 md:py-20">
        <div className="mx-auto max-w-[1100px]">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-forest/10 bg-white p-7">
              <MapPin className="text-gold" />
              <h2 className="mt-6 font-serif text-2xl text-forest">Location</h2>
              <p className="mt-3 text-sm leading-6 text-charcoal/60">{settings.address}</p>
            </div>
            <div className="rounded-2xl border border-forest/10 bg-white p-7">
              <Phone className="text-gold" />
              <h2 className="mt-6 font-serif text-2xl text-forest">Direct Desk</h2>
              <p className="mt-3 text-sm leading-6 text-charcoal/60">
                {settings.phone}
                <br />
                {settings.email}
              </p>
              <a
                href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
                  'Hello Hill House Kotagiri, I have a question about staying with you.',
                )}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
              >
                <MessageCircle size={14} /> Chat on WhatsApp
              </a>
            </div>
            <div className="rounded-2xl border border-forest/10 bg-white p-7">
              <Clock3 className="text-gold" />
              <h2 className="mt-6 font-serif text-2xl text-forest">Reception & Check-in</h2>
              <p className="mt-3 text-sm leading-6 text-charcoal/60">
                {settings.receptionHours}
                <br />
                Check-in: {settings.checkInTime} · Check-out: {settings.checkOutTime}
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr]">
            <form
              onSubmit={handleInquiry}
              className="rounded-3xl border border-forest/10 bg-white p-7 md:p-9"
            >
              <p className="eyebrow">Guest Inquiry</p>
              <h2 className="mt-2 font-serif text-3xl text-forest">Write to our host team</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="field">
                  <span>Full Name</span>
                  <input required name="name" placeholder="Your name" />
                </label>
                <label className="field">
                  <span>Phone</span>
                  <input required name="phone" type="tel" placeholder="+91 ..." />
                </label>
                <label className="field sm:col-span-2">
                  <span>Email Address</span>
                  <input required name="email" type="email" placeholder="you@example.com" />
                </label>
                <label className="field sm:col-span-2">
                  <span>Subject</span>
                  <input required name="subject" placeholder="Group retreat, airport transfer, special occasion..." />
                </label>
                <label className="field sm:col-span-2">
                  <span>Message</span>
                  <textarea required name="message" rows={4} placeholder="How can we help plan your stay?" />
                </label>
              </div>
              <button
                type="submit"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3.5 text-xs font-semibold text-white transition hover:bg-olive"
              >
                <Send size={14} /> Send Inquiry
              </button>
              {sent && (
                <p className="mt-3 text-center text-xs text-emerald-700">
                  Inquiry saved. Our team will reply via email or phone.
                </p>
              )}
            </form>

            <div className="flex flex-col justify-center rounded-3xl bg-olive p-10 text-center text-white">
              <MapPin className="mx-auto text-gold" size={28} />
              <h3 className="mt-4 font-serif text-4xl">Kotagiri · 11.4214° N</h3>
              <p className="mt-3 text-xs leading-6 text-white/75">
                {settings.address}
              </p>
              <p className="mt-6 text-xs text-white/60">
                Approx. 70 km from Coimbatore International Airport (CJB) via Mettupalayam Ghat Road.
              </p>
              <Link
                to="/booking"
                className="mx-auto mt-7 inline-flex rounded-full bg-gold px-6 py-3 text-xs font-semibold text-forest"
              >
                Check Room Availability
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function PolicyPage() {
  const { type } = useParams();
  const policies: Record<string, { title: string; eyebrow: string; body: string[] }> = {
    privacy: {
      eyebrow: 'Legal',
      title: 'Privacy Policy',
      body: [
        'Hill House – Kotagiri respects your privacy and collects only the guest details required to process reservations, waitlist requests, and hospitality inquiries.',
        'Contact information (name, email, phone number, and stay preferences) is used solely for booking confirmation, pre-arrival coordination, and statutory guest registration.',
        'We never sell or share guest data with third-party marketers. You may request deletion or correction of your contact records at any time by writing to our front desk.',
      ],
    },
    terms: {
      eyebrow: 'Legal',
      title: 'Terms & Conditions',
      body: [
        'Check-in time is 2:00 PM and check-out time is 11:00 AM. Early check-in and late check-out are subject to live room availability.',
        'Valid government-issued photo identification is required for all adult guests upon arrival.',
        'To preserve the quiet mountain sanctuary atmosphere, quiet hours are observed from 10:30 PM to 7:00 AM. Smoking is permitted only in designated outdoor garden areas.',
      ],
    },
    cancellation: {
      eyebrow: 'Reservations',
      title: 'Cancellation Policy',
      body: [
        'Cancellations made 7 days or more prior to the check-in date qualify for a full refund or complimentary date modification.',
        'Cancellations made between 3 and 6 days before check-in incur a 50% retention charge on the total stay amount.',
        'Cancellations within 72 hours of check-in or no-shows are non-refundable. Date modifications are subject to live room availability and applicable seasonal rates.',
      ],
    },
  };

  const doc = policies[type || ''] || policies.privacy;

  return (
    <>
      <PageHero eyebrow={doc.eyebrow} title={doc.title} intro="Hill House – Kotagiri · The Nilgiris" />
      <section className="px-6 py-14">
        <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-forest/10 bg-white p-8 md:p-10">
          {doc.body.map((para, i) => (
            <p key={i} className="text-sm leading-7 text-charcoal/70">
              {para}
            </p>
          ))}
          <Link to="/" className="inline-flex items-center gap-2 pt-4 text-xs text-forest">
            <ArrowLeft size={14} /> Return home
          </Link>
        </div>
      </section>
    </>
  );
}
