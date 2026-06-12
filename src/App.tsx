import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { QuickCompare } from './components/QuickCompare';
import { FullCompare } from './components/FullCompare';
import { ComparisonResults } from './components/ComparisonResults';
import { SeasonEffects } from './components/SeasonEffects';
import type { Season } from './components/SeasonEffects';
import { safeAtob } from './utils/leetcodeApi';
import type { SolvedQuestion } from './utils/leetcodeApi';
import { ShieldAlert, ExternalLink, Code, Sparkles } from 'lucide-react';

function App() {
  const [mode, setMode] = useState<'quick' | 'full'>('quick');
  const [season, setSeason] = useState<Season>('sunny');
  const [fullCompareData, setFullCompareData] = useState<{
    u1Name: string;
    u1Questions: SolvedQuestion[];
    u2Name: string;
    u2Questions: SolvedQuestion[];
  } | null>(null);

  // Draft profile inputs for FullCompare (pre-loaded from URL or Library)
  const [draftProfile1, setDraftProfile1] = useState<{ name: string; questions: SolvedQuestion[] } | null>(null);
  const [draftProfile2, setDraftProfile2] = useState<{ name: string; questions: SolvedQuestion[] } | null>(null);

  // Imported profile from URL state
  const [importProfile, setImportProfile] = useState<{ name: string; questions: SolvedQuestion[] } | null>(null);

  // Profile library saved in localStorage
  const [library, setLibrary] = useState<Array<{ name: string; questions: SolvedQuestion[] }>>(() => {
    try {
      const saved = localStorage.getItem('leetcode_compare_library');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error('Failed to load profile library', e);
      return [];
    }
  });

  const saveToLibrary = (name: string, questions: SolvedQuestion[]) => {
    const updated = [
      ...library.filter(p => p.name.toLowerCase() !== name.toLowerCase()),
      { name, questions }
    ];
    setLibrary(updated);
    try {
      localStorage.setItem('leetcode_compare_library', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save profile library', e);
    }
  };

  const deleteFromLibrary = (name: string) => {
    const updated = library.filter(p => p.name.toLowerCase() !== name.toLowerCase());
    setLibrary(updated);
    try {
      localStorage.setItem('leetcode_compare_library', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to delete from profile library', e);
    }
  };

  // Listen for imports in URL hash on mount and hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (!hash) return;

      if (hash.startsWith('#import=')) {
        try {
          const raw = hash.substring(8);
          const decodedStr = safeAtob(raw);
          if (decodedStr) {
            const decoded = JSON.parse(decodedStr);
            if (decoded.name && Array.isArray(decoded.questions)) {
              setImportProfile(decoded);
              setMode('full'); // switch tab automatically
            }
          }
        } catch (e) {
          console.error('Failed to parse profile import hash', e);
        } finally {
          window.location.hash = ''; // clear hash
        }
      } else if (hash.startsWith('#compare=')) {
        try {
          const raw = hash.substring(9);
          const decodedStr = safeAtob(raw);
          if (decodedStr) {
            const decoded = JSON.parse(decodedStr);
            if (
              decoded.u1Name && Array.isArray(decoded.u1Questions) &&
              decoded.u2Name && Array.isArray(decoded.u2Questions)
            ) {
              setFullCompareData(decoded);
              setMode('full');
            }
          }
        } catch (e) {
          console.error('Failed to parse share comparison hash', e);
        } finally {
          window.location.hash = ''; // clear hash
        }
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return (
    <div className={`app-container season-${season}`}>
      {/* Background glow effects */}
      <div className="glow-overlay-1"></div>
      <div className="glow-overlay-2"></div>

      {/* Season Particle Effects & Cute Bunny */}
      <SeasonEffects currentSeason={season} setSeason={setSeason} />

      {/* Header */}
      <Header mode={mode} setMode={(m) => {
        setMode(m);
        // Reset full comparison data if switching modes to keep it clean
        setFullCompareData(null);
      }} />

      {/* Main Content Area */}
      <main className="main-content">
        {mode === 'quick' ? (
          <QuickCompare />
        ) : fullCompareData ? (
          <ComparisonResults
            u1Name={fullCompareData.u1Name}
            u1Questions={fullCompareData.u1Questions}
            u2Name={fullCompareData.u2Name}
            u2Questions={fullCompareData.u2Questions}
            onReset={() => {
              setFullCompareData(null);
              // Clear drafts when resetting comparison
              setDraftProfile1(null);
              setDraftProfile2(null);
            }}
          />
        ) : (
          <FullCompare 
            onCompare={(data) => setFullCompareData(data)} 
            draftProfile1={draftProfile1}
            setDraftProfile1={setDraftProfile1}
            draftProfile2={draftProfile2}
            setDraftProfile2={setDraftProfile2}
            library={library}
            onSaveToLibrary={saveToLibrary}
            onDeleteFromLibrary={deleteFromLibrary}
          />
        )}
      </main>

      {/* Import Profile Dialog Modal */}
      {importProfile && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 99999,
          padding: '24px'
        }}>
          <div className="glass-panel-glow animate-fade-in" style={{
            background: 'rgba(15, 17, 26, 0.95)',
            padding: '32px',
            maxWidth: '460px',
            width: '100%',
            textAlign: 'center',
            borderRadius: '20px'
          }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <Sparkles style={{ color: 'var(--brand-primary)' }} size={20} />
              Imported Profile!
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: '1.6' }}>
              We detected LeetCode solved questions history for <strong>@{importProfile.name}</strong> ({importProfile.questions.length} questions). Choose how to load it:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => {
                    setDraftProfile1(importProfile);
                    setImportProfile(null);
                  }}
                  className="btn btn-primary"
                  style={{ flex: 1, padding: '12px' }}
                >
                  Load as Profile 1
                </button>
                <button
                  onClick={() => {
                    setDraftProfile2(importProfile);
                    setImportProfile(null);
                  }}
                  className="btn btn-primary"
                  style={{ flex: 1, padding: '12px', background: 'var(--brand-blue)', color: '#fff' }}
                >
                  Load as Profile 2
                </button>
              </div>

              <button
                onClick={() => {
                  saveToLibrary(importProfile.name, importProfile.questions);
                  alert(`Saved @${importProfile.name} to your local library database.`);
                  setImportProfile(null);
                }}
                className="btn btn-secondary"
                style={{ padding: '12px', width: '100%' }}
              >
                Save to Profile Library
              </button>

              <button
                onClick={() => setImportProfile(null)}
                className="btn"
                style={{ padding: '10px', width: '100%', background: 'transparent', border: 'none', color: 'var(--text-muted)' }}
              >
                Discard / Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-left">
            <span style={{ fontWeight: 'bold', color: '#fff' }}>LeetCompare</span>
            <span>&copy; {new Date().getFullYear()}</span>
            <span className="divider-vertical"></span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Code size={12} /> Pairing tool
            </span>
          </div>

          <div className="footer-right">
            <a 
              href="https://leetcode.com/" 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', gap: '4px', transition: 'color 0.2s' }}
              className="profile-username-link"
            >
              LeetCode Official
              <ExternalLink size={10} />
            </a>
            <span className="divider-vertical"></span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}>
              <ShieldAlert size={12} />
              Not affiliated with LeetCode.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
