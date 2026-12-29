import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import './education.css'

const CTA_BASE = 'https://brandastic.com/school-marketing-agency/'

const ADS = [
  {
    id: 'E1',
    name: 'E1',
    kind: 'School-enrollment hook',
    title: 'What does enrollment marketing look like when you measure enrolled students?',
    audience: 'For school and college admissions leaders',
    what: 'Opens on the enrollment-measurement question, then shows labeled CalOPS results and a free enrollment audit offer. Founder-free creative.',
    ctaLabel: 'Learn more',
    offer: 'Request a free enrollment audit. Free consultation, no obligation.',
    showCalops: true,
    feed: {
      src: '/strategy/education-ads/E1-1080x1350.mp4',
      poster: '/strategy/education-ads/E1-1080x1350-poster.jpg',
    },
    stories: {
      src: '/strategy/education-ads/E1-1080x1920.mp4',
      poster: '/strategy/education-ads/E1-1080x1920-poster.jpg',
    },
  },
  {
    id: 'E2',
    name: 'E2',
    kind: 'School-enrollment hook',
    title: 'Why do families choose the school down the street?',
    audience: 'For private, charter and online schools',
    what: 'Opens on the school-choice question, then offers the free School Enrollment Marketing Playbook. Founder-free creative.',
    ctaLabel: 'Download',
    offer: 'Free School Enrollment Marketing Playbook. See how families find your school, and what happens after the first inquiry.',
    showCalops: false,
    feed: {
      src: '/strategy/education-ads/E2-1080x1350.mp4',
      poster: '/strategy/education-ads/E2-1080x1350-poster.jpg',
    },
    stories: {
      src: '/strategy/education-ads/E2-1080x1920.mp4',
      poster: '/strategy/education-ads/E2-1080x1920-poster.jpg',
    },
  },
  {
    id: 'T1',
    name: 'T1',
    kind: 'CalOPS testimonial',
    title: 'The rave reviews keep coming in from our staff… thank you so much again for creating such a beautiful site for us.',
    audience: 'For school and college admissions leaders',
    what: 'CalOPS testimonial from Julie Colombero, with labeled CalOPS results and a free enrollment audit offer. Founder-free creative.',
    ctaLabel: 'Learn more',
    offer: 'Request a free enrollment audit. Free consultation, no obligation.',
    quote: 'The rave reviews keep coming in from our staff… thank you so much again for creating such a beautiful site for us.',
    attribution: 'Julie Colombero, Director, California Family Outreach, California Online Public Schools',
    showCalops: true,
    feed: {
      src: '/strategy/education-ads/T1-1080x1350.mp4',
      poster: '/strategy/education-ads/T1-1080x1350-poster.jpg',
    },
    stories: {
      src: '/strategy/education-ads/T1-1080x1920.mp4',
      poster: '/strategy/education-ads/T1-1080x1920-poster.jpg',
    },
  },
]

function ctaUrl(adId, placement) {
  const params = new URLSearchParams({
    utm_source: 'meta',
    utm_medium: 'paid_social',
    utm_campaign: 'k12_education_ads',
    utm_content: `${adId.toLowerCase()}_${placement}`,
  })
  return `${CTA_BASE}?${params.toString()}`
}

function AdVideo({ src, poster, label, sizeLabel, aspectClass }) {
  const videoRef = useRef(null)
  const [controls, setControls] = useState(false)

  function revealControls() {
    setControls(true)
    const node = videoRef.current
    if (node) {
      node.play().catch(() => {})
    }
  }

  return (
    <figure className="min-w-0">
      <div className={`overflow-hidden rounded-2xl bg-slate-950 shadow-sm ring-1 ring-slate-200 ${aspectClass}`}>
        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          src={src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          controls={controls}
          preload="metadata"
          onClick={revealControls}
        >
          Your browser does not support this video.
        </video>
      </div>
      <figcaption className="mt-2 text-sm text-slate-600">
        <span className="font-semibold text-slate-900">{label}</span>
        <span className="mt-0.5 block text-xs text-slate-500">{sizeLabel}</span>
        <span className="mt-0.5 block text-xs text-slate-500">Click the video for playback controls.</span>
      </figcaption>
    </figure>
  )
}

export default function StrategyEducationAds() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">Strategy 2027</Link>
        <div className="mt-4">
          <PageHeader
            title="Education Ads"
            description="Animated Meta ads for private and K-12 school decision-makers."
          />
        </div>

        <p className="max-w-2xl rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-slate-700">
          Status: ready, not yet running. Brandastic’s Meta ad account still needs connecting.
        </p>

        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
          These are 7.5-second animated Meta ads for private and K-12 school decision-makers. The creative is founder-free. Each ad is ready in Feed and Stories.
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          The hooks were picked by a simulated buyer-persona scenario test. Those scores are estimates, not live results.
        </p>

        <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium" aria-label="On this page">
          {ADS.map((ad) => (
            <a key={ad.id} href={`#${ad.id.toLowerCase()}`} className="text-brand-orange hover:underline">{ad.name}</a>
          ))}
        </nav>

        <div className="mt-8 space-y-8">
          {ADS.map((ad) => (
            <article key={ad.id} id={ad.id.toLowerCase()} className="overflow-hidden rounded-2xl border bg-card shadow-sm">
              <div className="border-b bg-slate-50/80 px-5 py-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">{ad.name} · {ad.kind}</p>
                <h2 className="mt-1 text-lg font-semibold leading-7 text-slate-900">{ad.title}</h2>
                <p className="mt-1 text-sm text-slate-500">{ad.audience}</p>
              </div>

              <div className="space-y-4 px-5 py-5">
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">What’s in it</dt>
                    <dd className="mt-1 text-sm leading-6 text-slate-700">{ad.what}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Offer on the ad</dt>
                    <dd className="mt-1 text-sm leading-6 text-slate-700">{ad.offer} Button: {ad.ctaLabel}.</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Length</dt>
                    <dd className="mt-1 text-sm leading-6 text-slate-700">7.5 seconds. No audio.</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">CTA destination</dt>
                    <dd className="mt-1 text-sm leading-6 text-slate-700">
                      brandastic.com/school-marketing-agency/ with Meta UTMs.
                      <a href={ctaUrl(ad.id, 'feed')} target="_blank" rel="noreferrer" className="mt-1 block overflow-x-auto whitespace-nowrap text-xs text-brand-orange hover:underline">Feed: {ctaUrl(ad.id, 'feed')}</a>
                      <a href={ctaUrl(ad.id, 'stories')} target="_blank" rel="noreferrer" className="mt-1 block overflow-x-auto whitespace-nowrap text-xs text-brand-orange hover:underline">Stories: {ctaUrl(ad.id, 'stories')}</a>
                    </dd>
                  </div>
                </dl>

                {ad.quote ? (
                  <blockquote className="rounded-xl border bg-white p-4">
                    <p className="text-base font-medium text-slate-900">“{ad.quote}”</p>
                    <footer className="mt-2 text-sm text-slate-600">{ad.attribution}</footer>
                  </blockquote>
                ) : null}

                {ad.showCalops ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">CalOPS labeled number</p>
                      <p className="mt-1 text-2xl font-semibold text-slate-900">About 500</p>
                      <p className="mt-1 text-xs text-slate-600">students enrolled a month</p>
                    </div>
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">CalOPS labeled number</p>
                      <p className="mt-1 text-2xl font-semibold text-slate-900">118x</p>
                      <p className="mt-1 text-xs text-slate-600">ROAS</p>
                    </div>
                  </div>
                ) : null}

                <div className="grid items-start gap-5 sm:grid-cols-2">
                  <AdVideo
                    src={ad.feed.src}
                    poster={ad.feed.poster}
                    label={`${ad.name} Feed`}
                    sizeLabel="Feed 4:5, 1080x1350"
                    aspectClass="aspect-[4/5]"
                  />
                  <AdVideo
                    src={ad.stories.src}
                    poster={ad.stories.poster}
                    label={`${ad.name} Stories`}
                    sizeLabel="Stories 9:16, 1080x1920"
                    aspectClass="aspect-[9/16]"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
