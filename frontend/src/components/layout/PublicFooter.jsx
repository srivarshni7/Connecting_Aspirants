import React from 'react'
import { Link } from 'react-router-dom'
import { Mail, Phone, MapPin, ArrowRight } from 'lucide-react'
import './PublicFooter.css'

export function PublicFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="pub-footer" id="footer">
      <div className="container">
        <div className="pub-footer-grid">
          {/* Brand column */}
          <div className="pub-footer-brand">
            <div className="pub-footer-logo">
              <span>CA</span>
            </div>
            <h3 className="pub-footer-name">Connecting Aspirants</h3>
            <p className="pub-footer-desc">
              Helping businesses grow through digital marketing, web development,
              graphic design, SEO and operational excellence.
            </p>
            <div className="pub-footer-social">
              <a href="#" aria-label="LinkedIn" className="pub-social-link">in</a>
              <a href="#" aria-label="Instagram" className="pub-social-link">Ig</a>
              <a href="#" aria-label="Facebook" className="pub-social-link">Fb</a>
              <a href="#" aria-label="Twitter / X" className="pub-social-link">X</a>
            </div>
          </div>

          {/* Services */}
          <div className="pub-footer-col">
            <h4 className="pub-footer-col-title">Services</h4>
            <ul className="pub-footer-links">
              {[
                'Direct Marketing',
                'Web Design & Development',
                'SEO',
                'Graphic Design',
                'Meta Ads / Google Ads',
                'Operational Tasks',
              ].map(s => (
                <li key={s}>
                  <a href="#services" className="pub-footer-link">
                    <ArrowRight size={12} /> {s}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick links */}
          <div className="pub-footer-col">
            <h4 className="pub-footer-col-title">Quick Links</h4>
            <ul className="pub-footer-links">
              <li><a href="#hero" className="pub-footer-link"><ArrowRight size={12} /> Home</a></li>
              <li><a href="#services" className="pub-footer-link"><ArrowRight size={12} /> Services</a></li>
              <li><a href="#achievements" className="pub-footer-link"><ArrowRight size={12} /> About Us</a></li>
              <li><a href="#faq" className="pub-footer-link"><ArrowRight size={12} /> FAQ</a></li>
              <li>
                <Link to="/request-quote" className="pub-footer-link">
                  <ArrowRight size={12} /> Get a Quote
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="pub-footer-col">
            <h4 className="pub-footer-col-title">Contact Us</h4>
            <ul className="pub-footer-contact">
              <li>
                <Mail size={15} />
                <span>contact@connectingaspirants.com</span>
              </li>
              <li>
                <Phone size={15} />
                <span>+91 XXXXX XXXXX</span>
              </li>
              <li>
                <MapPin size={15} />
                <span>[Company Address — to be provided]</span>
              </li>
            </ul>
            <Link to="/request-quote" className="btn btn-primary btn-sm" style={{ marginTop: 'var(--space-4)' }}>
              Get a Quote
            </Link>
          </div>
        </div>

        <div className="pub-footer-bottom">
          <p>&copy; {year} Connecting Aspirants. All rights reserved.</p>
          <p className="pub-footer-legal">
            Built with care &mdash; real work, real results.
          </p>
        </div>
      </div>
    </footer>
  )
}
