import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Megaphone, Globe, Search, Palette, BarChart2, Settings,
  CheckCircle, ArrowRight, ChevronDown, Zap, Star, Award, TrendingUp, Users,
} from 'lucide-react'
import api from '../../services/api'
import './HomePage.css'

/* ── Data ───────────────────────────────────────── */
const achievements = [
  {
    num: '01',
    text: 'Qualified Leads for Ads Generation',
    icon: TrendingUp,
    color: '#6C63FF',
    iconBg: 'rgba(108,99,255,0.12)',
  },
  {
    num: '02',
    text: 'Web Design & Development that can be customized, not a page developed using AI',
    icon: Globe,
    color: '#FF6584',
    iconBg: 'rgba(255,101,132,0.12)',
  },
  {
    num: '03',
    text: 'Professional Quality Posters',
    icon: Award,
    color: '#43E6D3',
    iconBg: 'rgba(67,230,211,0.12)',
  },
  {
    num: '04',
    text: 'Digital Marketing services that cost within your budget',
    icon: Star,
    color: '#FFB547',
    iconBg: 'rgba(255,181,71,0.12)',
  },
  {
    num: '05',
    text: 'Good quality work that makes clients want to return to us',
    icon: CheckCircle,
    color: '#4ECB71',
    iconBg: 'rgba(78,203,113,0.12)',
  },
]

const services = [
  {
    id: 'direct-marketing',
    icon: Megaphone,
    title: 'Direct Marketing',
    desc: 'Targeted outreach that connects your business with the right decision-makers.',
    features: ['Business outreach', 'Lead generation', 'Customer acquisition support'],
    color: '#6C63FF',
    iconBg: 'rgba(108,99,255,0.12)',
  },
  {
    id: 'web-development',
    icon: Globe,
    title: 'Web Design & Development',
    desc: 'Fully customized websites built by humans — not AI templates.',
    features: ['Customized website development', 'Responsive design', 'Website maintenance & improvements'],
    color: '#FF6584',
    iconBg: 'rgba(255,101,132,0.12)',
  },
  {
    id: 'seo',
    icon: Search,
    title: 'SEO',
    desc: 'Improve your search rankings with proven, sustainable strategies.',
    features: ['Keyword research', 'On-page SEO', 'Technical SEO', 'Content optimization'],
    color: '#43E6D3',
    iconBg: 'rgba(67,230,211,0.12)',
  },
  {
    id: 'graphic-design',
    icon: Palette,
    title: 'Graphic Design',
    desc: "Visually compelling designs that communicate your brand's story.",
    features: ['Social media posters', 'Promotional designs', 'Customized posters', 'Logo design'],
    color: '#FFB547',
    iconBg: 'rgba(255,181,71,0.12)',
  },
  {
    id: 'ads',
    icon: BarChart2,
    title: 'Meta Ads + Google Ads',
    desc: 'Data-driven ad campaigns that maximize return on your advertising spend.',
    features: ['Campaign creation', 'Audience targeting', 'Ad optimization', 'Performance monitoring'],
    color: '#FF6584',
    iconBg: 'rgba(255,101,132,0.12)',
  },
  {
    id: 'operations',
    icon: Settings,
    title: 'Operational Tasks',
    desc: 'Behind-the-scenes support that keeps your business running smoothly.',
    features: ['Administrative tasks', 'Team meetings', 'Client calls', 'Operational coordination'],
    color: '#4ECB71',
    iconBg: 'rgba(78,203,113,0.12)',
  },
]

const heroServices = [
  { name: 'Direct Marketing', color: '#6C63FF' },
  { name: 'Web Development',  color: '#FF6584' },
  { name: 'SEO & Content',    color: '#43E6D3' },
  { name: 'Graphic Design',   color: '#FFB547' },
]

/* ── Components ─────────────────────────────────── */
function FAQItem({ question, answer }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`faq-item ${open ? 'open' : ''}`}>
      <button className="faq-question" onClick={() => setOpen(o => !o)}>
        <span className="faq-question-text">{question}</span>
        <ChevronDown size={18} className="faq-chevron" />
      </button>
      {open && <div className="faq-answer">{answer}</div>}
    </div>
  )
}

/* ── Main page ──────────────────────────────────── */
export function HomePage() {
  const [faqs, setFaqs] = useState([])

  useEffect(() => {
    api.get('/faqs').then(res => {
      if (res.data?.data) setFaqs(res.data.data)
    }).catch(() => {
      // Fallback FAQs when backend is not yet running
      setFaqs(DEFAULT_FAQS)
    })
  }, [])

  return (
    <div className="home">
      {/* ── Hero ────────────────────────────────── */}
      <section className="hero" id="hero">
        <div className="hero-bg-orb hero-bg-orb-1" />
        <div className="hero-bg-orb hero-bg-orb-2" />
        <div className="container">
          <div className="hero-content">
            <div className="hero-text animate-fadeInUp">
              <div className="hero-eyebrow">
                <span className="hero-eyebrow-dot" />
                Digital Growth Partner
              </div>
              <h1 className="hero-title">
                Connecting{' '}
                <span className="text-gradient">Aspirants</span>
              </h1>
              <p className="hero-desc">
                We help businesses grow through tailored digital marketing, custom web
                development, SEO strategies and operational support — all built around
                your budget and goals.
              </p>
              <div className="hero-cta-group">
                <Link to="/request-quote" className="btn-hero-primary">
                  Generate Your Quote
                  <ArrowRight size={17} />
                </Link>
                <a href="#services" className="btn-hero-outline">
                  Explore Services
                </a>
              </div>
              <div className="hero-stats">
                <div>
                  <div className="hero-stat-num">6+</div>
                  <div className="hero-stat-label">Service Areas</div>
                </div>
                <div>
                  <div className="hero-stat-num">100%</div>
                  <div className="hero-stat-label">Custom Work</div>
                </div>
                <div>
                  <div className="hero-stat-num">Budget</div>
                  <div className="hero-stat-label">Friendly Pricing</div>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-card-graphic">
                <div className="hero-card-top">
                  <div className="hero-avatar">CA</div>
                  <div>
                    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: '#fff' }}>
                      Your Digital Partner
                    </div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'rgba(255,255,255,0.65)' }}>
                      Active Services
                    </div>
                  </div>
                </div>
                {heroServices.map(s => (
                  <div className="hero-card-service-row" key={s.name}>
                    <span>
                      <span className="hero-service-dot" style={{ background: s.color }} />
                      <span className="hero-service-name">{s.name}</span>
                    </span>
                    <span className="hero-service-pill">Active</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Achievements ─────────────────────────── */}
      <section className="achievements" id="achievements">
        <div className="container">
          <div className="section-header">
            <div className="section-eyebrow">Why Choose Us</div>
            <h2 className="section-title">What Sets Us Apart</h2>
            <p className="section-desc">
              We don't just deliver services — we deliver outcomes built on
              craftsmanship, honesty and genuine commitment to your growth.
            </p>
          </div>
          <div className="achievements-grid stagger-children">
            {achievements.map((a) => {
              const Icon = a.icon
              return (
                <div
                  key={a.num}
                  className="achievement-card animate-fadeInUp"
                  style={{
                    '--ach-color': `${a.color}20`,
                    '--ach-color-solid': a.color,
                    '--ach-icon-bg': a.iconBg,
                  }}
                >
                  <div className="achievement-icon">
                    <Icon size={26} />
                  </div>
                  <div className="achievement-num">{a.num}</div>
                  <p className="achievement-text">{a.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── Services ─────────────────────────────── */}
      <section className="section" id="services">
        <div className="container">
          <div className="section-header">
            <div className="section-eyebrow">What We Offer</div>
            <h2 className="section-title">Our Services</h2>
            <p className="section-desc">
              From visibility to conversions — comprehensive digital services
              tailored to your business needs.
            </p>
          </div>
          <div className="services-grid stagger-children">
            {services.map(s => {
              const Icon = s.icon
              return (
                <div
                  key={s.id}
                  className="service-card animate-fadeInUp"
                  style={{ '--svc-color': s.color, '--svc-icon-bg': s.iconBg }}
                >
                  <div className="service-icon-wrap">
                    <Icon size={28} />
                  </div>
                  <h3 className="service-title">{s.title}</h3>
                  <p className="service-desc">{s.desc}</p>
                  <ul className="service-features">
                    {s.features.map(f => (
                      <li key={f} className="service-feature">
                        <span className="service-feature-dot" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── Quote CTA ─────────────────────────────── */}
      <section className="quote-section" id="quote">
        <div className="container">
          <div className="quote-cta-card">
            <div className="quote-cta-bg" />
            <div className="hero-eyebrow" style={{ display: 'inline-flex', marginBottom: 'var(--space-6)' }}>
              <Star size={12} /> Ready to Grow?
            </div>
            <h2 className="quote-cta-title">
              Get a <span className="text-gradient">Custom Quote</span> for Your Project
            </h2>
            <p className="quote-cta-desc">
              Tell us about your project and we will put together a detailed, honest
              quotation that fits your goals and budget. No hidden costs, no AI-generated
              filler work.
            </p>
            <div className="quote-cta-actions">
              <Link to="/request-quote" className="btn-hero-primary">
                Generate Your Quote <ArrowRight size={17} />
              </Link>
              <a href="#footer" className="btn-hero-outline">
                Contact Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────── */}
      <section className="faq-section" id="faq">
        <div className="container">
          <div className="section-header">
            <div className="section-eyebrow">Got Questions?</div>
            <h2 className="section-title">Frequently Asked Questions</h2>
            <p className="section-desc">
              Everything you need to know about working with Connecting Aspirants.
            </p>
          </div>
          <div className="faq-list">
            {faqs.map((faq, i) => (
              <FAQItem key={faq.id ?? i} question={faq.question} answer={faq.answer} />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

/* ── Fallback FAQ data (shown before backend connects) ── */
const DEFAULT_FAQS = [
  {
    question: 'What services does Connecting Aspirants provide?',
    answer: 'We provide Direct Marketing, Web Design & Development, SEO, Graphic Design, Meta Ads / Google Ads, and Operational Tasks. Each service is tailored to meet your specific business needs.',
  },
  {
    question: 'How can I request a quotation?',
    answer: 'Click the "Generate Your Quote" button on this page. You will be taken to a form where you can describe your project. Submit it and we will review your requirements and get back to you.',
  },
  {
    question: 'How long does it take to receive a quotation?',
    answer: 'We review all submitted requests as quickly as possible. After reviewing your requirements, we prepare a detailed quotation and send it to your email.',
  },
  {
    question: 'Can I request customized website development?',
    answer: 'Absolutely. All websites we build are fully customized to your business — not generated from AI templates. We work with you to understand your brand, goals and audience before writing a single line of code.',
  },
  {
    question: 'Do you provide digital marketing services?',
    answer: 'Yes. We run campaigns on Meta (Facebook and Instagram) and Google Ads, handling everything from campaign creation and audience targeting to optimization and performance reporting.',
  },
  {
    question: 'How does project tracking work?',
    answer: 'Once your quotation is accepted, you will receive access to your Client Portal. From there you can monitor your project checklist, track task completion, view progress updates and download invoices.',
  },
  {
    question: 'How can I contact the company?',
    answer: 'You can reach us via the contact details in the footer of this page, or submit a project request directly through the quote form. We respond to all enquiries promptly.',
  },
]
