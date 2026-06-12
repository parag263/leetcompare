import React, { useState } from 'react';
import { fetchUserProfile } from '../utils/leetcodeApi';
import type { LeetCodeProfile } from '../utils/leetcodeApi';
import { Search, Loader2, AlertCircle, Award, CheckCircle2, Flame, User, ExternalLink } from 'lucide-react';

export const QuickCompare: React.FC = () => {
  const [u1, setU1] = useState('');
  const [u2, setU2] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile1, setProfile1] = useState<LeetCodeProfile | null>(null);
  const [profile2, setProfile2] = useState<LeetCodeProfile | null>(null);

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!u1.trim() || !u2.trim()) {
      setError('Please enter both usernames');
      return;
    }
    if (u1.trim().toLowerCase() === u2.trim().toLowerCase()) {
      setError('Please enter two different usernames');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [p1, p2] = await Promise.all([
        fetchUserProfile(u1),
        fetchUserProfile(u2)
      ]);
      
      setProfile1(p1);
      setProfile2(p2);
    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching profiles.');
    } finally {
      setLoading(false);
    }
  };

  const getCommonRecent = () => {
    if (!profile1 || !profile2) return [];
    const p2Slugs = new Set(profile2.recentAc.map(item => item.titleSlug));
    return profile1.recentAc.filter(item => p2Slugs.has(item.titleSlug));
  };

  const commonRecent = getCommonRecent();
  const commonRecentSlugs = new Set(commonRecent.map(item => item.titleSlug));

  return (
    <div style={{ width: '100%' }}>
      {/* Input Form */}
      <form onSubmit={handleCompare} className="compare-form glass-panel">
        <div className="form-inputs-row">
          <div className="input-group">
            <label className="input-label">
              <User size={12} style={{ color: 'var(--brand-primary)' }} />
              LeetCode Profile 1 ID
            </label>
            <input
              type="text"
              value={u1}
              onChange={(e) => setU1(e.target.value)}
              placeholder="e.g. tourpranjan"
              disabled={loading}
              className="form-input"
            />
          </div>

          <div className="input-group">
            <label className="input-label">
              <User size={12} style={{ color: 'var(--brand-primary)' }} />
              LeetCode Profile 2 ID
            </label>
            <input
              type="text"
              value={u2}
              onChange={(e) => setU2(e.target.value)}
              placeholder="e.g. cracking_code"
              disabled={loading}
              className="form-input"
            />
          </div>
        </div>

        <div className="compare-form-submit-row">
          <button
            type="submit"
            disabled={loading}
            className={`btn btn-primary ${loading ? 'btn-disabled' : ''}`}
            style={{ minWidth: '150px' }}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                Fetching...
              </>
            ) : (
              <>
                <Search size={16} />
                Compare Profiles
              </>
            )}
          </button>
        </div>
      </form>

      {/* Error Message */}
      {error && (
        <div 
          className="glass-panel animate-fade-in" 
          style={{ 
            borderColor: 'rgba(239, 71, 67, 0.3)', 
            background: 'rgba(239, 71, 67, 0.05)', 
            padding: '16px', 
            maxWidth: '600px', 
            margin: '0 auto 32px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            color: '#fca5a5',
            textAlign: 'left'
          }}
        >
          <AlertCircle className="shrink-0" size={20} style={{ color: 'var(--brand-hard)', marginTop: '2px' }} />
          <div>
            <h4 style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '4px' }}>Comparison Failed</h4>
            <p style={{ fontSize: '12px', opacity: 0.9 }}>{error}</p>
          </div>
        </div>
      )}

      {/* Profile Comparison Results */}
      {profile1 && profile2 && !loading && (
        <div className="comparison-grid animate-fade-in">
          {/* User 1 Card */}
          <div className="profile-card glass-panel left-indicator">
            <div>
              <div className="profile-header">
                <img 
                  src={profile1.avatar} 
                  alt={profile1.name} 
                  className="profile-avatar"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://assets.leetcode.com/users/default_avatar.jpg';
                  }}
                />
                <div className="profile-name-box">
                  <h3>{profile1.name}</h3>
                  <a 
                    href={`https://leetcode.com/${profile1.username}/`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="profile-username-link"
                  >
                    @{profile1.username}
                    <ExternalLink size={10} />
                  </a>
                </div>
              </div>

              <div className="profile-stats-mini">
                <div className="stats-card-mini">
                  <span className="stat-label">Global Rank</span>
                  <span className="stat-value">
                    {profile1.ranking > 0 ? `#${profile1.ranking.toLocaleString()}` : 'N/A'}
                  </span>
                </div>
                <div className="stats-card-mini">
                  <span className="stat-label">Contest Rating</span>
                  <span className="stat-value" style={{ color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {profile1.contestRating ? (
                      <>
                        <Award size={14} />
                        {profile1.contestRating}
                      </>
                    ) : (
                      'Unrated'
                    )}
                  </span>
                </div>
              </div>

              {/* Solved Progress */}
              <div style={{ textAlign: 'left' }}>
                <h4 className="problems-section-title">Solved Problems</h4>
                
                <div className="solved-total-row">
                  <span className="solved-total-label">Total Solved</span>
                  <span className="solved-total-value">{profile1.solvedCount.total}</span>
                </div>
                <div className="progress-bar-container">
                  <div className="progress-bar-fill" style={{ width: '100%', backgroundColor: 'var(--brand-blue)' }}></div>
                </div>

                <div className="difficulty-bars-list">
                  <div className="difficulty-bar-item">
                    <div className="difficulty-bar-header">
                      <span className="difficulty-bar-name" style={{ color: 'var(--brand-easy)' }}>
                        <span className="dot dot-easy"></span> Easy
                      </span>
                      <span className="difficulty-bar-value">{profile1.solvedCount.easy}</span>
                    </div>
                    <div className="difficulty-progress-container">
                      <div className="difficulty-progress-fill" style={{ width: `${(profile1.solvedCount.easy / Math.max(profile1.solvedCount.total, 1)) * 100}%`, backgroundColor: 'var(--brand-easy)' }}></div>
                    </div>
                  </div>

                  <div className="difficulty-bar-item">
                    <div className="difficulty-bar-header">
                      <span className="difficulty-bar-name" style={{ color: 'var(--brand-medium)' }}>
                        <span className="dot dot-medium"></span> Medium
                      </span>
                      <span className="difficulty-bar-value">{profile1.solvedCount.medium}</span>
                    </div>
                    <div className="difficulty-progress-container">
                      <div className="difficulty-progress-fill" style={{ width: `${(profile1.solvedCount.medium / Math.max(profile1.solvedCount.total, 1)) * 100}%`, backgroundColor: 'var(--brand-medium)' }}></div>
                    </div>
                  </div>

                  <div className="difficulty-bar-item">
                    <div className="difficulty-bar-header">
                      <span className="difficulty-bar-name" style={{ color: 'var(--brand-hard)' }}>
                        <span className="dot dot-hard"></span> Hard
                      </span>
                      <span className="difficulty-bar-value">{profile1.solvedCount.hard}</span>
                    </div>
                    <div className="difficulty-progress-container">
                      <div className="difficulty-progress-fill" style={{ width: `${(profile1.solvedCount.hard / Math.max(profile1.solvedCount.total, 1)) * 100}%`, backgroundColor: 'var(--brand-hard)' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Submissions */}
            <div className="submissions-section">
              <h4 className="submissions-section-title">
                <Flame size={12} className="text-orange-500" style={{ color: 'var(--brand-primary)' }} />
                Recent Accepted Solutions
              </h4>
              {profile1.recentAc.length === 0 ? (
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>No recent accepted submissions</p>
              ) : (
                <div className="submissions-list">
                  {profile1.recentAc.map((ac) => {
                    const isCommon = commonRecentSlugs.has(ac.titleSlug);
                    return (
                      <a 
                        key={ac.id} 
                        href={`https://leetcode.com/problems/${ac.titleSlug}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`submission-item ${isCommon ? 'common' : 'normal'}`}
                      >
                        <span className="submission-title" title={ac.title}>
                          {ac.title}
                        </span>
                        {isCommon ? (
                          <span className="submission-badge-common">
                            Common
                          </span>
                        ) : (
                          <span className="submission-date">
                            {new Date(Number(ac.timestamp) * 1000).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                          </span>
                        )}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Comparison / Overlap Analytics */}
          <div className="dashboard-card glass-panel">
            <div>
              <div className="dashboard-title-box">
                <CheckCircle2 size={18} style={{ color: 'var(--brand-primary)' }} />
                Comparison Dashboard
              </div>

              <div className="comparison-charts-list">
                {/* Total Solved Bar */}
                <div className="chart-item-box">
                  <h4 className="chart-item-title">Total Solved comparison</h4>
                  <div className="total-comparison-bars">
                    <div className="comparison-bar-row">
                      <div className="comparison-bar-header">
                        <span className="comparison-bar-user1">{profile1.name}</span>
                        <span style={{ fontWeight: 'bold' }}>{profile1.solvedCount.total}</span>
                      </div>
                      <div className="progress-bar-container" style={{ marginBottom: 0, height: '6px' }}>
                        <div 
                          className="progress-bar-fill" 
                          style={{ width: `${(profile1.solvedCount.total / Math.max(profile1.solvedCount.total, profile2.solvedCount.total, 1)) * 100}%`, backgroundColor: 'var(--brand-blue)' }}
                        ></div>
                      </div>
                    </div>

                    <div className="comparison-bar-row">
                      <div className="comparison-bar-header">
                        <span className="comparison-bar-user2">{profile2.name}</span>
                        <span style={{ fontWeight: 'bold' }}>{profile2.solvedCount.total}</span>
                      </div>
                      <div className="progress-bar-container" style={{ marginBottom: 0, height: '6px' }}>
                        <div 
                          className="progress-bar-fill" 
                          style={{ width: `${(profile2.solvedCount.total / Math.max(profile1.solvedCount.total, profile2.solvedCount.total, 1)) * 100}%`, backgroundColor: 'var(--brand-primary)' }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Difficulty Breakdown Side-by-Side */}
                <div className="chart-item-box">
                  <h4 className="chart-item-title">Difficulty comparison</h4>
                  <div className="difficulty-comparison-cards">
                    <div className="difficulty-comp-card easy-bg">
                      <span className="diff-comp-title easy-text">Easy</span>
                      <div className="diff-comp-values">
                        <span className="val-u1">{profile1.solvedCount.easy}</span>
                        <span className="val-vs">vs</span>
                        <span className="val-u2">{profile2.solvedCount.easy}</span>
                      </div>
                    </div>
                    <div className="difficulty-comp-card medium-bg">
                      <span className="diff-comp-title medium-text">Medium</span>
                      <div className="diff-comp-values">
                        <span className="val-u1">{profile1.solvedCount.medium}</span>
                        <span className="val-vs">vs</span>
                        <span className="val-u2">{profile2.solvedCount.medium}</span>
                      </div>
                    </div>
                    <div className="difficulty-comp-card hard-bg">
                      <span className="diff-comp-title hard-text">Hard</span>
                      <div className="diff-comp-values">
                        <span className="val-u1">{profile1.solvedCount.hard}</span>
                        <span className="val-vs">vs</span>
                        <span className="val-u2">{profile2.solvedCount.hard}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Overlap Summary Card */}
                <div className="chart-item-box">
                  <h4 className="chart-item-title">Recent Activity Overlap</h4>
                  <div className="overlap-summary-box">
                    <span className="overlap-value">{commonRecent.length}</span>
                    <span className="overlap-label">Common in last 20 ACs</span>
                    
                    {commonRecent.length > 0 ? (
                      <div className="overlap-tip-text">
                        Overlap detected! Check highlighted questions.
                      </div>
                    ) : (
                      <div className="overlap-tip-empty">
                        No overlap in recent ACs. Use "Full Comparison" to compare all solved questions.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '24px', textAlign: 'center' }}>
              💡 Handle queries are case-sensitive on the unofficial LeetCode API.
            </div>
          </div>

          {/* User 2 Card */}
          <div className="profile-card glass-panel right-indicator">
            <div>
              <div className="profile-header">
                <img 
                  src={profile2.avatar} 
                  alt={profile2.name} 
                  className="profile-avatar"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://assets.leetcode.com/users/default_avatar.jpg';
                  }}
                />
                <div className="profile-name-box">
                  <h3>{profile2.name}</h3>
                  <a 
                    href={`https://leetcode.com/${profile2.username}/`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="profile-username-link"
                    style={{ color: 'var(--brand-primary)' }}
                  >
                    @{profile2.username}
                    <ExternalLink size={10} />
                  </a>
                </div>
              </div>

              <div className="profile-stats-mini">
                <div className="stats-card-mini">
                  <span className="stat-label">Global Rank</span>
                  <span className="stat-value">
                    {profile2.ranking > 0 ? `#${profile2.ranking.toLocaleString()}` : 'N/A'}
                  </span>
                </div>
                <div className="stats-card-mini">
                  <span className="stat-label">Contest Rating</span>
                  <span className="stat-value" style={{ color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {profile2.contestRating ? (
                      <>
                        <Award size={14} />
                        {profile2.contestRating}
                      </>
                    ) : (
                      'Unrated'
                    )}
                  </span>
                </div>
              </div>

              {/* Solved Progress */}
              <div style={{ textAlign: 'left' }}>
                <h4 className="problems-section-title">Solved Problems</h4>
                
                <div className="solved-total-row">
                  <span className="solved-total-label">Total Solved</span>
                  <span className="solved-total-value">{profile2.solvedCount.total}</span>
                </div>
                <div className="progress-bar-container">
                  <div className="progress-bar-fill" style={{ width: '100%', backgroundColor: 'var(--brand-primary)' }}></div>
                </div>

                <div className="difficulty-bars-list">
                  <div className="difficulty-bar-item">
                    <div className="difficulty-bar-header">
                      <span className="difficulty-bar-name" style={{ color: 'var(--brand-easy)' }}>
                        <span className="dot dot-easy"></span> Easy
                      </span>
                      <span className="difficulty-bar-value">{profile2.solvedCount.easy}</span>
                    </div>
                    <div className="difficulty-progress-container">
                      <div className="difficulty-progress-fill" style={{ width: `${(profile2.solvedCount.easy / Math.max(profile2.solvedCount.total, 1)) * 100}%`, backgroundColor: 'var(--brand-easy)' }}></div>
                    </div>
                  </div>

                  <div className="difficulty-bar-item">
                    <div className="difficulty-bar-header">
                      <span className="difficulty-bar-name" style={{ color: 'var(--brand-medium)' }}>
                        <span className="dot dot-medium"></span> Medium
                      </span>
                      <span className="difficulty-bar-value">{profile2.solvedCount.medium}</span>
                    </div>
                    <div className="difficulty-progress-container">
                      <div className="difficulty-progress-fill" style={{ width: `${(profile2.solvedCount.medium / Math.max(profile2.solvedCount.total, 1)) * 100}%`, backgroundColor: 'var(--brand-medium)' }}></div>
                    </div>
                  </div>

                  <div className="difficulty-bar-item">
                    <div className="difficulty-bar-header">
                      <span className="difficulty-bar-name" style={{ color: 'var(--brand-hard)' }}>
                        <span className="dot dot-hard"></span> Hard
                      </span>
                      <span className="difficulty-bar-value">{profile2.solvedCount.hard}</span>
                    </div>
                    <div className="difficulty-progress-container">
                      <div className="difficulty-progress-fill" style={{ width: `${(profile2.solvedCount.hard / Math.max(profile2.solvedCount.total, 1)) * 100}%`, backgroundColor: 'var(--brand-hard)' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Submissions */}
            <div className="submissions-section">
              <h4 className="submissions-section-title">
                <Flame size={12} className="text-orange-500" style={{ color: 'var(--brand-primary)' }} />
                Recent Accepted Solutions
              </h4>
              {profile2.recentAc.length === 0 ? (
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>No recent accepted submissions</p>
              ) : (
                <div className="submissions-list">
                  {profile2.recentAc.map((ac) => {
                    const isCommon = commonRecentSlugs.has(ac.titleSlug);
                    return (
                      <a 
                        key={ac.id} 
                        href={`https://leetcode.com/problems/${ac.titleSlug}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`submission-item ${isCommon ? 'common' : 'normal'}`}
                      >
                        <span className="submission-title" title={ac.title}>
                          {ac.title}
                        </span>
                        {isCommon ? (
                          <span className="submission-badge-common">
                            Common
                          </span>
                        ) : (
                          <span className="submission-date">
                            {new Date(Number(ac.timestamp) * 1000).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                          </span>
                        )}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
