import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const AuthPage = () => {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form.username, form.email, form.password);
      }
      toast.success(`Welcome${mode === 'register' ? ' to TeleCloud!' : ' back!'}`);
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const change = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  return (
    <div style={styles.page}>
      {/* Background blobs */}
      <div style={styles.blob1} />
      <div style={styles.blob2} />
      <div style={styles.blob3} />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        style={styles.card}
      >
        {/* Logo */}
        <div style={styles.logo}>
          <div style={styles.logoIcon}>
            <span style={{ fontSize: 28 }}>☁️</span>
          </div>
          <div>
            <h1 style={styles.logoText}>TeleCloud</h1>
            <p style={styles.logoSub}>Powered by Telegram</p>
          </div>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          {['login', 'register'].map(tab => (
            <button
              key={tab}
              onClick={() => setMode(tab)}
              style={{
                ...styles.tab,
                ...(mode === tab ? styles.tabActive : {})
              }}
            >
              {tab === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.form
            key={mode}
            initial={{ opacity: 0, x: mode === 'login' ? -10 : 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onSubmit={handleSubmit}
            style={styles.form}
          >
            {mode === 'register' && (
              <div style={styles.field}>
                <label style={styles.label}>Username</label>
                <input
                  name="username"
                  type="text"
                  placeholder="yourusername"
                  value={form.username}
                  onChange={change}
                  required
                  style={styles.input}
                />
              </div>
            )}
            <div style={styles.field}>
              <label style={styles.label}>Email</label>
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={change}
                required
                style={styles.input}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Password</label>
              <input
                name="password"
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={change}
                required
                style={styles.input}
              />
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              style={styles.btn}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {loading ? (
                <span style={styles.spinner} />
              ) : (
                mode === 'login' ? 'Sign In' : 'Create Account'
              )}
            </motion.button>
          </motion.form>
        </AnimatePresence>

        <p style={styles.switchText}>
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            style={styles.switchBtn}
          >
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </motion.div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    position: 'relative',
    overflow: 'hidden',
  },
  blob1: {
    position: 'fixed', top: '-20%', left: '-10%', width: '50%', height: '50%',
    background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, transparent 70%)',
    borderRadius: '50%', pointerEvents: 'none',
  },
  blob2: {
    position: 'fixed', bottom: '-20%', right: '-10%', width: '50%', height: '50%',
    background: 'radial-gradient(circle, rgba(139, 92, 246, 0.12) 0%, transparent 70%)',
    borderRadius: '50%', pointerEvents: 'none',
  },
  blob3: {
    position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
    width: '80%', height: '80%',
    background: 'radial-gradient(circle, rgba(99, 102, 241, 0.04) 0%, transparent 60%)',
    borderRadius: '50%', pointerEvents: 'none',
  },
  card: {
    background: 'var(--glass-bg)',
    backdropFilter: 'blur(24px)',
    WebkitBackdropFilter: 'blur(24px)',
    border: '1px solid var(--glass-border)',
    borderRadius: 24,
    padding: '40px',
    width: '100%',
    maxWidth: '420px',
    boxShadow: '0 24px 80px rgba(0,0,0,0.4)',
    position: 'relative',
    zIndex: 10,
  },
  logo: {
    display: 'flex', alignItems: 'center', gap: 14, marginBottom: 32,
  },
  logoIcon: {
    width: 52, height: 52,
    background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.2))',
    border: '1px solid rgba(99,102,241,0.3)',
    borderRadius: 14,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  logoText: {
    fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 22,
    color: 'var(--text-primary)', letterSpacing: '-0.3px',
  },
  logoSub: {
    fontSize: 12, color: 'var(--text-tertiary)', marginTop: 1,
  },
  tabs: {
    display: 'flex', gap: 4, background: 'rgba(255,255,255,0.05)',
    borderRadius: 12, padding: 4, marginBottom: 28,
    border: '1px solid var(--border-color)',
  },
  tab: {
    flex: 1, padding: '8px 16px', borderRadius: 9, border: 'none',
    background: 'transparent', color: 'var(--text-secondary)',
    cursor: 'pointer', fontSize: 14, fontWeight: 500,
    fontFamily: 'DM Sans, sans-serif', transition: 'all 0.2s',
  },
  tabActive: {
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    color: '#fff', boxShadow: '0 4px 12px rgba(99,102,241,0.3)',
  },
  form: {
    display: 'flex', flexDirection: 'column', gap: 18,
  },
  field: {
    display: 'flex', flexDirection: 'column', gap: 6,
  },
  label: {
    fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)',
  },
  input: {
    padding: '11px 14px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 10, color: 'var(--text-primary)',
    fontSize: 14, fontFamily: 'DM Sans, sans-serif',
    outline: 'none', transition: 'border-color 0.2s',
    WebkitTextFillColor: 'var(--text-primary)',
  },
  btn: {
    marginTop: 8,
    padding: '13px',
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    border: 'none', borderRadius: 12, color: '#fff',
    fontSize: 15, fontWeight: 600, fontFamily: 'DM Sans, sans-serif',
    cursor: 'pointer', boxShadow: '0 6px 20px rgba(99,102,241,0.35)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  spinner: {
    width: 20, height: 20,
    border: '2px solid rgba(255,255,255,0.3)',
    borderTop: '2px solid #fff',
    borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
    display: 'inline-block',
  },
  switchText: {
    marginTop: 20, textAlign: 'center',
    fontSize: 14, color: 'var(--text-tertiary)',
  },
  switchBtn: {
    background: 'none', border: 'none', color: 'var(--accent-tertiary)',
    cursor: 'pointer', fontWeight: 600, fontSize: 14,
    fontFamily: 'DM Sans, sans-serif',
  },
};

export default AuthPage;
