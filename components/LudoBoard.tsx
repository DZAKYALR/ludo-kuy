
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Player, PowerUpType, BoardTheme } from '../types';
import { POWERUP_ICONS, BASE_PATH_COORDS, SAFE_SPOTS_INDICES } from '../constants';

interface LudoBoardProps {
  players: Player[];
  powerUps: Record<number, PowerUpType>;
  boardColor?: string;
  theme: BoardTheme;
  currentPlayerIndex: number;
  disablePowerUpAnim?: boolean;
}

const LudoBoard: React.FC<LudoBoardProps> = ({ players, powerUps, boardColor = '#ffffff', theme = BoardTheme.CLASSIC, currentPlayerIndex, disablePowerUpAnim = false }) => {
  const calmTimes = [0, 0.5, 0.65, 0.8, 0.92, 1];
  const calmDuration = 4;

  // Motion recipes per power-up to make them feel alive/legible with ~2s idle breathing then action
const powerUpAnimations: Record<PowerUpType, any> = {
    [PowerUpType.MAGNET]: {
        animate: { x: [0, 0, 0, -4, 4, 0], scale: [1, 1.01, 1, 1.08, 0.99, 1], rotate: [0, 0.5, -0.5, -8, 8, 0], textShadow: ['0 0 2px rgba(0,0,0,0.5)', '0 0 3px rgba(0,0,0,0.5)', '0 0 2px rgba(0,0,0,0.5)', '0 0 10px rgba(148,163,184,0.8)', '0 0 2px rgba(0,0,0,0.5)'] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.SHIELD]: {
        animate: { scale: [1, 1.02, 1, 1.12, 1.02, 1], filter: ['drop-shadow(0 0 2px rgba(255,255,255,0.4))', 'drop-shadow(0 0 3px rgba(59,130,246,0.4))', 'drop-shadow(0 0 2px rgba(255,255,255,0.4))', 'drop-shadow(0 0 10px rgba(59,130,246,0.8))', 'drop-shadow(0 0 2px rgba(255,255,255,0.4))', 'drop-shadow(0 0 3px rgba(59,130,246,0.4))'] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.TRAP]: {
        animate: { y: [0, -1, 0, -3, 0, 0], opacity: [1, 0.97, 0.94, 0.6, 1, 0.95] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.DOUBLE]: {
        animate: { rotate: [0, 0, -8, 8, -8, 0], scale: [1, 1.02, 1, 1.08, 1, 1], x: [0, 0, 2, -2, 3, 0] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.SWAP]: {
        animate: { rotate: [0, 0, 0, 180, 360, 0], scale: [1, 1.01, 0.98, 0.9, 1, 1], y: [0, 0, 0, -4, 0, 0] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.DICE_PLUS]: {
        initial: { rotateX: 0, rotateY: 0 },
        animate: { rotateX: [0, 0, 0, 360], rotateY: [0, 0, 0, 360], scale: [1, 1.02, 1, 1.02] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: [0, 0.6, 0.75, 1] },
        style: { display: 'inline-block', transformStyle: 'preserve-3d' }
    },
    [PowerUpType.TELEPORT]: {
        animate: { scale: [1, 1.02, 1, 1.15, 0.95, 1.1], rotate: [0, 0, 0, -6, 6, 0], filter: ['drop-shadow(0 0 2px rgba(99,102,241,0.4))', 'drop-shadow(0 0 4px rgba(99,102,241,0.5))', 'drop-shadow(0 0 2px rgba(99,102,241,0.4))', 'drop-shadow(0 0 12px rgba(99,102,241,0.8))', 'drop-shadow(0 0 2px rgba(99,102,241,0.4))', 'drop-shadow(0 0 3px rgba(99,102,241,0.5))'] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.SHIELD_BREAKER]: {
        animate: { rotate: [0, 0, 0, -35, 0, -25], y: [0, 0, 0, -6, -2, -4] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.REVERSE]: {
        animate: { x: [0, 0, 0, -6, 6, 0], scale: [1, 1.01, 1, 1.07, 1, 1], rotate: [0, 0, 0, -12, 12, 0] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.EXTRA_KILL]: {
        animate: { y: [0, 0, 0, -8, 0, -5], scale: [1, 1.02, 1, 1.15, 1, 1.08], rotate: [0, 0, 0, -10, 10, 0] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    },
    [PowerUpType.ROCKET]: {
        animate: { y: [0, 0, 0, -10, 0, 0], x: [0, 0, 0, 2, 0, 0], scale: [1, 1.01, 1, 1.05, 1, 1] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeOut', times: calmTimes }
    },
    [PowerUpType.SAFE_BOOST]: {
        animate: { scale: [1, 1.02, 1, 1.2, 1.05, 1], opacity: [0.9, 0.98, 0.95, 1, 0.95, 0.92], rotate: [0, 0, 0, -10, 10, 0] },
        transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes }
    }
  };
  // Default fallback pulse
  const defaultPowerUpAnimation = { animate: { scale: [1, 1.02, 1, 1.05, 1.02, 1], opacity: [0.9, 0.97, 0.95, 1, 0.96, 0.93] }, transition: { repeat: Infinity, duration: calmDuration, ease: 'easeInOut', times: calmTimes } };
  
  // --- THEME ENGINE ---
  const styles = useMemo(() => {
      switch(theme) {
          case BoardTheme.WOOD:
              return {
                  container: "bg-[#5D4037] border-[#3E2723] border-8 shadow-[inset_0_0_50px_rgba(0,0,0,0.5)]",
                  bgPattern: {
                      backgroundImage: `repeating-linear-gradient(45deg, #6D4C41 0, #6D4C41 10px, #5D4037 10px, #5D4037 20px)`
                  },
                  cell: "border-[#8D6E63] bg-[#D7CCC8]",
                  powerUpCell: "bg-[#8D6E63] border-[#3E2723] text-amber-200",
                  base: "bg-[#D7CCC8] border-[#8D6E63] rounded-lg shadow-inner",
                  center: "bg-[#4E342E] border-[#3E2723]",
                  text: "text-[#3E2723]",
                  starColor: "text-[#FFD700]"
              };
          case BoardTheme.NEON:
              return {
                  container: "bg-slate-900 border-cyan-500 border-4 shadow-[0_0_20px_rgba(6,182,212,0.5)]",
                  bgPattern: {
                      backgroundImage: `linear-gradient(rgba(6,182,212,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.1) 1px, transparent 1px)`,
                      backgroundSize: '20px 20px'
                  },
                  cell: "border-cyan-500/30 bg-slate-900",
                  powerUpCell: "bg-slate-800 border-cyan-400 text-cyan-300 shadow-[0_0_10px_cyan]",
                  base: "bg-slate-800 border-cyan-400 rounded-none shadow-[0_0_10px_rgba(6,182,212,0.3)]",
                  center: "bg-slate-900 border-cyan-500",
                  text: "text-cyan-400",
                  starColor: "text-cyan-300 drop-shadow-[0_0_5px_cyan]"
              };
          case BoardTheme.PAPER:
              return {
                  container: "bg-white border-slate-300 border-4",
                  bgPattern: {
                      backgroundImage: `radial-gradient(#cbd5e1 1px, transparent 1px)`,
                      backgroundSize: '10px 10px'
                  },
                  cell: "border-slate-300 border-dashed bg-white",
                  powerUpCell: "bg-yellow-50 border-slate-400 border-dashed text-slate-600",
                  base: "bg-white border-slate-400 border-2 border-dashed rounded-xl",
                  center: "bg-slate-50 border-slate-300",
                  text: "text-slate-500 font-mono",
                  starColor: "text-slate-400"
              };
          case BoardTheme.MIDNIGHT:
              return {
                  container: "bg-[#1a1b26] border-[#414868] border-4",
                  bgPattern: {},
                  cell: "border-[#24283b] bg-[#1f2335]",
                  powerUpCell: "bg-[#292e42] border-[#565f89] text-[#7aa2f7]",
                  base: "bg-[#24283b] border-[#414868] rounded-xl",
                  center: "bg-[#1a1b26] border-[#565f89]",
                  text: "text-[#a9b1d6]",
                  starColor: "text-[#ff9e64]"
              };
          case BoardTheme.SPACE:
              return {
                  container: "bg-[#0B0F19] border-[#6366f1] border-4",
                  bgPattern: {
                      backgroundImage: `radial-gradient(white 1px, transparent 0)`,
                      backgroundSize: '40px 40px'
                  },
                  cell: "border-[#1e293b] bg-[#0f172a]/80",
                  powerUpCell: "bg-indigo-900/50 border-indigo-500 text-indigo-300",
                  base: "bg-[#0f172a] border-[#6366f1] rounded-2xl shadow-[0_0_15px_rgba(99,102,241,0.3)]",
                  center: "bg-[#0B0F19] border-[#6366f1]",
                  text: "text-indigo-300",
                  starColor: "text-yellow-300"
              };
          case BoardTheme.CANDY:
              return {
                  container: "bg-pink-50 border-pink-300 border-8",
                  bgPattern: {
                      backgroundImage: `repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(244,114,182,0.1) 10px, rgba(244,114,182,0.1) 20px)`
                  },
                  cell: "border-pink-200 bg-white",
                  powerUpCell: "bg-purple-50 border-purple-200 text-purple-400",
                  base: "bg-white border-pink-300 rounded-[2rem]",
                  center: "bg-pink-100 border-pink-300",
                  text: "text-pink-500 font-bold",
                  starColor: "text-pink-400"
              };
          case BoardTheme.CLASSIC:
          default:
              return {
                  container: "bg-slate-50 border-slate-800 border-4 shadow-2xl",
                  bgPattern: {},
                  cell: "border-[#e2e8f0] bg-white",
                  powerUpCell: "bg-blue-50 border-blue-200 text-blue-500",
                  base: "bg-white border-transparent rounded-3xl shadow-xl",
                  center: "bg-slate-800 border-slate-700",
                  text: "text-slate-500",
                  starColor: "text-slate-400"
              };
      }
  }, [theme]);

  // Map coordinate strings "x,y" to PowerUpType for O(1) rendering access
  const powerUpMap = useMemo(() => {
      const map: Record<string, {icon: string, type: PowerUpType}> = {};
      Object.keys(powerUps).forEach(key => {
          const idx = parseInt(key);
          if (SAFE_SPOTS_INDICES.includes(idx)) return; // never render on safe zones
          const coord = BASE_PATH_COORDS[idx];
          if (coord) {
              map[`${coord.x},${coord.y}`] = { icon: POWERUP_ICONS[powerUps[idx]], type: powerUps[idx] };
          }
      });
      return map;
  }, [powerUps]);

  // Player Colors cache
  const playerColors = useMemo(() => players.map(p => p.hex), [players]);
  const getColor = (idx: number) => playerColors[idx] || '#ccc';

  // Render Grid
  const gridCells = useMemo(() => {
      const renderCell = (x: number, y: number) => {
        const isBaseZone = (x < 6 && y >= 9) || (x < 6 && y < 6) || (x >= 9 && y < 6) || (x >= 9 && y >= 9);
        const isCenterZone = (x >= 6 && x <= 8 && y >= 6 && y <= 8);

        if (isBaseZone || isCenterZone) {
            return <div key={`${x}-${y}`} className="w-full h-full" />;
        }

        let cellStyle: React.CSSProperties = { };
        let content: React.ReactNode = null;
        let customClass = styles.cell;

        // PATHS & HOME RUNS
        if (x === 7 && y >= 9 && y <= 13) {
            cellStyle = { backgroundColor: getColor(0), opacity: theme === BoardTheme.NEON ? 0.3 : 0.8 };
            if (theme === BoardTheme.PAPER) cellStyle.border = `2px solid ${getColor(0)}`;
            if (y === 9) content = <span className={`${styles.text} font-bold text-xl`}>▲</span>;
        }
        if (y === 7 && x >= 1 && x <= 5) {
            cellStyle = { backgroundColor: getColor(1), opacity: theme === BoardTheme.NEON ? 0.3 : 0.8 };
            if (theme === BoardTheme.PAPER) cellStyle.border = `2px solid ${getColor(1)}`;
            if (x === 5) content = <span className={`${styles.text} font-bold text-xl`}>▶</span>;
        }
        if (x === 7 && y >= 1 && y <= 5) {
            cellStyle = { backgroundColor: getColor(2), opacity: theme === BoardTheme.NEON ? 0.3 : 0.8 };
            if (theme === BoardTheme.PAPER) cellStyle.border = `2px solid ${getColor(2)}`;
            if (y === 5) content = <span className={`${styles.text} font-bold text-xl`}>▼</span>;
        }
        if (y === 7 && x >= 9 && x <= 13) {
            cellStyle = { backgroundColor: getColor(3), opacity: theme === BoardTheme.NEON ? 0.3 : 0.8 };
            if (theme === BoardTheme.PAPER) cellStyle.border = `2px solid ${getColor(3)}`;
            if (x === 9) content = <span className={`${styles.text} font-bold text-xl`}>◀</span>;
        }

        // Starting squares
        if (x === 6 && y === 13) { cellStyle = { backgroundColor: getColor(0) }; content = <div className="w-3 h-3 rounded-full bg-white opacity-50" />; }
        if (x === 1 && y === 6) { cellStyle = { backgroundColor: getColor(1) }; content = <div className="w-3 h-3 rounded-full bg-white opacity-50" />; }
        if (x === 8 && y === 1) { cellStyle = { backgroundColor: getColor(2) }; content = <div className="w-3 h-3 rounded-full bg-white opacity-50" />; }
        if (x === 13 && y === 8) { cellStyle = { backgroundColor: getColor(3) }; content = <div className="w-3 h-3 rounded-full bg-white opacity-50" />; }
        
        // Star spots
        if ((x === 6 && y === 2) || (x === 2 && y === 8) || (x === 12 && y === 6) || (x === 8 && y === 12)) {
             return (
                <div key={`${x}-${y}`} className={`w-full h-full flex items-center justify-center border ${styles.cell.split(' ')[0]}`} style={{ backgroundColor: boardColor }}>
                    <span className={`${styles.starColor} text-lg`}>★</span>
                </div>
             );
        }
        
        // Powerups
        if (!content) {
            const pObj = powerUpMap[`${x},${y}`];
            if (pObj) {
                const motionCfg = powerUpAnimations[pObj.type] || defaultPowerUpAnimation;
                const phase = (((x + 1) * 13 + (y + 3) * 7 + pObj.type.length * 5) % 20) / 10; // up to ~2s stagger
                const repeatJitter = (((x + 5) * (y + 2) + pObj.type.length * 11) % 10) / 50; // up to ~0.2s
                const mergedTransition = {
                    ...(motionCfg.transition || {}),
                    delay: (motionCfg.transition?.delay || 0) + phase,
                    repeatDelay: (motionCfg.transition?.repeatDelay || 0) + repeatJitter
                };
                if (disablePowerUpAnim) {
                    content = (
                        <span className="text-2xl z-10 select-none">
                            {pObj.icon}
                        </span>
                    );
                } else {
                    content = (
                        <motion.span 
                            initial={motionCfg.initial}
                            animate={motionCfg.animate}
                            transition={mergedTransition}
                            className={`text-2xl filter drop-shadow-md z-10 select-none ${motionCfg.className || ''}`}
                            style={motionCfg.style}
                        >
                            {pObj.icon}
                        </motion.span>
                    );
                }
                customClass = styles.powerUpCell;
                cellStyle = {}; 
            } else {
                 // Normal Empty Cell
                 if (theme !== BoardTheme.NEON && theme !== BoardTheme.WOOD && theme !== BoardTheme.SPACE) {
                    cellStyle.backgroundColor = boardColor;
                 }
            }
        }

        return (
            <div key={`${x}-${y}`} className={`w-full h-full border flex items-center justify-center relative transition-colors duration-300 ${customClass}`} style={cellStyle}>
                {content}
            </div>
        );
      };

      const cells = [];
      for (let y = 0; y < 15; y++) {
        for (let x = 0; x < 15; x++) {
          cells.push(renderCell(x, y));
        }
      }
      return cells;
  }, [styles, boardColor, playerColors, powerUpMap, theme]);

  const BaseIsland = ({ idx, top, left, right, bottom }: any) => {
      const color = getColor(idx);
      const isTurn = currentPlayerIndex === idx;
      
      const isTopSide = idx === 1 || idx === 2;
      const labelPosClass = isTopSide ? 'top-2' : 'bottom-2';
      const rotationClass = isTopSide ? 'rotate-180' : '';

      return (
        <div 
            className={`absolute w-[36%] h-[36%] flex items-center justify-center p-4 transition-all duration-300 ${styles.base}`}
            style={{ borderColor: theme === BoardTheme.WOOD ? '#8D6E63' : (theme === BoardTheme.NEON ? color : 'transparent'), top, left, right, bottom, borderWidth: theme === BoardTheme.WOOD ? '4px' : (theme === BoardTheme.NEON ? '2px' : '0') }}
        >
            <div className={`w-full h-full flex flex-wrap content-center justify-center gap-2 relative overflow-hidden ${theme === BoardTheme.PAPER ? 'rounded-lg' : 'rounded-2xl'}`} style={{ backgroundColor: `${color}20` }}>
                {theme !== BoardTheme.PAPER && <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))]" style={{ '--tw-gradient-from': color, '--tw-gradient-to': 'transparent' } as any}></div>}
                {[0,1,2,3].map(i => (
                    <div key={i} className={`w-1/3 h-1/3 shadow-inner opacity-40 z-10 ${theme === BoardTheme.PAPER ? 'rounded-none border border-slate-400' : 'rounded-full'}`} style={{ backgroundColor: color }}></div>
                ))}
            </div>
            
            {/* Player Name Label (Chip) */}
            <div className={`absolute ${labelPosClass} w-full flex justify-center z-20 pointer-events-none`}>
                <div 
                  className={`
                    flex items-center justify-center gap-2 px-4 py-1.5 rounded-full transition-all duration-500
                    ${rotationClass}
                    ${isTurn 
                        ? 'bg-yellow-400 text-black font-black scale-110 shadow-[0_0_20px_rgba(250,204,21,0.6)] ring-4 ring-white z-50' 
                        : 'bg-black/40 text-white/60 font-bold scale-90 backdrop-blur-sm border border-white/10'
                    }
                  `}
                >
                    {isTurn && <span className="animate-pulse text-[10px]">▶</span>}
                    <span className="uppercase tracking-widest text-xs truncate max-w-[80px] md:max-w-[100px]">{players[idx].name}</span>
                    {isTurn && <span className="animate-pulse text-[10px]">◀</span>}
                </div>
            </div>
        </div>
      );
  };

  return (
    <div className={`absolute inset-0 overflow-hidden ${styles.container}`} style={styles.bgPattern}>
      <div className="absolute inset-0 grid grid-cols-15 grid-rows-15 pointer-events-none" style={{ gridTemplateColumns: 'repeat(15, 1fr)', gridTemplateRows: 'repeat(15, 1fr)' }}>
        {gridCells}
      </div>
      <BaseIsland idx={0} bottom="2%" left="2%" />
      <BaseIsland idx={1} top="2%" left="2%" />
      <BaseIsland idx={2} top="2%" right="2%" />
      <BaseIsland idx={3} bottom="2%" right="2%" />
      
      {/* Center Goal */}
      <div className={`absolute top-[40%] left-[40%] w-[20%] h-[20%] overflow-hidden shadow-2xl z-10 ${styles.center} ${theme === BoardTheme.WOOD ? 'rounded-none border-4' : 'rounded-xl border-4'}`}>
           <div className="relative w-full h-full">
               <div className="absolute inset-0" style={{ backgroundColor: getColor(0), clipPath: 'polygon(0 100%, 50% 50%, 100% 100%)', opacity: 0.9 }} />
               <div className="absolute inset-0" style={{ backgroundColor: getColor(1), clipPath: 'polygon(0 0, 50% 50%, 0 100%)', opacity: 0.9 }} />
               <div className="absolute inset-0" style={{ backgroundColor: getColor(2), clipPath: 'polygon(0 0, 100% 0, 50% 50%)', opacity: 0.9 }} />
               <div className="absolute inset-0" style={{ backgroundColor: getColor(3), clipPath: 'polygon(100% 0, 100% 100%, 50% 50%)', opacity: 0.9 }} />
               <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className={`${theme === BoardTheme.NEON ? 'bg-black/80 border-cyan-500' : 'bg-white/90 border-slate-200'} p-1.5 rounded-full shadow-lg border`}>
                        <span className="text-2xl filter drop-shadow">🏆</span>
                    </div>
               </div>
           </div>
      </div>
    </div>
  );
};

export default React.memo(LudoBoard, (prev, next) => {
  return (
    prev.players === next.players &&
    prev.powerUps === next.powerUps &&
    prev.boardColor === next.boardColor &&
    prev.theme === next.theme &&
    prev.currentPlayerIndex === next.currentPlayerIndex &&
    prev.disablePowerUpAnim === next.disablePowerUpAnim
  );
});
