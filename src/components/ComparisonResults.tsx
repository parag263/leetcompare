import React, { useState, useMemo, useEffect } from 'react';
import { safeBtoa } from '../utils/leetcodeApi';
import type { SolvedQuestion } from '../utils/leetcodeApi';
import { Search, Download, ArrowUpDown, ChevronRight, Sparkles, Filter, RefreshCw, Share2, Check } from 'lucide-react';
import canvasConfetti from 'canvas-confetti';

interface ComparisonResultsProps {
  u1Name: string;
  u1Questions: SolvedQuestion[];
  u2Name: string;
  u2Questions: SolvedQuestion[];
  onReset: () => void;
}

type FilterBucket = 'all' | 'common' | 'u1-only' | 'u2-only';

export const ComparisonResults: React.FC<ComparisonResultsProps> = ({
  u1Name,
  u1Questions,
  u2Name,
  u2Questions,
  onReset
}) => {
  const [selectedBucket, setSelectedBucket] = useState<FilterBucket>('common');
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 1 | 2 | 3>('all');
  const [sortConfig, setSortConfig] = useState<{ key: 'id' | 'title' | 'difficulty'; direction: 'asc' | 'desc' } | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  const handleShareLink = () => {
    try {
      const payload = {
        u1Name,
        u1Questions,
        u2Name,
        u2Questions
      };
      
      const jsonStr = JSON.stringify(payload);
      const b64 = safeBtoa(jsonStr);
      const shareUrl = `${window.location.origin}/#compare=${b64}`;
      
      navigator.clipboard.writeText(shareUrl).then(() => {
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2000);
      });
    } catch (e) {
      console.error('Failed to generate share link', e);
      alert('Failed to generate share link');
    }
  };

  const u1DisplayName = u1Name.length > 10 ? u1Name.substring(0, 10) + '...' : u1Name;
  const u2DisplayName = u2Name.length > 10 ? u2Name.substring(0, 10) + '...' : u2Name;

  // Trigger confetti on load
  useEffect(() => {
    canvasConfetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#ffa116', '#2cbb5d', '#007aff']
    });
  }, []);

  const u1Map = useMemo(() => new Map(u1Questions.map(q => [q.slug, q])), [u1Questions]);
  const u2Map = useMemo(() => new Map(u2Questions.map(q => [q.slug, q])), [u2Questions]);

  const commonQuestions = useMemo(() => {
    return u1Questions.filter(q => u2Map.has(q.slug));
  }, [u1Questions, u2Map]);

  const u1OnlyQuestions = useMemo(() => {
    return u1Questions.filter(q => !u2Map.has(q.slug));
  }, [u1Questions, u2Map]);

  const u2OnlyQuestions = useMemo(() => {
    return u2Questions.filter(q => !u1Map.has(q.slug));
  }, [u2Questions, u1Map]);

  const activeQuestions = useMemo(() => {
    switch (selectedBucket) {
      case 'common':
        return commonQuestions;
      case 'u1-only':
        return u1OnlyQuestions;
      case 'u2-only':
        return u2OnlyQuestions;
      case 'all':
      default:
        const combined = [...commonQuestions, ...u1OnlyQuestions, ...u2OnlyQuestions];
        return Array.from(new Map(combined.map(q => [q.slug, q])).values());
    }
  }, [selectedBucket, commonQuestions, u1OnlyQuestions, u2OnlyQuestions]);

  const processedQuestions = useMemo(() => {
    let result = [...activeQuestions];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        item => 
          item.title.toLowerCase().includes(q) || 
          item.slug.toLowerCase().includes(q) || 
          item.id.toString().includes(q)
      );
    }

    if (difficultyFilter !== 'all') {
      result = result.filter(item => item.difficulty === difficultyFilter);
    }

    if (sortConfig) {
      result.sort((a, b) => {
        let aValue: any = a[sortConfig.key];
        let bValue: any = b[sortConfig.key];

        if (sortConfig.key === 'id') {
          const aNum = Number(aValue);
          const bNum = Number(bValue);
          if (!isNaN(aNum) && !isNaN(bNum)) {
            aValue = aNum;
            bValue = bNum;
          }
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return result;
  }, [activeQuestions, searchQuery, difficultyFilter, sortConfig]);

  const handleSort = (key: 'id' | 'title' | 'difficulty') => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getDifficultyCounts = (list: SolvedQuestion[]) => {
    return list.reduce(
      (acc, curr) => {
        if (curr.difficulty === 1) acc.easy++;
        else if (curr.difficulty === 2) acc.medium++;
        else if (curr.difficulty === 3) acc.hard++;
        return acc;
      },
      { easy: 0, medium: 0, hard: 0 }
    );
  };

  const activeStats = getDifficultyCounts(activeQuestions);
  const totalUnique = commonQuestions.length + u1OnlyQuestions.length + u2OnlyQuestions.length;

  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Question ID,Question Title,Difficulty,LeetCode URL,Solved By\n';

    processedQuestions.forEach(q => {
      const difficulty = q.difficulty === 1 ? 'Easy' : q.difficulty === 2 ? 'Medium' : 'Hard';
      const url = `https://leetcode.com/problems/${q.slug}/`;
      
      let solvedBy = '';
      if (selectedBucket === 'common') solvedBy = 'Both';
      else if (selectedBucket === 'u1-only') solvedBy = u1Name;
      else if (selectedBucket === 'u2-only') solvedBy = u2Name;
      else {
        const has1 = u1Map.has(q.slug);
        const has2 = u2Map.has(q.slug);
        solvedBy = has1 && has2 ? 'Both' : has1 ? u1Name : u2Name;
      }

      const escapedTitle = q.title.includes(',') ? `"${q.title}"` : q.title;
      csvContent += `${q.id},${escapedTitle},${difficulty},${url},${solvedBy}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const filename = `leetcode_comparison_${selectedBucket}_${new Date().toISOString().slice(0,10)}.csv`;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Top Banner Control */}
      <div className="results-header-row">
        <div className="results-header-title">
          <span className="results-header-tag">Comparison Active</span>
          <h2 className="results-header-names">
            <Sparkles size={18} style={{ color: 'var(--brand-primary)' }} />
            {u1Name} <span className="vs">vs</span> {u2Name}
          </h2>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={handleShareLink}
            className="btn btn-primary"
            style={{ 
              padding: '8px 16px', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              background: 'linear-gradient(135deg, #007aff 0%, #00e5ff 100%)',
              color: '#fff',
              border: 'none'
            }}
          >
            {shareCopied ? (
              <>
                <Check size={12} />
                Link Copied!
              </>
            ) : (
              <>
                <Share2 size={12} />
                Share Comparison
              </>
            )}
          </button>

          <button
            onClick={onReset}
            className="btn btn-secondary"
            style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={12} />
            Reset Comparison
          </button>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div className="results-analytics-row">
        {/* Venn Diagram Visualizer Card */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 'bold', color: '#fff', textAlign: 'center', marginBottom: '4px' }}>Interactive Overlap Venn Diagram</h3>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '16px' }}>
              Click on circles or intersection to filter questions.
            </p>
            
            <div className="venn-container">
              <svg viewBox="0 0 400 200" width="100%" height="100%" style={{ maxWidth: '440px', margin: '0 auto', display: 'block', overflow: 'visible' }}>
                {/* Left Circle Group */}
                <g onClick={() => setSelectedBucket('u1-only')} style={{ cursor: 'pointer' }}>
                  <path 
                    d="M 200 37.55 A 80 80 0 0 0 200 162.45 A 80 80 0 1 1 200 37.55" 
                    className={`venn-path-left ${selectedBucket === 'u1-only' ? 'active' : ''}`}
                  />
                  <text x="120" y="85" textAnchor="middle" fill="#007aff" fontSize="9" fontWeight="700" letterSpacing="0.5">ONLY {u1DisplayName.toUpperCase()}</text>
                  <text x="120" y="112" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="800" style={{ pointerEvents: 'none' }}>{u1OnlyQuestions.length}</text>
                  <text x="120" y="126" textAnchor="middle" fill="rgba(0, 122, 255, 0.7)" fontSize="8" style={{ pointerEvents: 'none' }}>solved</text>
                </g>

                {/* Right Circle Group */}
                <g onClick={() => setSelectedBucket('u2-only')} style={{ cursor: 'pointer' }}>
                  <path 
                    d="M 200 37.55 A 80 80 0 1 1 200 162.45 A 80 80 0 0 0 200 37.55" 
                    className={`venn-path-right ${selectedBucket === 'u2-only' ? 'active' : ''}`}
                  />
                  <text x="280" y="85" textAnchor="middle" fill="#ffa116" fontSize="9" fontWeight="700" letterSpacing="0.5">ONLY {u2DisplayName.toUpperCase()}</text>
                  <text x="280" y="112" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="800" style={{ pointerEvents: 'none' }}>{u2OnlyQuestions.length}</text>
                  <text x="280" y="126" textAnchor="middle" fill="rgba(255, 161, 22, 0.7)" fontSize="8" style={{ pointerEvents: 'none' }}>solved</text>
                </g>

                {/* Center Intersection Group */}
                <g onClick={() => setSelectedBucket('common')} style={{ cursor: 'pointer' }}>
                  <path 
                    d="M 200 37.55 A 80 80 0 0 1 200 162.45 A 80 80 0 0 1 200 37.55" 
                    className={`venn-path-intersection ${selectedBucket === 'common' ? 'active' : ''}`}
                  />
                  <text x="200" y="88" textAnchor="middle" fill="#2cbb5d" fontSize="8" fontWeight="800" letterSpacing="0.5">SHARED</text>
                  <text x="200" y="112" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="800" style={{ pointerEvents: 'none' }}>{commonQuestions.length}</text>
                  <text x="200" y="124" textAnchor="middle" fill="rgba(44, 187, 93, 0.7)" fontSize="7" style={{ pointerEvents: 'none' }}>common</text>
                </g>
              </svg>
            </div>
          </div>

          <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '16px', marginTop: '12px' }}>
            <button
              onClick={() => setSelectedBucket('all')}
              className={`table-filter-btn ${selectedBucket === 'all' ? 'active' : ''}`}
              style={{ fontSize: '11px', padding: '6px 16px' }}
            >
              Show Combined Unique Questions List ({totalUnique})
            </button>
          </div>
        </div>

        {/* Selected Bucket Stats Card */}
        <div className="active-filter-panel glass-panel">
          <div>
            <div className="active-filter-header">
              <Filter size={12} style={{ color: 'var(--brand-primary)' }} />
              Active Target
            </div>
            
            <h3 className="active-filter-title">
              {selectedBucket === 'common' && 'Common Bucket'}
              {selectedBucket === 'u1-only' && `Only by ${u1Name}`}
              {selectedBucket === 'u2-only' && `Only by ${u2Name}`}
              {selectedBucket === 'all' && 'All Unique Problems'}
            </h3>
            
            <p className="active-filter-desc">
              {selectedBucket === 'common' && `These are the ${commonQuestions.length} questions solved by both profiles. These are great to review together.`}
              {selectedBucket === 'u1-only' && `These are the ${u1OnlyQuestions.length} questions completed by ${u1Name} but not by ${u2Name}.`}
              {selectedBucket === 'u2-only' && `These are the ${u2OnlyQuestions.length} questions completed by ${u2Name} but not by ${u1Name}.`}
              {selectedBucket === 'all' && 'All unique solved problems from both profiles combined.'}
            </p>

            <div className="active-filter-difficulties">
              <div className="active-diff-row">
                <span className="active-diff-label" style={{ color: 'var(--brand-easy)' }}>
                  <span className="dot dot-easy"></span>
                  Easy
                </span>
                <span className="active-diff-val">{activeStats.easy}</span>
              </div>

              <div className="active-diff-row">
                <span className="active-diff-label" style={{ color: 'var(--brand-medium)' }}>
                  <span className="dot dot-medium"></span>
                  Medium
                </span>
                <span className="active-diff-val">{activeStats.medium}</span>
              </div>

              <div className="active-diff-row">
                <span className="active-diff-label" style={{ color: 'var(--brand-hard)' }}>
                  <span className="dot dot-hard"></span>
                  Hard
                </span>
                <span className="active-diff-val">{activeStats.hard}</span>
              </div>
            </div>
          </div>

          <div className="active-total-box">
            <span className="active-total-lbl">Total in active bucket</span>
            <span className="active-total-val">{activeQuestions.length}</span>
          </div>
        </div>
      </div>

      {/* Main Filterable Table Section */}
      <div className="table-section-card glass-panel">
        
        {/* Controls: Search, Difficulty filters, Export */}
        <div className="table-controls-row">
          <div className="table-search-wrapper">
            <Search className="table-search-icon" size={14} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID or title..."
              className="table-search-input"
            />
          </div>

          <div className="table-filters-wrapper">
            <span className="table-filter-lbl">Difficulty:</span>
            <button
              onClick={() => setDifficultyFilter('all')}
              className={`table-filter-btn ${difficultyFilter === 'all' ? 'active' : ''}`}
            >
              All
            </button>
            <button
              onClick={() => setDifficultyFilter(1)}
              className={`table-filter-btn ${difficultyFilter === 1 ? 'active easy' : ''}`}
            >
              Easy
            </button>
            <button
              onClick={() => setDifficultyFilter(2)}
              className={`table-filter-btn ${difficultyFilter === 2 ? 'active medium' : ''}`}
            >
              Medium
            </button>
            <button
              onClick={() => setDifficultyFilter(3)}
              className={`table-filter-btn ${difficultyFilter === 3 ? 'active hard' : ''}`}
            >
              Hard
            </button>

            <span className="table-divider-line"></span>

            <button
              onClick={handleExportCSV}
              disabled={processedQuestions.length === 0}
              className={`btn btn-secondary ${processedQuestions.length === 0 ? 'btn-disabled' : ''}`}
              style={{ padding: '6px 12px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Download size={12} />
              Export CSV
            </button>
          </div>
        </div>

        {/* Table list */}
        {processedQuestions.length === 0 ? (
          <div className="table-empty-box">
            <p className="lbl">No questions found</p>
            <p className="sub">Try adjusting your filters or search query.</p>
          </div>
        ) : (
          <div className="table-data-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th onClick={() => handleSort('id')} style={{ width: '10%' }}>
                    <div className="th-content">
                      ID
                      <ArrowUpDown size={10} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('title')} style={{ width: '45%' }}>
                    <div className="th-content">
                      Title
                      <ArrowUpDown size={10} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('difficulty')} style={{ width: '15%' }}>
                    <div className="th-content th-center">
                      Difficulty
                      <ArrowUpDown size={10} />
                    </div>
                  </th>
                  <th style={{ width: '18%', textAlign: 'center' }}>Solved By</th>
                  <th style={{ width: '12%', textAlign: 'right' }}>Open</th>
                </tr>
              </thead>
              <tbody>
                {processedQuestions.map((q) => {
                  const hasU1 = u1Map.has(q.slug);
                  const hasU2 = u2Map.has(q.slug);

                  return (
                    <tr key={q.slug}>
                      <td className="td-id">
                        #{q.id}
                      </td>
                      <td className="td-title">
                        <a 
                          href={`https://leetcode.com/problems/${q.slug}/`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                        >
                          {q.title}
                        </a>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`td-diff-badge ${
                          q.difficulty === 1 ? 'easy' :
                          q.difficulty === 2 ? 'medium' :
                          'hard'
                        }`}>
                          {q.difficulty === 1 ? 'Easy' : q.difficulty === 2 ? 'Medium' : 'Hard'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {hasU1 && hasU2 ? (
                          <span className="td-status-badge both">
                            Both
                          </span>
                        ) : hasU1 ? (
                          <span className="td-status-badge user1" title={u1Name}>
                            {u1Name}
                          </span>
                        ) : (
                          <span className="td-status-badge user2" title={u2Name}>
                            {u2Name}
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <a 
                          href={`https://leetcode.com/problems/${q.slug}/`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="td-action-link"
                        >
                          <ChevronRight size={13} />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Counter */}
        <div className="table-footer-summary">
          <span>Showing {processedQuestions.length} of {activeQuestions.length} questions in this list</span>
          <span>Click any question to view details on LeetCode.</span>
        </div>
      </div>
    </div>
  );
};
