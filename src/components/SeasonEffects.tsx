import React, { useState, useEffect, useRef } from 'react';

export type Season = 'sunny' | 'rainy' | 'snowy' | 'thunder' | 'autumn';

interface SeasonEffectsProps {
  currentSeason: Season;
  setSeason: (season: Season) => void;
}

interface ClickParticle {
  id: number;
  char: string;
  x: number;
  y: number;
  dx: string;
  dy: string;
  rot: string;
}

interface LightningSegment {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  width: number;
}

// Generate jagged branching lightning bolt coordinates
function generateLightningBolt(
  x: number,
  y: number,
  length: number,
  angle: number,
  branchProbability: number,
  maxBranching: number,
  width: number
): LightningSegment[] {
  const segments: LightningSegment[] = [];
  
  function createBranch(currX: number, currY: number, currLength: number, currAngle: number, depth: number) {
    if (depth > maxBranching || currLength < 10) return;
    
    // Number of zigzag segments in this branch
    const steps = Math.floor(Math.random() * 4) + 8; // 8 to 11 steps
    const stepLength = currLength / steps;
    
    let activeX = currX;
    let activeY = currY;
    
    for (let i = 0; i < steps; i++) {
      // Add jagged angles and slight variations
      const nextAngle = currAngle + (Math.random() * 0.4 - 0.2);
      const nextX = activeX + Math.sin(nextAngle) * stepLength + (Math.random() * 8 - 4);
      const nextY = activeY + Math.cos(nextAngle) * stepLength;
      
      segments.push({
        startX: activeX,
        startY: activeY,
        endX: nextX,
        endY: nextY,
        width: Math.max(0.6, width / (depth + 1))
      });
      
      // Spawn sub-branches with minor offset angles
      if (Math.random() < branchProbability && depth < maxBranching) {
        const branchAngle = nextAngle + (Math.random() * 0.8 - 0.4 + (Math.random() > 0.5 ? 0.45 : -0.45));
        createBranch(nextX, nextY, currLength * (0.4 + Math.random() * 0.3), branchAngle, depth + 1);
      }
      
      activeX = nextX;
      activeY = nextY;
    }
  }
  
  createBranch(x, y, length, angle, 0);
  return segments;
}

export const SeasonEffects: React.FC<SeasonEffectsProps> = ({ currentSeason, setSeason }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bunnyActive, setBunnyActive] = useState(false);
  const [bunnySpeech, setBunnySpeech] = useState<string | null>(null);
  const [clickParticles, setClickParticles] = useState<ClickParticle[]>([]);
  const nextParticleId = useRef(0);
  
  // Auto-cycle seasons randomly every 1 minute
  useEffect(() => {
    const seasonsList: Season[] = ['sunny', 'rainy', 'snowy', 'thunder', 'autumn'];
    const interval = setInterval(() => {
      const otherSeasons = seasonsList.filter(s => s !== currentSeason);
      const randomSeason = otherSeasons[Math.floor(Math.random() * otherSeasons.length)];
      setSeason(randomSeason);
    }, 60000); // 1 minute (60,000 ms)

    return () => clearInterval(interval);
  }, [currentSeason, setSeason]);

  // Hopping Bunny random trigger
  useEffect(() => {
    const bunnyInterval = setInterval(() => {
      if (!bunnyActive && Math.random() < 0.45) {
        setBunnyActive(true);
        setBunnySpeech(null);
      }
    }, 12000); // check every 12 seconds

    return () => clearInterval(bunnyInterval);
  }, [bunnyActive]);

  // Trigger speech quotes and auto-hide timing when bunny is active
  useEffect(() => {
    if (!bunnyActive) return;

    // Trigger a random speech quote at 3.5 seconds
    const quoteTimer = setTimeout(() => {
      const quotes = [
        'Hi there! 🐇',
        'Doing some coding? 💻',
        'I believe in you! 🥕',
        'Keep optimizing! 🧠',
        'A cute bunny has appeared! ✨'
      ];
      setBunnySpeech(quotes[Math.floor(Math.random() * quotes.length)]);
    }, 3500);

    // Hide speech quote at 7.5 seconds
    const hideSpeechTimer = setTimeout(() => {
      setBunnySpeech(null);
    }, 7500);

    // Automatically deactivate bunny after 14 seconds (matching CSS animation duration)
    const deactivateTimer = setTimeout(() => {
      setBunnyActive(false);
      setBunnySpeech(null);
    }, 14000);

    return () => {
      clearTimeout(quoteTimer);
      clearTimeout(hideSpeechTimer);
      clearTimeout(deactivateTimer);
    };
  }, [bunnyActive]);

  // Click handler for Bunny: Spawns particle burst + random quote
  const handleBunnyClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const startX = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;

    const emojis = ['🥕', '❤️', '✨', '⭐', '🍀', '🌟', '🥬'];
    const newParticles: ClickParticle[] = [];

    // Spawn 10 bursting emoji particles
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 90 + 70; // flight distance
      const dx = `${Math.cos(angle) * distance}px`;
      const dy = `${Math.sin(angle) * distance - 40}px`; // bias slightly upward
      const rot = `${Math.random() * 360}deg`;

      newParticles.push({
        id: nextParticleId.current++,
        char: emojis[Math.floor(Math.random() * emojis.length)],
        x: startX,
        y: startY,
        dx,
        dy,
        rot
      });
    }

    setClickParticles(prev => [...prev, ...newParticles]);

    // Clean up particles
    setTimeout(() => {
      setClickParticles(prev => prev.filter(p => !newParticles.some(np => np.id === p.id)));
    }, 850);

    const clickQuotes = [
      'Squeak! I love carrots! 🥕',
      'Hop hop! High jump! 🐇',
      'You found a secret! ⭐',
      'Keep crushing LeetCode! 🏆',
      'Thank you for the pets! ❤️'
    ];
    setBunnySpeech(clickQuotes[Math.floor(Math.random() * clickQuotes.length)]);
  };

  // Canvas Particle System & Lightning Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Particle class definition
    class Particle {
      x = 0;
      y = 0;
      size = 0;
      speedY = 0;
      speedX = 0;
      angle = 0;
      spin = 0;
      color = '';

      constructor(type: Season) {
        this.reset(type, true);
      }

      reset(type: Season, initial = false) {
        this.x = Math.random() * width;
        this.y = initial ? Math.random() * height : -20;
        this.angle = Math.random() * Math.PI * 2;

        if (type === 'sunny') {
          this.size = Math.random() * 3.5 + 1;
          this.speedY = -(Math.random() * 0.35 + 0.15); // Float upwards
          this.speedX = Math.random() * 0.4 - 0.2;
          this.color = `rgba(255, 184, 0, ${Math.random() * 0.2 + 0.05})`;
        } else if (type === 'rainy' || type === 'thunder') {
          this.size = Math.random() * 1.5 + 0.8;
          this.speedY = Math.random() * 9 + 7; // Fast fall
          this.speedX = -2.5; // Wind drift
          this.color = `rgba(0, 122, 255, ${Math.random() * 0.35 + 0.1})`;
        } else if (type === 'snowy') {
          this.size = Math.random() * 2.8 + 0.8;
          this.speedY = Math.random() * 1.2 + 0.4; // Slow fall
          this.speedX = Math.random() * 0.8 - 0.4;
          this.color = `rgba(255, 255, 255, ${Math.random() * 0.55 + 0.2})`;
        } else if (type === 'autumn') {
          this.size = Math.random() * 9 + 5;
          this.speedY = Math.random() * 1.4 + 0.7;
          this.speedX = Math.random() * 1.2 - 0.3; // drift rightwards
          this.spin = Math.random() * 0.03 - 0.015;
          const colors = [
            'rgba(239, 71, 67, 0.45)',  // Red leaf
            'rgba(255, 161, 22, 0.45)', // Orange leaf
            'rgba(255, 184, 0, 0.45)',  // Yellow leaf
            'rgba(141, 110, 99, 0.45)'  // Brown leaf
          ];
          this.color = colors[Math.floor(Math.random() * colors.length)];
        }
      }

      update(type: Season) {
        this.y += this.speedY;
        this.x += this.speedX;
        this.angle += this.spin;

        if (type === 'sunny' && this.y < -20) this.reset(type);
        else if (this.y > height + 20) this.reset(type);
        if (this.x < -20 || this.x > width + 20) this.reset(type);
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        if (currentSeason === 'sunny' || currentSeason === 'snowy') {
          ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
          ctx.fillStyle = this.color;
          ctx.fill();
        } else if (currentSeason === 'rainy' || currentSeason === 'thunder') {
          ctx.moveTo(this.x, this.y);
          ctx.lineTo(this.x + this.speedX * 1.5, this.y + this.speedY * 1.5);
          ctx.strokeStyle = this.color;
          ctx.lineWidth = this.size;
          ctx.stroke();
        } else if (currentSeason === 'autumn') {
          ctx.save();
          ctx.translate(this.x, this.y);
          ctx.rotate(this.angle);
          ctx.fillStyle = this.color;
          ctx.ellipse(0, 0, this.size, this.size / 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    const particleCount = currentSeason === 'sunny' ? 60 : currentSeason === 'snowy' ? 100 : currentSeason === 'autumn' ? 40 : 130;
    const particles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle(currentSeason));
    }

    // Lightning details for thunder
    let flashOpacity = 0;
    let activeLightning: LightningSegment[] = [];
    let lightningTimer = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Branching lightning rendering
      if (currentSeason === 'thunder') {
        if (Math.random() < 0.0055 && lightningTimer <= 0) {
          // Trigger a strike
          flashOpacity = 0.85;
          lightningTimer = 30; // lasts for 30 frames
          
          activeLightning = [];
          const startX = Math.random() * width;
          // Generate primary bolt
          activeLightning.push(...generateLightningBolt(startX, 0, height * 0.88, 0, 0.16, 2, 4));
          
          // 40% chance of a secondary parallel bolt
          if (Math.random() < 0.4) {
            const startX2 = Math.random() * width;
            activeLightning.push(...generateLightningBolt(startX2, 0, height * 0.65, 0.25 - Math.random() * 0.5, 0.12, 2, 2.5));
          }

          // Trigger brief CSS screen shake on document body
          document.body.classList.add('thunder-shake');
          setTimeout(() => {
            document.body.classList.remove('thunder-shake');
          }, 350);
        }

        if (lightningTimer > 0) {
          lightningTimer--;

          // Double flash spike at frame 22
          if (lightningTimer === 22) {
            flashOpacity = 0.9;
          }

          // Draw double-flash white translucent background overlay
          if (flashOpacity > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${flashOpacity * 0.16})`;
            ctx.fillRect(0, 0, width, height);
            flashOpacity -= 0.045;
          }

          // Render lightning lines (lightning stays on screen for first 20 frames of strike)
          if (lightningTimer > 10) {
            // Apply crackling glow
            ctx.shadowBlur = 20;
            ctx.shadowColor = 'rgba(176, 38, 255, 0.9)';
            
            // Core bolt (thick, bright white/pink)
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            activeLightning.forEach((seg) => {
              ctx.beginPath();
              ctx.moveTo(seg.startX, seg.startY);
              ctx.lineTo(seg.endX, seg.endY);
              ctx.lineWidth = seg.width;
              ctx.stroke();
            });

            // Outer blur bolt corona
            ctx.shadowBlur = 32;
            ctx.strokeStyle = 'rgba(176, 38, 255, 0.4)';
            activeLightning.forEach((seg) => {
              ctx.beginPath();
              ctx.moveTo(seg.startX, seg.startY);
              ctx.lineTo(seg.endX, seg.endY);
              ctx.lineWidth = seg.width * 2.8;
              ctx.stroke();
            });

            // Reset canvas shadow states
            ctx.shadowBlur = 0;
          }
        }
      }

      // Update and draw weather particles
      particles.forEach((p) => {
        p.update(currentSeason);
        p.draw();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [currentSeason]);

  return (
    <>
      {/* Canvas Layer */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: 1
        }}
      />

      {/* Bunny Burst click particles layer */}
      {clickParticles.map(p => (
        <span
          key={p.id}
          className="burst-particle"
          style={{
            left: `${p.x}px`,
            top: `${p.y}px`,
            '--dx': p.dx,
            '--dy': p.dy,
            '--rot': p.rot,
          } as React.CSSProperties}
        >
          {p.char}
        </span>
      ))}

      {/* Hopping Cute Vector SVG Bunny */}
      {bunnyActive && (
        <div 
          onClick={handleBunnyClick}
          className="bunny-travelling"
          style={{
            position: 'fixed',
            bottom: '12px',
            zIndex: 98,
            cursor: 'pointer',
            userSelect: 'none',
            transformOrigin: 'bottom center'
          }}
          title="Click me! 🥕"
        >
          {bunnySpeech && (
            <div 
              style={{
                position: 'absolute',
                bottom: '64px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(255,255,255,0.96)',
                color: '#090d16',
                padding: '5px 10px',
                borderRadius: '10px',
                fontSize: '11px',
                fontWeight: 'bold',
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
                border: '1.5px solid #e2e8f0',
                zIndex: 100
              }}
            >
              {bunnySpeech}
              {/* speech bubble pointer */}
              <div 
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 0,
                  height: 0,
                  borderLeft: '5px solid transparent',
                  borderRight: '5px solid transparent',
                  borderTop: '5px solid rgba(255,255,255,0.96)'
                }}
              />
            </div>
          )}

          {/* Cute Vector SVG Bunny */}
          <svg width="60" height="60" viewBox="0 0 60 60" style={{ display: 'block' }}>
            {/* Fluffy tail (at the back-left) */}
            <circle 
              cx="11" 
              cy="42" 
              r="5" 
              fill="#f8fafc" 
              stroke="#e2e8f0" 
              strokeWidth="1" 
              className="bunny-tail" 
              style={{ transformOrigin: '11px 42px' }} 
            />
            
            {/* Fluffy Feet */}
            <circle cx="20" cy="51" r="5" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1" />
            <circle cx="40" cy="51" r="5" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1" />
            <circle cx="20" cy="51" r="2.5" fill="#fda4af" />
            <circle cx="40" cy="51" r="2.5" fill="#fda4af" />
            
            {/* Bunny Body */}
            <ellipse cx="30" cy="38" rx="19" ry="14" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
            
            {/* Bunny Head */}
            <circle cx="30" cy="25" r="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
            
            {/* Left Ear */}
            <g className="bunny-ear-left" style={{ transformOrigin: '22px 25px' }}>
              <path d="M19,13 C17,6 21,6 23,13 L24,23 L18,23 Z" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.2" />
              <path d="M20,14 C19,9 21,9 22,14 L23,21 L19,21 Z" fill="#fda4af" />
            </g>

            {/* Right Ear */}
            <g className="bunny-ear-right" style={{ transformOrigin: '38px 25px' }}>
              <path d="M41,13 C43,6 39,6 37,13 L36,23 L42,23 Z" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.2" />
              <path d="M40,14 C41,9 39,9 38,14 L37,21 L41,21 Z" fill="#fda4af" />
            </g>
            
            {/* Eyes */}
            <circle cx="26" cy="23" r="1.5" fill="#0f172a" />
            <circle cx="34" cy="23" r="1.5" fill="#0f172a" />
            <circle cx="25.5" cy="22.2" r="0.5" fill="#fff" />
            <circle cx="33.5" cy="22.2" r="0.5" fill="#fff" />
            
            {/* Blush cheeks */}
            <circle cx="22" cy="26" r="1.8" fill="#fecdd3" />
            <circle cx="38" cy="26" r="1.8" fill="#fecdd3" />
            
            {/* Nose */}
            <polygon points="29,25 31,25 30,26.5" fill="#f43f5e" />
            
            {/* Mouth */}
            <path d="M28.5,28 C29,29 30,29 30,28 C30,29 31,29 31.5,28" fill="none" stroke="#64748b" strokeWidth="1" strokeLinecap="round" />
          </svg>
        </div>
      )}
    </>
  );
};
