import React, { useState, useEffect } from 'react';
import { parseSolvedQuestionsJson } from '../utils/leetcodeApi';
import type { SolvedQuestion } from '../utils/leetcodeApi';
import { Copy, Check, Clipboard, HelpCircle, Code, ChevronRight, Play, Bookmark, Trash2 } from 'lucide-react';

interface FullCompareProps {
  onCompare: (data: {
    u1Name: string;
    u1Questions: SolvedQuestion[];
    u2Name: string;
    u2Questions: SolvedQuestion[];
  }) => void;
  draftProfile1: { name: string; questions: SolvedQuestion[] } | null;
  setDraftProfile1: (val: { name: string; questions: SolvedQuestion[] } | null) => void;
  draftProfile2: { name: string; questions: SolvedQuestion[] } | null;
  setDraftProfile2: (val: { name: string; questions: SolvedQuestion[] } | null) => void;
  library: Array<{ name: string; questions: SolvedQuestion[] }>;
  onSaveToLibrary: (name: string, questions: SolvedQuestion[]) => void;
  onDeleteFromLibrary: (name: string) => void;
}

export const FullCompare: React.FC<FullCompareProps> = ({ 
  onCompare, 
  draftProfile1, 
  setDraftProfile1, 
  draftProfile2, 
  setDraftProfile2, 
  library, 
  onSaveToLibrary, 
  onDeleteFromLibrary 
}) => {
  const [u1Name, setU1Name] = useState('');
  const [u1Json, setU1Json] = useState('');
  const [u2Name, setU2Name] = useState('');
  const [u2Json, setU2Json] = useState('');
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<{ u1?: string; u2?: string }>({});

  // Populate from parent's draft states (triggered by URL imports)
  useEffect(() => {
    if (draftProfile1) {
      setU1Name(draftProfile1.name);
      setU1Json(JSON.stringify(draftProfile1.questions, null, 2));
      setDraftProfile1(null); // consume draft
    }
  }, [draftProfile1, setDraftProfile1]);

  useEffect(() => {
    if (draftProfile2) {
      setU2Name(draftProfile2.name);
      setU2Json(JSON.stringify(draftProfile2.questions, null, 2));
      setDraftProfile2(null); // consume draft
    }
  }, [draftProfile2, setDraftProfile2]);

  // Bookmarklet javascript code generator
  const bookmarkletCode = `javascript:(function(){
    if (window.location.hostname !== 'leetcode.com') {
      alert('Please run this bookmarklet on leetcode.com/problemset/ or any leetcode.com page.');
      return;
    }
    fetch('https://leetcode.com/api/problems/algorithms/')
      .then(res => res.json())
      .then(data => {
        const username = data.user_name || 'LeetCoder';
        const solved = data.stat_status_pairs
          .filter(p => p.status === 'ac')
          .map(p => ({
            id: p.stat.frontend_question_id,
            title: p.stat.question__title,
            slug: p.stat.question__title_slug,
            difficulty: p.difficulty.level
          }));
        const payload = {
          name: username,
          questions: solved
        };
        const safeBtoa = (str) => {
          return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) => {
            return String.fromCharCode(parseInt(p1, 16));
          }));
        };
        const hashData = safeBtoa(JSON.stringify(payload));
        const targetUrl = '${window.location.origin}/#import=' + hashData;
        window.open(targetUrl, '_blank');
      })
      .catch(err => {
        alert('Error fetching solved questions. Ensure you are logged into LeetCode.');
      });
  })()`.replace(/\s+/g, ' '); // remove whitespace for bookmark compatibility

  const CONSOLE_SCRIPT = `fetch('https://leetcode.com/api/problems/algorithms/')
  .then(res => res.json())
  .then(data => {
    const solved = data.stat_status_pairs
      .filter(p => p.status === 'ac')
      .map(p => ({
        id: p.stat.frontend_question_id,
        title: p.stat.question__title,
        slug: p.stat.question__title_slug,
        difficulty: p.difficulty.level
      }));
    const jsonStr = JSON.stringify(solved);
    
    const copyToClipboard = (text) => {
      if (typeof copy === 'function') {
        copy(text);
        return Promise.resolve();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text);
      }
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        document.body.removeChild(textarea);
        return Promise.resolve();
      } catch (err) {
        document.body.removeChild(textarea);
        return Promise.reject(err);
      }
    };

    copyToClipboard(jsonStr)
      .then(() => {
        console.log('Successfully formatted and copied ' + solved.length + ' solved questions!');
        alert('Success! ' + solved.length + ' solved questions have been copied to your clipboard.');
      })
      .catch(err => {
        console.log(solved);
        alert('Clipboard access denied. The solved questions list has been printed to the console log instead. Right-click the printed array and select "Copy object".');
      });
  })
  .catch(err => {
    console.error(err);
    alert('Error fetching data. Make sure you are logged in to LeetCode and running this script on leetcode.com');
  });`;

  const handleCopyScript = () => {
    navigator.clipboard.writeText(CONSOLE_SCRIPT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { u1?: string; u2?: string } = {};
    let p1Questions: SolvedQuestion[] = [];
    let p2Questions: SolvedQuestion[] = [];

    const name1 = u1Name.trim() || 'Profile 1';
    const name2 = u2Name.trim() || 'Profile 2';

    if (!u1Json.trim()) {
      newErrors.u1 = 'Paste the exported JSON data for Profile 1';
    } else {
      try {
        p1Questions = parseSolvedQuestionsJson(u1Json);
      } catch (err: any) {
        newErrors.u1 = err.message;
      }
    }

    if (!u2Json.trim()) {
      newErrors.u2 = 'Paste the exported JSON data for Profile 2';
    } else {
      try {
        p2Questions = parseSolvedQuestionsJson(u2Json);
      } catch (err: any) {
        newErrors.u2 = err.message;
      }
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      // Auto-save submitted profiles to library database for future convenience
      onSaveToLibrary(name1, p1Questions);
      onSaveToLibrary(name2, p2Questions);

      onCompare({
        u1Name: name1,
        u1Questions: p1Questions,
        u2Name: name2,
        u2Questions: p2Questions
      });
    }
  };

  return (
    <div style={{ width: '100%' }}>
      {/* 1-Click Bookmarklet Drag Panel */}
      <div className="full-instructions-panel glass-panel" style={{ border: '1px solid rgba(255, 161, 22, 0.25)', boxShadow: 'var(--shadow-glow)' }}>
        <h3 className="instructions-title" style={{ color: 'var(--brand-primary)' }}>
          <Bookmark size={18} />
          🚀 Instant 1-Click Bookmarklet (No Copy-Paste!)
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.6' }}>
          Drag the orange button below to your browser's <strong>Bookmarks bar</strong>. Then, open LeetCode, click the bookmark, and it will automatically scrape your questions and redirect you back here!
        </p>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
          <a
            href={bookmarkletCode}
            className="btn btn-primary pulse-glow"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #ffa116 0%, #ff5e3a 100%)',
              color: '#000',
              fontWeight: 'bold',
              cursor: 'grab',
              userSelect: 'none'
            }}
            onClick={(e) => {
              e.preventDefault();
              alert("Don't click me! Drag this button into your Bookmarks Bar (press Ctrl+Shift+B or Cmd+Shift+B to show the bar). Once dragged, visit leetcode.com and click the bookmark!");
            }}
          >
            <Bookmark size={15} />
            Drag Me to Bookmarks Bar
          </a>

          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'left', flex: 1, minWidth: '220px' }}>
            💡 <strong>How it works</strong>: Running the bookmarklet on LeetCode securely queries your local browser session and redirects back to LeetCompare pre-loaded with your solved statistics.
          </div>
        </div>

        {/* Saved Local Library */}
        {library.length > 0 && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px' }}>
            <h4 style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 'bold', letterSpacing: '0.5px', marginBottom: '10px' }}>
              Your Profile Library Manager
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {library.map(p => (
                <div 
                  key={p.name}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    color: '#fff'
                  }}
                >
                  <span style={{ fontWeight: '700' }}>@{p.name}</span>
                  <span style={{ color: 'var(--text-muted)' }}>({p.questions.length} solved)</span>
                  <button
                    type="button"
                    onClick={() => onDeleteFromLibrary(p.name)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--brand-hard)',
                      cursor: 'pointer',
                      padding: '0 2px',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                    title="Delete profile"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Alternative Step-by-Step Console Guide */}
      <div className="full-instructions-panel glass-panel">
        <h3 className="instructions-title">
          <HelpCircle className="text-amber-400" size={18} style={{ color: 'var(--brand-primary)' }} />
          Alternative Option: Console Copy-Paste Method
        </h3>

        <div className="instructions-steps-grid">
          <div className="step-card">
            <span className="step-number">01</span>
            <h4 className="step-header">
              <Play size={12} style={{ color: 'var(--brand-primary)' }} />
              Open LeetCode
            </h4>
            <p className="step-desc">
              Log in to LeetCode and go to{' '}
              <a href="https://leetcode.com/problemset/" target="_blank" rel="noopener noreferrer">
                leetcode.com/problemset <ChevronRight size={10} />
              </a>
            </p>
          </div>

          <div className="step-card">
            <span className="step-number">02</span>
            <h4 className="step-header">
              <Code size={12} style={{ color: 'var(--brand-primary)' }} />
              Open Console
            </h4>
            <p className="step-desc">
              Press <kbd>F12</kbd> (or inspect element) and select the <b>Console</b> tab.
            </p>
          </div>

          <div className="step-card">
            <span className="step-number">03</span>
            <h4 className="step-header">
              <Clipboard size={12} style={{ color: 'var(--brand-primary)' }} />
              Run Clipboard Script
            </h4>
            <p className="step-desc">
              Paste the snippet below and press <kbd>Enter</kbd> to copy solved questions JSON format.
            </p>
          </div>
        </div>

        {/* Script Box */}
        <div className="script-box-container">
          <div className="script-box-header">
            <span className="script-filename">extract_leetcode_solved.js</span>
            <button
              type="button"
              onClick={handleCopyScript}
              className="script-copy-btn"
            >
              {copied ? (
                <>
                  <Check size={13} />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={13} />
                  Copy Script Code
                </>
              )}
            </button>
          </div>
          <pre className="script-code-block scrollbar-thin">
            {CONSOLE_SCRIPT}
          </pre>
        </div>
      </div>

      {/* Inputs Form */}
      <form onSubmit={handleFormSubmit} className="history-inputs-form">
        <div className="history-inputs-row">
          {/* Profile 1 Input Card */}
          <div className="history-input-card glass-panel left-border">
            <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '16px', color: '#fff' }}>Profile 1 Data</h3>
            
            {/* Quick selector from Database */}
            {library.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <label className="input-label-subtitle">Load from Library Database</label>
                <select
                  onChange={(e) => {
                    const selected = library.find(p => p.name === e.target.value);
                    if (selected) {
                      setU1Name(selected.name);
                      setU1Json(JSON.stringify(selected.questions, null, 2));
                    }
                    e.target.value = ''; // reset dropdown selection
                  }}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid var(--border-color)',
                    color: '#fff',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    fontSize: '12px',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="" style={{ background: '#0f111a', color: 'var(--text-muted)' }}>-- Select Saved Profile --</option>
                  {library.map(p => (
                    <option key={p.name} value={p.name} style={{ background: '#0f111a', color: '#fff' }}>
                      @{p.name} ({p.questions.length} solved)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="input-group">
              <span className="input-label-subtitle">Username / Display Name</span>
              <input
                type="text"
                value={u1Name}
                onChange={(e) => setU1Name(e.target.value)}
                placeholder="e.g. tourpranjan"
                className="history-name-input"
              />
            </div>

            <div className="input-group">
              <span className="input-label-subtitle">Paste JSON Solved List</span>
              <textarea
                value={u1Json}
                onChange={(e) => setU1Json(e.target.value)}
                placeholder='[{"id": 1, "title": "Two Sum", "slug": "two-sum", "difficulty": 1}, ...]'
                className={`history-textarea ${errors.u1 ? 'error' : ''}`}
              />
              {errors.u1 && (
                <p className="textarea-error-message">
                  <span className="textarea-error-dot"></span>
                  {errors.u1}
                </p>
              )}
            </div>
          </div>

          {/* Profile 2 Input Card */}
          <div className="history-input-card glass-panel right-border">
            <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '16px', color: '#fff' }}>Profile 2 Data</h3>
            
            {/* Quick selector from Database */}
            {library.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <label className="input-label-subtitle">Load from Library Database</label>
                <select
                  onChange={(e) => {
                    const selected = library.find(p => p.name === e.target.value);
                    if (selected) {
                      setU2Name(selected.name);
                      setU2Json(JSON.stringify(selected.questions, null, 2));
                    }
                    e.target.value = ''; // reset dropdown selection
                  }}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid var(--border-color)',
                    color: '#fff',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    fontSize: '12px',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="" style={{ background: '#0f111a', color: 'var(--text-muted)' }}>-- Select Saved Profile --</option>
                  {library.map(p => (
                    <option key={p.name} value={p.name} style={{ background: '#0f111a', color: '#fff' }}>
                      @{p.name} ({p.questions.length} solved)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="input-group">
              <span className="input-label-subtitle">Username / Display Name</span>
              <input
                type="text"
                value={u2Name}
                onChange={(e) => setU2Name(e.target.value)}
                placeholder="e.g. cracking_code"
                className="history-name-input"
              />
            </div>

            <div className="input-group">
              <span className="input-label-subtitle">Paste JSON Solved List</span>
              <textarea
                value={u2Json}
                onChange={(e) => setU2Json(e.target.value)}
                placeholder='[{"id": 1, "title": "Two Sum", "slug": "two-sum", "difficulty": 1}, ...]'
                className={`history-textarea ${errors.u2 ? 'error' : ''}`}
              />
              {errors.u2 && (
                <p className="textarea-error-message">
                  <span className="textarea-error-dot"></span>
                  {errors.u2}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Submit Compare */}
        <div className="submit-compare-container">
          <button
            type="submit"
            className="btn btn-primary"
            style={{ padding: '12px 36px', fontSize: '14px' }}
          >
            <Play size={16} fill="#000" />
            Compare Histories
          </button>
        </div>
      </form>
    </div>
  );
};
