import { NavLink } from 'react-router-dom';
import { ArrowUpRight, BarChart3, ChevronRight, Target, Wallet } from 'lucide-react';
import { motion } from 'framer-motion';
import { Brand } from '../components/Shared';

function Preview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.1 }}
      className="preview"
    >
      <div className="preview-head">
        <span className="dots">● ● ●</span>
        <span>Overview</span>
        <span>•••</span>
      </div>
      <p className="muted">Total balance</p>
      <h2>₹ 1,24,800</h2>
      <div className="preview-cards">
        <div>
          <span>Income</span>
          <b className="income">+ ₹ 86,000</b>
        </div>
        <div>
          <span>Expenses</span>
          <b className="expense">− ₹ 29,450</b>
        </div>
      </div>
      <div className="bars">
        {[40, 72, 48, 88, 64, 92, 55].map((h, i) => (
          <i key={i} style={{ height: `${h}%` }} />
        ))}
      </div>
      <p className="preview-caption">Illustrative preview · your dashboard uses your own records</p>
    </motion.div>
  );
}

export function LandingPage() {
  return (
    <main className="landing">
      <nav aria-label="Main navigation">
        <Brand />
        <div className="landing-nav">
          <NavLink to="/login">Sign in</NavLink>
          <NavLink className="button primary small" to="/register">
            Get started <ChevronRight size={16} />
          </NavLink>
        </div>
      </nav>
      <section className="hero">
        <div>
          <p className="eyebrow">PERSONAL FINANCE, SIMPLIFIED</p>
          <h1>
            Take control of
            <br />
            <em>your money.</em>
          </h1>
          <p className="hero-copy">
            A calm, clear home for every rupee. Track spending, set smarter budgets and see
            exactly where you stand.
          </p>
          <div className="hero-actions">
            <NavLink className="button primary" to="/register">
              Start managing money <ArrowUpRight size={17} />
            </NavLink>
            <NavLink className="button ghost" to="/login">
              Sign in
            </NavLink>
          </div>
          <p className="micro">No credit card required · Your financial data stays yours</p>
        </div>
        <Preview />
      </section>
      <section className="features">
        <article>
          <Wallet />
          <h3>Know your balance</h3>
          <p>See income, expenses and savings in one focused view.</p>
        </article>
        <article>
          <Target />
          <h3>Budgets that guide you</h3>
          <p>Stay on course with category limits and thoughtful alerts.</p>
        </article>
        <article>
          <BarChart3 />
          <h3>Patterns made clear</h3>
          <p>Turn transactions into useful, everyday insights.</p>
        </article>
      </section>
    </main>
  );
}
