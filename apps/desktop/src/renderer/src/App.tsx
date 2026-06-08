import React, { useEffect, useState } from 'react';

// Simple hash-based routing for the renderer
function useHashRoute() {
  const [hash, setHash] = useState(() => window.location.hash.replace('#', '') || '/');

  useEffect(() => {
    const handleHashChange = () => {
      setHash(window.location.hash.replace('#', '') || '/');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return hash;
}

function ScanPanel() {
  const [status, setStatus] = useState<string>('ready');

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>VeriText Scanner</h2>
      </div>
      <div style={styles.content}>
        <div style={styles.gaugeContainer}>
          <div style={styles.gaugePlaceholder}>
            <span style={styles.percentage}>--%</span>
            <span style={styles.label}>AI Likelihood</span>
          </div>
        </div>
        <div style={styles.statusBar}>
          <span style={styles.statusDot} />
          <span>Status: {status === 'ready' ? 'Ready to scan' : status}</span>
        </div>
        <button
          style={styles.scanButton}
          onClick={() => {
            setStatus('Scanning...');
            setTimeout(() => setStatus('Ready'), 2000);
          }}
        >
          Scan Document
        </button>
        <div style={styles.sentenceSection}>
          <p style={styles.sectionHint}>
            Sentence breakdown available after scan
          </p>
        </div>
      </div>
      <div style={styles.footer}>
        <span style={styles.footerText}>Scan limit: -- / --</span>
      </div>
    </div>
  );
}

function SettingsView() {
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Settings</h2>
      </div>
      <div style={styles.content}>
        <div style={styles.settingRow}>
          <label>Auto-launch at startup</label>
          <input type="checkbox" />
        </div>
        <div style={styles.settingRow}>
          <label>Auto-scan on document open</label>
          <input type="checkbox" defaultChecked />
        </div>
        <div style={styles.settingRow}>
          <label>Theme</label>
          <select style={styles.select}>
            <option>System</option>
            <option>Light</option>
            <option>Dark</option>
          </select>
        </div>
        <div style={styles.settingRow}>
          <label>Sensitivity</label>
          <select style={styles.select}>
            <option>Standard</option>
            <option>Low</option>
            <option>High</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function DashboardView() {
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Dashboard</h2>
      </div>
      <div style={styles.content}>
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <span style={styles.statValue}>0</span>
            <span style={styles.statLabel}>Total Scans</span>
          </div>
          <div style={styles.statCard}>
            <span style={styles.statValue}>0</span>
            <span style={styles.statLabel}>AI Detected</span>
          </div>
        </div>
        <p style={styles.emptyState}>No scans yet. Open a document to begin.</p>
      </div>
    </div>
  );
}

export function App() {
  const route = useHashRoute();

  let view: React.ReactNode;
  switch (route) {
    case '/settings':
      view = <SettingsView />;
      break;
    case '/dashboard':
      view = <DashboardView />;
      break;
    case '/scan':
    case '/':
    default:
      view = <ScanPanel />;
      break;
  }

  return <div style={styles.app}>{view}</div>;
}

const styles: Record<string, React.CSSProperties> = {
  app: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    margin: 0,
    padding: 0,
    backgroundColor: '#ffffff',
    color: '#1a1a1a',
    height: '100vh',
    overflow: 'hidden',
  },
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  },
  header: {
    padding: '12px 16px',
    borderBottom: '1px solid #e5e7eb',
    backgroundColor: '#f9fafb',
  },
  title: {
    margin: 0,
    fontSize: '16px',
    fontWeight: 600,
    color: '#111827',
  },
  content: {
    flex: 1,
    padding: '16px',
    overflowY: 'auto',
  },
  gaugeContainer: {
    display: 'flex',
    justifyContent: 'center',
    padding: '20px 0',
  },
  gaugePlaceholder: {
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    border: '4px solid #6366f1',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0ff',
  },
  percentage: {
    fontSize: '28px',
    fontWeight: 800,
    color: '#6366f1',
  },
  label: {
    fontSize: '11px',
    color: '#6b7280',
    marginTop: '4px',
  },
  statusBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    backgroundColor: '#f3f4f6',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '13px',
    color: '#6b7280',
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#16a34a',
    display: 'inline-block',
  },
  scanButton: {
    width: '100%',
    padding: '10px 16px',
    backgroundColor: '#6366f1',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    marginBottom: '16px',
  },
  sentenceSection: {
    padding: '16px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  sectionHint: {
    margin: 0,
    fontSize: '13px',
    color: '#9ca3af',
    textAlign: 'center' as const,
  },
  footer: {
    padding: '8px 16px',
    borderTop: '1px solid #e5e7eb',
    backgroundColor: '#f9fafb',
  },
  footerText: {
    fontSize: '12px',
    color: '#9ca3af',
  },
  settingRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 0',
    borderBottom: '1px solid #f3f4f6',
    fontSize: '14px',
  },
  select: {
    padding: '4px 8px',
    borderRadius: '4px',
    border: '1px solid #d1d5db',
    fontSize: '13px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginBottom: '16px',
  },
  statCard: {
    padding: '16px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    textAlign: 'center' as const,
  },
  statValue: {
    display: 'block',
    fontSize: '24px',
    fontWeight: 800,
    color: '#6366f1',
  },
  statLabel: {
    display: 'block',
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '4px',
  },
  emptyState: {
    textAlign: 'center' as const,
    color: '#9ca3af',
    fontSize: '14px',
    padding: '32px 0',
  },
};