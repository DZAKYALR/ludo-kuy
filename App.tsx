
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { GameState, Player, PlayerColor, DiceMode, LeaderboardEntry, PowerUpType, BoardTheme, PawnTheme } from './types';
import { BASE_PATH_COORDS, SAFE_SPOTS_INDICES, getPawnCoordinates, POWERUP_ICONS, POWERUP_DESCRIPTIONS, generatePowerUps, getGlobalPathIndex, spawnRandomPowerUp } from './constants';
import LudoBoard from './components/LudoBoard';
import Dice from './components/Dice';
import Pawn from './components/Pawn';
import { audioService } from './services/audioService';
import { saveGameResult, saveCurrentGame, loadCurrentGame, clearSavedGame, getLeaderboard } from './services/storageService';

type MenuView = 'MAIN' | 'SETUP' | 'PLAYERS' | 'LEADERBOARD' | 'SETTINGS';
type PauseTab = 'MENU' | 'SETTINGS' | 'PLAYERS';

// Helper to compress images for local storage
const compressImage = (file: File, targetWidth: number = 150): Promise<string> => {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target?.result as string;
            img.onload = () => {
                const elem = document.createElement('canvas');
                const scaleFactor = targetWidth / img.width; // Max width configurable
                elem.width = targetWidth;
                elem.height = img.height * scaleFactor;
                const ctx = elem.getContext('2d');
                ctx?.drawImage(img, 0, 0, elem.width, elem.height);
                resolve(elem.toDataURL('image/png', 0.8));
            };
        };
    });
};

const INITIAL_PLAYERS = [
  { id: 0, color: PlayerColor.Red, name: 'Red', hex: '#EF4444', pawns: [-1, -1, -1, -1], pawnEffects: Array(4).fill({isShielded:false, frozenTurns: 0}), hasDoubleStep: false, isReversed: false, hasExtraKillBuff: false, finishedPawns: 0, rank: 0, stats: { kills: 0, wins: 0 }, emotes: {idle: null, happy: null, sad: null, mad: null} },
  { id: 1, color: PlayerColor.Green, name: 'Green', hex: '#22C55E', pawns: [-1, -1, -1, -1], pawnEffects: Array(4).fill({isShielded:false, frozenTurns: 0}), hasDoubleStep: false, isReversed: false, hasExtraKillBuff: false, finishedPawns: 0, rank: 0, stats: { kills: 0, wins: 0 }, emotes: {idle: null, happy: null, sad: null, mad: null} },
  { id: 2, color: PlayerColor.Yellow, name: 'Yellow', hex: '#EAB308', pawns: [-1, -1, -1, -1], pawnEffects: Array(4).fill({isShielded:false, frozenTurns: 0}), hasDoubleStep: false, isReversed: false, hasExtraKillBuff: false, finishedPawns: 0, rank: 0, stats: { kills: 0, wins: 0 }, emotes: {idle: null, happy: null, sad: null, mad: null} },
  { id: 3, color: PlayerColor.Blue, name: 'Blue', hex: '#3B82F6', pawns: [-1, -1, -1, -1], pawnEffects: Array(4).fill({isShielded:false, frozenTurns: 0}), hasDoubleStep: false, isReversed: false, hasExtraKillBuff: false, finishedPawns: 0, rank: 0, stats: { kills: 0, wins: 0 }, emotes: {idle: null, happy: null, sad: null, mad: null} },
];

const EMOTE_LABELS: Record<string, string> = {
  idle: 'Santai',
  happy: 'Senang',
  sad: 'Sedih',
  mad: 'Ngamuk'
};

const App: React.FC = () => {
  const BGM_PRESETS = [
    { label: 'Arcade Waves', url: 'https://cdn.pixabay.com/audio/2022/03/15/audio_5c6de708fd.mp3' },
    { label: 'Synth Chill', url: 'https://cdn.pixabay.com/audio/2022/03/14/audio_7e2760ad0c.mp3' },
    { label: 'Pixel Groove', url: 'https://cdn.pixabay.com/audio/2022/03/16/audio_6cc6be7b7f.mp3' },
    { label: 'Cheerful Run', url: 'https://cdn.pixabay.com/audio/2022/03/09/audio_822ca8b431.mp3' }
  ];
  // --- STATE ---
  const [gameState, setGameState] = useState<GameState>({
    players: JSON.parse(JSON.stringify(INITIAL_PLAYERS)), 
    currentPlayerIndex: 0,
    diceValue: null,
    diceRolled: false,
    waitingForMove: false,
    gameStarted: false,
    winner: null,
    turnLog: ["Welcome di Ludo Kuy!"],
    consecutiveSixes: 0,
    settings: {
        limitTripleSix: false,
        sixMoreTurn: true, // Default ON
        activePowerUps: Object.values(PowerUpType),
        boardColor: '#ffffff',
        boardBackground: null,
        bgmUrl: 'https://cdn.pixabay.com/audio/2022/03/09/audio_822ca8b431.mp3',
        bgmVolume: 0.3,
        allowKillStacked: false,
        theme: BoardTheme.CLASSIC,
        pawnTheme: PawnTheme.STANDEE,
        disablePawnEmotes: false,
        freezeDuration: 1,
        rocketMin: 2,
        rocketMax: 5,
        safeBoost: 5
    },
    boardPowerUps: {}
  });

  const [menuView, setMenuView] = useState<MenuView>('MAIN');
  const [diceMode, setDiceMode] = useState<DiceMode>('AUTO');
  const [rolling, setRolling] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showManualPicker, setShowManualPicker] = useState(false);
  const [currentRank, setCurrentRank] = useState(1); 
  const [showLog, setShowLog] = useState(false);
  const [showPauseMenu, setShowPauseMenu] = useState(false);
  const [pauseTab, setPauseTab] = useState<PauseTab>('MENU');
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [hasSavedGame, setHasSavedGame] = useState(false);

  // --- EFFECTS ---

  // Auto-Save Effect
  useEffect(() => {
      if (gameState.gameStarted && !gameState.winner) {
          saveCurrentGame(gameState);
      }
  }, [gameState]);

  // Check save on mount
  useEffect(() => {
      const saved = loadCurrentGame();
      setHasSavedGame(!!saved && saved.gameStarted);
          setLeaderboardData(getLeaderboard());
  }, [menuView]);

  // Apply music settings when bgm changes
  useEffect(() => {
      audioService.setTrack(gameState.settings.bgmUrl);
      audioService.setVolume(gameState.settings.bgmVolume);
      if (musicEnabled) audioService.toggleMusic(true);
  }, [gameState.settings.bgmUrl, gameState.settings.bgmVolume, musicEnabled]);

  // --- AUTO-MOVE EFFECT ---
  useEffect(() => {
      if (!gameState.gameStarted || !gameState.waitingForMove || !gameState.diceValue || isAnimating || gameState.winner || gameState.currentPlayerIndex === -1) {
          return;
      }

      const currentPlayer = gameState.players[gameState.currentPlayerIndex];
      const validPawnIndices: number[] = [];

      currentPlayer.pawns.forEach((pVal, idx) => {
          if (currentPlayer.pawnEffects[idx].frozenTurns > 0) return;
          
          let isValid = false;
          if (currentPlayer.isReversed) {
              if (pVal > 0 && pVal < 56) isValid = true;
          } else {
              if (pVal === -1) {
                  if (gameState.diceValue === 6) isValid = true;
              } else {
                  if ((pVal + (gameState.diceValue || 0)) <= 56) isValid = true;
              }
          }

          if (isValid) {
              validPawnIndices.push(idx);
          }
      });

      if (validPawnIndices.length === 1) {
          const timeoutId = setTimeout(() => {
              handlePawnClick(validPawnIndices[0]);
          }, 500); 
          return () => clearTimeout(timeoutId);
      }

  }, [gameState.waitingForMove, gameState.diceValue, gameState.currentPlayerIndex, isAnimating, gameState.gameStarted, gameState.winner]);

  // --- MEMOIZED COLLISION MAP ---
  // Calculates stacking ONCE per state update instead of 16x per render
  const pawnStackMap = useMemo(() => {
      const map = new Map<string, { count: number, index: number }>();
      const posMap = new Map<string, Array<{pIdx: number, sIdx: number}>>();

      // Group pawns by approximate coordinate
      gameState.players.forEach((player, pIdx) => {
          player.pawns.forEach((step, sIdx) => {
              if (step !== -1 && step < 56) {
                  const coord = getPawnCoordinates(pIdx, step, sIdx);
                  // Use a fixed precision key
                  const key = `${coord.x.toFixed(1)},${coord.y.toFixed(1)}`;
                  if (!posMap.has(key)) posMap.set(key, []);
                  posMap.get(key)?.push({ pIdx, sIdx });
              }
          });
      });

      // Assign indices
      posMap.forEach((pawns) => {
          const count = pawns.length;
          pawns.forEach((p, i) => {
              map.set(`${p.pIdx}-${p.sIdx}`, { count, index: i });
          });
      });

      return map;
  }, [gameState.players]);

  const log = (msg: string) => {
    setGameState(prev => ({
      ...prev,
      turnLog: [msg, ...prev.turnLog].slice(0, 10)
    }));
  };

  const showNotification = (msg: string) => {
      setNotification(msg);
      setTimeout(() => setNotification(null), 3000);
  };

  const toggleMusic = () => {
      const newState = !musicEnabled;
      setMusicEnabled(newState);
      audioService.toggleMusic(newState);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch((e) => {
            console.error(`Error attempting to enable fullscreen mode: ${e.message} (${e.name})`);
        });
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }
  };

  const togglePowerUp = (type: PowerUpType) => {
      setGameState(prev => {
          const current = prev.settings.activePowerUps;
          const isActive = current.includes(type);
          let newActive;
          if (isActive) {
              newActive = current.filter(t => t !== type);
          } else {
              newActive = [...current, type];
          }
          return { ...prev, settings: { ...prev.settings, activePowerUps: newActive } };
      });
  };

  const handleLoadGame = () => {
      const saved = loadCurrentGame();
      if (saved && saved.gameStarted) {
          setGameState(saved);
          showNotification("Save-an kebuka sukses!");
          if(musicEnabled) audioService.toggleMusic(true);
      } else {
          showNotification("Ga nemu save-an!");
      }
  };

  const handleStartNewGame = () => {
      clearSavedGame();
      
      // Reset players but keep customization
      const resetPlayers = gameState.players.map(p => ({
          ...p,
          pawns: [-1, -1, -1, -1],
          pawnEffects: Array(4).fill({isShielded:false, frozenTurns: 0}),
          hasDoubleStep: false,
          isReversed: false,
          hasExtraKillBuff: false,
          finishedPawns: 0,
          rank: 0,
          stats: { kills: 0, wins: 0 }
      }));

      setGameState(prev => ({
          ...prev, 
          players: resetPlayers,
          currentPlayerIndex: 0,
          diceValue: null,
          diceRolled: false,
          waitingForMove: false,
          winner: null,
          consecutiveSixes: 0,
          gameStarted: true, 
          boardPowerUps: generatePowerUps(gameState.settings.activePowerUps),
          turnLog: ["Match baru dimulai!"]
      }));
      if(musicEnabled) audioService.toggleMusic(true);
  };

  const handleRestart = () => {
      clearSavedGame();
      const resetPlayers = gameState.players.map(p => ({
          ...p,
          pawns: [-1, -1, -1, -1],
          pawnEffects: Array(4).fill({isShielded:false, frozenTurns: 0}),
          hasDoubleStep: false,
          isReversed: false,
          hasExtraKillBuff: false,
          finishedPawns: 0,
          rank: 0,
      }));
      
      setGameState(prev => ({
          ...prev,
          players: resetPlayers,
          currentPlayerIndex: 0,
          diceValue: null,
          diceRolled: false,
          waitingForMove: false,
          winner: null,
          turnLog: ["Match diulang!"],
          consecutiveSixes: 0,
          boardPowerUps: generatePowerUps(gameState.settings.activePowerUps)
      }));
      setCurrentRank(1);
      setShowPauseMenu(false);
  };

  const handleQuit = () => {
      setGameState(prev => ({...prev, gameStarted: false}));
      setMenuView('MAIN');
      setShowPauseMenu(false);
      audioService.toggleMusic(false);
      setMusicEnabled(false);
  };

  const switchTurn = useCallback((playersState: Player[], nextIndexOffset: number = 1, fromIndex?: number) => {
    setGameState(prev => {
       const baseIdx = typeof fromIndex === 'number' ? fromIndex : prev.currentPlayerIndex;
       const totalPlayers = playersState.length || 4;
       let nextIndex = ((baseIdx + nextIndexOffset) % totalPlayers + totalPlayers) % totalPlayers;
       let attempts = 0;
       
       while (attempts < totalPlayers) {
           const p = playersState[nextIndex];
           if (p.rank > 0) {
               // Finished, skip
           } else {
               break; 
           }
           nextIndex = (nextIndex + 1) % totalPlayers;
           attempts++;
       }
       
       // Decrement freeze for the NEXT player
       const nextPlayer = {...playersState[nextIndex]};
       let freezeUpdated = false;
       const updatedEffects = nextPlayer.pawnEffects.map(e => {
           if (e.frozenTurns > 0) {
               freezeUpdated = true;
               return { ...e, frozenTurns: e.frozenTurns - 1 };
           }
           return e;
       });

       if (freezeUpdated) {
           nextPlayer.pawnEffects = updatedEffects;
           playersState[nextIndex] = nextPlayer;
       }

       const activePlayers = playersState.filter(p => p.rank === 0).length;
       if (activePlayers <= 1 && playersState.length > 1) {
           clearSavedGame(); // Game Over
           return {
               ...prev,
               players: playersState,
               currentPlayerIndex: -1,
               winner: playersState.find(p => p.rank === 1) || playersState[0],
               diceValue: null,
               diceRolled: false,
               waitingForMove: false,
               consecutiveSixes: 0
           };
       }

       return {
         ...prev,
         players: playersState,
         currentPlayerIndex: nextIndex,
         diceValue: null,
         diceRolled: false,
         waitingForMove: false,
         consecutiveSixes: 0 
       };
    });
  }, []);

  const animatePawnMovement = async (playerIndex: number, pawnIndex: number, startStep: number, stepsToMove: number, isReverse: boolean, originalDiceValue: number) => {
      setIsAnimating(true);
      
      let currentStep = startStep;
      
      // Moving out of base
      if (currentStep === -1) {
          await new Promise(r => setTimeout(r, 100));
          setGameState(prev => {
              const newP = [...prev.players];
              newP[playerIndex].pawns[pawnIndex] = 0;
              return { ...prev, players: newP };
          });
          audioService.playStep();
          await new Promise(r => setTimeout(r, 250));
          setIsAnimating(false);
          // Pass the original dice value (likely 6) to finalize move so it knows we rolled a 6
          finalizeMove(playerIndex, pawnIndex, 0, originalDiceValue); 
          return;
      }

      const loopCount = Math.abs(stepsToMove);
      const direction = isReverse ? -1 : 1;

      for (let i = 0; i < loopCount; i++) {
          if (direction === 1 && currentStep >= 56) break;
          if (direction === -1 && currentStep <= 0) break; // Don't go back into base from track

          currentStep += direction;
          
          setGameState(prev => {
              const newP = [...prev.players];
              newP[playerIndex].pawns[pawnIndex] = currentStep;
              return { ...prev, players: newP };
          });
          audioService.playStep();
          await new Promise(r => setTimeout(r, 200));
      }

      setIsAnimating(false);
      finalizeMove(playerIndex, pawnIndex, currentStep, originalDiceValue);
  };

  const finalizeMove = async (playerIndex: number, pawnIndex: number, finalStep: number, diceUsed: number) => {
      let newPlayers = [...gameState.players];
      let currentPlayer = newPlayers[playerIndex];
      let powerUpMsg = "";
      let skipTurnSwitch = false; 
      let pawnFinished = false;

      if (currentPlayer.isReversed) {
          currentPlayer.isReversed = false;
          showNotification("Kutukannya udah cabut!");
      }

      // 1. Check PowerUps
      if (finalStep < 52 && finalStep >= 0) {
          const globalIdx = getGlobalPathIndex(playerIndex, finalStep);
          const powerUp = gameState.boardPowerUps[globalIdx];
          
          if (powerUp) {
              audioService.playPowerUp();
              
              let newBoardPowerUps = {...gameState.boardPowerUps};
              delete newBoardPowerUps[globalIdx];
              
              // Calculate occupied spots to prevent spawn on player
              const occupied: number[] = [];
              newPlayers.forEach((p, pIdx) => {
                  p.pawns.forEach(step => {
                      if (step > -1 && step < 52) {
                          const gIdx = getGlobalPathIndex(pIdx, step);
                          if(gIdx !== -1) occupied.push(gIdx);
                      }
                  });
              });

              newBoardPowerUps = spawnRandomPowerUp(newBoardPowerUps, gameState.settings.activePowerUps, occupied);
              setGameState(prev => ({...prev, boardPowerUps: newBoardPowerUps}));

              switch(powerUp) {
                  case PowerUpType.ROCKET:
                      audioService.playTeleport();
                      const minR = gameState.settings.rocketMin;
                      const maxR = gameState.settings.rocketMax;
                      const extraSteps = Math.floor(Math.random() * (maxR - minR + 1)) + minR;
                      powerUpMsg = `🚀 Roket! +${extraSteps}`; 
                      let rocketLand = Math.min(finalStep + extraSteps, 56);
                      newPlayers[playerIndex].pawns[pawnIndex] = rocketLand;
                      finalStep = rocketLand; 
                      break;

                  case PowerUpType.SHIELD:
                      powerUpMsg = "🛡️ Tameng nyala!";
                      newPlayers[playerIndex].pawnEffects[pawnIndex].isShielded = true;
                      audioService.playShield();
                      break;

                  case PowerUpType.TRAP:
                      const fDur = gameState.settings.freezeDuration;
                      powerUpMsg = `❄️ Beku ${fDur} giliran!`;
                      newPlayers[playerIndex].pawnEffects[pawnIndex].frozenTurns = fDur + 1; 
                      break;
                  
                  case PowerUpType.DOUBLE:
                      powerUpMsg = "⚡ Langkah dobel di giliran depan!";
                      newPlayers[playerIndex].hasDoubleStep = true;
                      break;

                  case PowerUpType.DICE_PLUS:
                      powerUpMsg = "🎲 Dapet lempar gratis!";
                      skipTurnSwitch = true;
                      break;

                  case PowerUpType.SHIELD_BREAKER:
                      powerUpMsg = "🔨 Tameng lawan ancur semua!";
                      audioService.playTone(150, 'sawtooth', 0.5);
                      newPlayers.forEach((p, pI) => {
                          if (pI !== playerIndex) {
                              p.pawnEffects.forEach(e => e.isShielded = false);
                          }
                      });
                      break;

                  case PowerUpType.REVERSE:
                      powerUpMsg = "◀ Kutuk si paling depan!";
                      audioService.playTone(100, 'square', 0.5);
                      let leaderIdx = -1;
                      let maxProgress = -1;
                      newPlayers.forEach((p, pI) => {
                          if (pI !== playerIndex && p.rank === 0) {
                              const prog = p.pawns.reduce((a, b) => a + (b > -1 ? b : 0), 0);
                              if (prog > maxProgress) {
                                  maxProgress = prog;
                                  leaderIdx = pI;
                              }
                          }
                      });
                      if (leaderIdx !== -1) {
                          newPlayers[leaderIdx].isReversed = true;
                          showNotification(`Ngutuk ${newPlayers[leaderIdx].name}!`);
                      }
                      break;

                  case PowerUpType.EXTRA_KILL:
                      powerUpMsg = "⚔️ Kill berikut +3 langkah!";
                      newPlayers[playerIndex].hasExtraKillBuff = true;
                      break;

                  case PowerUpType.TELEPORT:
                      powerUpMsg = "🌀 Teleport dulu...";
                      audioService.playTeleport();
                      let tDest = Math.floor(Math.random() * 52);
                      while(SAFE_SPOTS_INDICES.includes(tDest)) {
                         tDest = Math.floor(Math.random() * 52);
                      }
                      // Just reset pawn to a random valid spot
                      let randomRel = Math.floor(Math.random() * 52);
                      newPlayers[playerIndex].pawns[pawnIndex] = randomRel;
                      finalStep = randomRel;
                      break;
                    
                  case PowerUpType.MAGNET:
                      powerUpMsg = "🧲 Ketarik magnet!";
                      audioService.playMagnet();
                      const myGlobal = getGlobalPathIndex(playerIndex, finalStep);
                      newPlayers.forEach((p, pI) => {
                          if (pI !== playerIndex) {
                              p.pawns.forEach((s, sI) => {
                                  if (s > -1 && s < 52) {
                                      const g = getGlobalPathIndex(pI, s);
                                      // If within 6 steps ahead
                                      let diff = (g - myGlobal + 52) % 52;
                                      if (diff > 0 && diff <= 6) {
                                          let newRel = (myGlobal - (pI * 13));
                                          if (newRel < 0) newRel += 52;
                                          newPlayers[pI].pawns[sI] = newRel; 
                                      }
                                  }
                              });
                          }
                      });
                      break;
                  
                  case PowerUpType.SAFE_BOOST:
                      powerUpMsg = `⭐ Boost aman +${gameState.settings.safeBoost}`;
                      const boost = gameState.settings.safeBoost;
                      let bLand = Math.min(finalStep + boost, 56);
                      newPlayers[playerIndex].pawns[pawnIndex] = bLand;
                      finalStep = bLand;
                      break;

                  case PowerUpType.SWAP:
                      powerUpMsg = "⇄ Tuker posisi!";
                      audioService.playTeleport();
                      const candidates: {pIdx: number, sIdx: number, step: number}[] = [];
                      newPlayers.forEach((p, pI) => {
                          if (pI !== playerIndex && p.rank === 0) {
                              p.pawns.forEach((s, sI) => {
                                  if (s > -1 && s < 52) candidates.push({pIdx: pI, sIdx: sI, step: s});
                              });
                          }
                      });
                      if (candidates.length > 0) {
                          const target = candidates[Math.floor(Math.random() * candidates.length)];
                          // Swap
                          const myStep = finalStep;
                          const targetStep = target.step;
                          const myGlobalS = getGlobalPathIndex(playerIndex, myStep);
                          const targetGlobalS = getGlobalPathIndex(target.pIdx, targetStep);
                          
                          let myNewRel = (targetGlobalS - (playerIndex * 13));
                          if (myNewRel < 0) myNewRel += 52;

                          let targetNewRel = (myGlobalS - (target.pIdx * 13));
                          if (targetNewRel < 0) targetNewRel += 52;

                          newPlayers[playerIndex].pawns[pawnIndex] = myNewRel;
                          newPlayers[target.pIdx].pawns[target.sIdx] = targetNewRel;
                          finalStep = myNewRel; 
                      }
                      break;
              }
              if (powerUpMsg) showNotification(powerUpMsg);
          }
      }

      // 2. Collision / Kill Logic
      let killOccurred = false;
      const myGlobalPos = getGlobalPathIndex(playerIndex, finalStep);
      
      if (finalStep < 52 && !SAFE_SPOTS_INDICES.includes(getGlobalPathIndex(playerIndex, finalStep))) { 
           const isSafe = SAFE_SPOTS_INDICES.includes(myGlobalPos);
           
           if (!isSafe) {
               newPlayers.forEach((p, pIdx) => {
                   if (pIdx !== playerIndex && p.rank === 0) {
                       const pawnsAtSpot: number[] = [];
                       p.pawns.forEach((s, sIdx) => {
                           if (s > -1 && s < 52) {
                               const g = getGlobalPathIndex(pIdx, s);
                               if (g === myGlobalPos) pawnsAtSpot.push(sIdx);
                           }
                       });

                       if (pawnsAtSpot.length > 0) {
                           // Stacked Rule
                           if (pawnsAtSpot.length > 1 && !gameState.settings.allowKillStacked) {
                               showNotification("🛡️ Tameng numpuk! Aman.");
                           } else {
                               // Kill 'em
                               pawnsAtSpot.forEach(sIdx => {
                                   if (p.pawnEffects[sIdx].isShielded) {
                                       p.pawnEffects[sIdx].isShielded = false;
                                       showNotification("🛡️ Tameng pecah!");
                                       audioService.playTone(200, 'sawtooth', 0.2);
                                   } else {
                                       p.pawns[sIdx] = -1; // Send to base
                                       killOccurred = true;
                                       newPlayers[playerIndex].stats.kills += 1;
                                   }
                               });
                           }
                       }
                   }
               });
           }
      }

      if (killOccurred) {
          audioService.playKill();
          log(`${newPlayers[playerIndex].name} nge-kill musuh!`);
          if (currentPlayer.hasExtraKillBuff) {
              showNotification("⚔️ Bonus kill! +3 langkah");
              currentPlayer.hasExtraKillBuff = false;
              let bonusLand = Math.min(newPlayers[playerIndex].pawns[pawnIndex] + 3, 56);
              newPlayers[playerIndex].pawns[pawnIndex] = bonusLand;
          }
      }

      // 3. Win Logic
      if (newPlayers[playerIndex].pawns[pawnIndex] === 56) {
          audioService.playWin();
          confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
          newPlayers[playerIndex].finishedPawns += 1;
          pawnFinished = true; // Flag for bonus turn
          log(`${newPlayers[playerIndex].name} bidaknya finish!`);
          
          if (newPlayers[playerIndex].finishedPawns === 4) {
              newPlayers[playerIndex].rank = currentRank;
              saveGameResult(newPlayers[playerIndex].name, newPlayers[playerIndex].stats.kills);
              setCurrentRank(r => r + 1);
              showNotification(`${newPlayers[playerIndex].name} finish peringkat #${currentRank}!`);
          } else {
              showNotification("Finish! Bonus giliran.");
          }
      }

      // Update State
      setGameState(prev => ({ ...prev, players: newPlayers }));

      // Switch Turn Check
      const rollAgainSix = (diceUsed === 6 && gameState.settings.sixMoreTurn);
      
      // Bonus turn conditions: Kill, Roll 6, Dice+ Powerup, OR Pawn Finished
      if (killOccurred || rollAgainSix || skipTurnSwitch || pawnFinished) {
           if (rollAgainSix && !pawnFinished) showNotification("Dapet 6! Lempar lagi.");
           setGameState(prev => ({
               ...prev,
               diceValue: null,
               diceRolled: false,
               waitingForMove: false,
           }));
      } else {
          switchTurn(newPlayers);
      }
  };

  const handlePawnClick = (pawnIndex: number) => {
    if (!gameState.gameStarted || !gameState.waitingForMove || !gameState.diceValue || isAnimating) return;
    
    const player = gameState.players[gameState.currentPlayerIndex];
    if (player.pawnEffects[pawnIndex].frozenTurns > 0) {
        showNotification("Bidak lagi beku!");
        return;
    }

    const currentStep = player.pawns[pawnIndex];
    const dice = gameState.diceValue;
    
    // Reverse Move Logic
    if (player.isReversed) {
        if (currentStep > 0 && currentStep < 56) {
             animatePawnMovement(gameState.currentPlayerIndex, pawnIndex, currentStep, -dice, true, dice);
             return;
        } else {
            return; // Can't move reversed if in base or finished
        }
    }

    // Normal Logic
    if (currentStep === -1) {
      if (dice === 6) {
          // Exiting base technically moves 1 step, but we pass original dice (6) to finalizeMove
          animatePawnMovement(gameState.currentPlayerIndex, pawnIndex, -1, 1, false, 6);
      }
    } else {
      if (currentStep + dice <= 56) {
          animatePawnMovement(gameState.currentPlayerIndex, pawnIndex, currentStep, dice, false, dice);
      }
    }
  };

  const performRoll = () => {
    if (rolling || gameState.diceRolled || gameState.waitingForMove) return; // Prevent double clicks
    
    // If Manual Mode, open picker
    if (diceMode === 'MANUAL') {
        setShowManualPicker(true);
        return;
    }

    setRolling(true);
    audioService.playDiceRoll();

    const doubleMult = gameState.players[gameState.currentPlayerIndex].hasDoubleStep ? 2 : 1;
    
    setTimeout(() => {
      let roll = Math.floor(Math.random() * 6) + 1;
      const finalVal = roll * doubleMult;

      setRolling(false);
      
      setGameState(prev => {
          const p = [...prev.players];
          p[prev.currentPlayerIndex].hasDoubleStep = false; // Consume buff
          
          // Triple 6 Rule
          let sixes = prev.consecutiveSixes;
          if (roll === 6) sixes++;
          else sixes = 0;

          if (prev.settings.limitTripleSix && sixes >= 3) {
              showNotification("Tiga kali 6! Giliran skip.");
              setTimeout(() => switchTurn(p), 1000);
              return { ...prev, diceValue: finalVal, diceRolled: true, consecutiveSixes: 0 };
          }
          
          // Check valid moves
          const currentPlayer = p[prev.currentPlayerIndex];
          const hasMove = currentPlayer.pawns.some((step, idx) => {
              if (currentPlayer.pawnEffects[idx].frozenTurns > 0) return false;
              if (currentPlayer.isReversed) return step > 0 && step < 56;
              return step === -1 ? finalVal === 6 : (step + finalVal <= 56);
          });

          if (!hasMove) {
              const lockedIdx = prev.currentPlayerIndex;
              setTimeout(() => switchTurn(p, 1, lockedIdx), 1000);
          }

          return {
              ...prev,
              players: p,
              diceValue: finalVal,
              diceRolled: true,
              waitingForMove: hasMove,
              consecutiveSixes: sixes
          };
      });

    }, 600);
  };
  
  const handleManualRoll = (val: number) => {
     setRolling(true);
     audioService.playDiceRoll();
     const doubleMult = gameState.players[gameState.currentPlayerIndex].hasDoubleStep ? 2 : 1;
     
     setTimeout(() => {
         setRolling(false);
         setShowManualPicker(false);
         const finalVal = val * doubleMult;
         
         setGameState(prev => {
            const p = [...prev.players];
            p[prev.currentPlayerIndex].hasDoubleStep = false;
            
            // Basic valid move check logic same as auto...
            const currentPlayer = p[prev.currentPlayerIndex];
            const hasMove = currentPlayer.pawns.some((step, idx) => {
              if (currentPlayer.pawnEffects[idx].frozenTurns > 0) return false;
              if (currentPlayer.isReversed) return step > 0 && step < 56;
              return step === -1 ? finalVal === 6 : (step + finalVal <= 56);
            });

            if(!hasMove) {
                const lockedIdx = prev.currentPlayerIndex;
                setTimeout(() => switchTurn(p, 1, lockedIdx), 1000);
            }

            return {
                ...prev, players: p, diceValue: finalVal, diceRolled: true, waitingForMove: hasMove, consecutiveSixes: val===6 ? prev.consecutiveSixes+1 : 0
            }
         });
     }, 500);
  };

  // --- RENDERING HELPERS ---

  const renderPlayersMenu = () => (
      <div className="flex flex-col gap-6 w-full max-w-4xl p-6 glass-panel rounded-2xl animate-in fade-in zoom-in duration-300 h-full overflow-y-auto">
          <h2 className="text-3xl font-black text-center mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">Kustom Player</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {gameState.players.map((player, idx) => (
                  <div key={player.id} className="p-4 bg-white/5 rounded-xl border border-white/10 flex flex-col gap-3">
                      <div className="flex items-center gap-4">
                           <label className="relative w-12 h-12 rounded-full overflow-hidden shadow-lg border-2 border-white/20 group cursor-pointer">
                               <div className="absolute inset-0" style={{backgroundColor: player.hex}}></div>
                               <input 
                                  type="color" 
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                  value={player.hex}
                                  onChange={(e) => {
                                      const newP = [...gameState.players];
                                      newP[idx].hex = e.target.value;
                                      setGameState(prev => ({...prev, players: newP}));
                                  }}
                               />
                               <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold opacity-0 group-hover:opacity-100 pointer-events-none">UBAH</span>
                           </label>
                           <input 
                              className="bg-transparent border-b border-white/30 text-xl font-bold focus:outline-none focus:border-white w-full"
                              value={player.name}
                              onChange={(e) => {
                                  const newP = [...gameState.players];
                                  newP[idx].name = e.target.value;
                                  setGameState(prev => ({...prev, players: newP}));
                              }}
                           />
                      </div>
                      
                      {/* Emote Uploads */}
                      <div className="grid grid-cols-4 gap-2 mt-2">
                          {['idle', 'happy', 'sad', 'mad'].map(emote => (
                              <div key={emote} className="flex flex-col items-center gap-1">
                                  <label className="w-12 h-12 bg-black/20 rounded-lg flex items-center justify-center cursor-pointer hover:bg-white/10 transition border border-dashed border-white/20 relative overflow-hidden">
                                      {player.emotes[emote as keyof typeof player.emotes] ? (
                                          <img src={player.emotes[emote as keyof typeof player.emotes]!} className="w-full h-full object-cover" />
                                      ) : (
                                          <span className="text-xs text-white/40">{(EMOTE_LABELS[emote] || emote)[0].toUpperCase()}</span>
                                      )}
                                      <input type="file" className="hidden" accept="image/*" onChange={async (e) => {
                                          if (e.target.files?.[0]) {
                                              const base64 = await compressImage(e.target.files[0]);
                                              const newP = [...gameState.players];
                                              (newP[idx].emotes as any)[emote] = base64;
                                              setGameState(prev => ({...prev, players: newP}));
                                          }
                                      }}/>
                                  </label>
                                  <span className="text-[9px] uppercase opacity-50">{EMOTE_LABELS[emote] || emote}</span>
                              </div>
                          ))}
                      </div>
                  </div>
              ))}
          </div>
          <button onClick={() => setMenuView('MAIN')} className="mt-4 px-8 py-3 bg-white/10 hover:bg-white/20 rounded-full font-bold self-center">
              Selesai
          </button>
      </div>
  );

  const renderLeaderboard = () => (
      <div className="flex flex-col gap-4 w-full max-w-2xl p-6 glass-panel rounded-2xl h-[80vh] overflow-y-auto">
          <h2 className="text-3xl font-black text-center text-yellow-400">Papan Legenda</h2>
          {leaderboardData.length === 0 ? (
              <p className="text-center opacity-50 mt-10">Belum ada match jalan.</p>
          ) : (
              <table className="w-full text-left border-collapse">
                  <thead>
                      <tr className="border-b border-white/10 text-white/50 text-sm">
                          <th className="p-3">Peringkat</th>
                          <th className="p-3">Pemain</th>
                          <th className="p-3 text-center">Menang</th>
                          <th className="p-3 text-center">Kill</th>
                          <th className="p-3 text-right">Skor</th>
                      </tr>
                  </thead>
                  <tbody>
                      {leaderboardData.map((entry, i) => (
                          <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                              <td className="p-3 font-bold text-yellow-500">#{i+1}</td>
                              <td className="p-3 font-bold">{entry.name}</td>
                              <td className="p-3 text-center">{entry.wins}</td>
                              <td className="p-3 text-center opacity-70">{entry.kills}</td>
                              <td className="p-3 text-right font-mono">{entry.score}</td>
                          </tr>
                      ))}
                  </tbody>
              </table>
          )}
          <button onClick={() => setMenuView('MAIN')} className="mt-auto px-6 py-2 bg-white/10 rounded-full self-center">Balik</button>
      </div>
  );
  
  const renderSettingsMenu = (isOverlay: boolean = false) => (
     <div className={`flex flex-col gap-4 w-full ${isOverlay ? 'h-[60vh]' : 'max-w-3xl h-full'} p-6 glass-panel rounded-2xl overflow-y-auto`}>
         {!isOverlay && (
             <div className="flex items-center justify-between mb-2">
                 <button onClick={() => setMenuView('MAIN')} className="text-white/50 hover:text-white">◀ Balik</button>
                 <h2 className="text-2xl font-black">Pengaturan</h2>
                 <div className="w-8"></div>
             </div>
         )}
         
         {/* Theme */}
         <section>
             <h3 className="font-bold text-sm uppercase text-blue-300 mb-2">Tema Visual</h3>
             <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                 {Object.values(BoardTheme).map(t => (
                     <button 
                        key={t}
                        onClick={() => setGameState(p => ({...p, settings: {...p.settings, theme: t}}))}
                        className={`p-2 rounded-lg text-xs font-bold border ${gameState.settings.theme === t ? 'bg-blue-500 border-blue-400' : 'bg-black/20 border-transparent'}`}
                     >
                         {t}
                     </button>
                 ))}
             </div>
         </section>
         
         {/* Pawn Style */}
         <section>
             <h3 className="font-bold text-sm uppercase text-purple-300 mb-2">Gaya Bidak</h3>
             <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                 {Object.values(PawnTheme).map(t => (
                     <button 
                        key={t}
                        onClick={() => setGameState(p => ({...p, settings: {...p.settings, pawnTheme: t}}))}
                        className={`p-2 rounded-lg text-xs font-bold border ${gameState.settings.pawnTheme === t ? 'bg-purple-500 border-purple-400' : 'bg-black/20 border-transparent'}`}
                     >
                         {t.replace('_', ' ')}
                     </button>
                 ))}
             </div>
             <div className="flex items-center gap-3 mt-3 bg-black/20 p-3 rounded-lg">
                <input 
                    type="checkbox" 
                    checked={gameState.settings.disablePawnEmotes}
                    onChange={e => setGameState(p => ({...p, settings: {...p.settings, disablePawnEmotes: e.target.checked}}))}
                    className="w-5 h-5 accent-purple-500"
                />
                <span className="text-sm font-bold">Bidak polos (tanpa muka)</span>
             </div>
         </section>
         
        {/* Board Color */}
        <section>
            <h3 className="font-bold text-sm uppercase text-green-300 mb-2">Warna Papan</h3>
            <div className="flex gap-4 items-center bg-black/20 p-3 rounded-lg">
                <input type="color" value={gameState.settings.boardColor} onChange={e => setGameState(p => ({...p, settings: {...p.settings, boardColor: e.target.value}}))} className="w-10 h-10 cursor-pointer bg-transparent border-none"/>
                <span className="opacity-50 text-sm">Klik buat ganti warna papan</span>
            </div>
             <div className="mt-3 bg-black/20 p-3 rounded-lg flex items-center gap-3">
                 <label className="px-3 py-2 bg-white/10 rounded-lg cursor-pointer border border-white/10 hover:bg-white/15 text-sm font-bold">
                     Upload background
                     <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden"
                        onChange={async (e) => {
                            if (e.target.files && e.target.files[0]) {
                                const base64 = await compressImage(e.target.files[0], 1200);
                                setGameState(p => ({...p, settings: {...p.settings, boardBackground: base64}}));
                                e.target.value = '';
                            }
                        }}
                     />
                 </label>
                 {gameState.settings.boardBackground ? (
                    <>
                      <div className="w-16 h-12 rounded-md overflow-hidden border border-white/10">
                        <div className="w-full h-full bg-cover bg-center" style={{ backgroundImage: `url(${gameState.settings.boardBackground})` }}></div>
                      </div>
                      <button 
                        onClick={() => setGameState(p => ({...p, settings: {...p.settings, boardBackground: null}}))}
                        className="text-xs text-red-300 hover:text-red-200 font-bold"
                      >
                        Hapus
                      </button>
                    </>
                 ) : (
                    <span className="text-xs opacity-60">Bisa pakai foto sendiri buat latar belakang papan.</span>
                 )}
             </div>
        </section>

         {/* Musik */}
         <section>
             <h3 className="font-bold text-sm uppercase text-emerald-300 mb-2">Musik Latar</h3>
             <div className="bg-black/20 p-3 rounded-lg flex flex-col gap-3">
                 <div className="flex items-center justify-between">
                    <span className="text-sm">BGM</span>
                    <button 
                        onClick={() => toggleMusic()} 
                        className={`px-3 py-1 rounded-lg text-xs font-bold ${musicEnabled ? 'bg-emerald-500 text-black' : 'bg-white/10 text-white'}`}
                    >
                        {musicEnabled ? 'Mute' : 'Play'}
                    </button>
                 </div>
                 <select 
                    className="bg-black/30 border border-white/10 rounded-lg p-2 text-sm"
                    value={gameState.settings.bgmUrl}
                    onChange={(e) => {
                        const url = e.target.value;
                        setGameState(p => ({...p, settings: {...p.settings, bgmUrl: url}}));
                        audioService.setTrack(url);
                        if (musicEnabled) audioService.toggleMusic(true);
                    }}
                 >
                    {BGM_PRESETS.map(p => (
                        <option key={p.url} value={p.url}>{p.label}</option>
                    ))}
                 </select>
                 <div className="flex items-center gap-3">
                     <input 
                        type="range" min={0} max={1} step={0.01}
                        value={gameState.settings.bgmVolume}
                        onChange={(e) => {
                            const vol = parseFloat(e.target.value);
                            setGameState(p => ({...p, settings: {...p.settings, bgmVolume: vol}}));
                            audioService.setVolume(vol);
                        }}
                        className="flex-1 accent-emerald-500"
                     />
                     <span className="text-xs w-12 text-right opacity-60">{Math.round(gameState.settings.bgmVolume * 100)}%</span>
                 </div>
                 <p className="text-[11px] opacity-60">Track bebas copyright (Pixabay). Bisa dimute kapan saja.</p>
             </div>
         </section>

         {/* Rules */}
         <section>
             <h3 className="font-bold text-sm uppercase text-amber-300 mb-2">Aturan Main</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                 <div className="bg-black/20 p-3 rounded-lg flex items-center justify-between">
                     <span className="text-sm">Boleh bunuh bidak numpuk</span>
                     <input type="checkbox" checked={gameState.settings.allowKillStacked} onChange={e => setGameState(p => ({...p, settings: {...p.settings, allowKillStacked: e.target.checked}}))} className="w-5 h-5 accent-amber-500" />
                 </div>
                 <div className="bg-black/20 p-3 rounded-lg flex items-center justify-between">
                     <span className="text-sm">Batasin 3x dapet enam</span>
                     <input type="checkbox" checked={gameState.settings.limitTripleSix} onChange={e => setGameState(p => ({...p, settings: {...p.settings, limitTripleSix: e.target.checked}}))} className="w-5 h-5 accent-amber-500" />
                 </div>
                 <div className="bg-black/20 p-3 rounded-lg flex items-center justify-between">
                     <span className="text-sm">Dapet 6 lempar lagi</span>
                     <input type="checkbox" checked={gameState.settings.sixMoreTurn} onChange={e => setGameState(p => ({...p, settings: {...p.settings, sixMoreTurn: e.target.checked}}))} className="w-5 h-5 accent-amber-500" />
                 </div>
             </div>
             
             {/* Sliders */}
             <div className="mt-3 space-y-3 bg-black/10 p-4 rounded-xl">
                 <div>
                     <div className="flex justify-between text-xs mb-1"><span>Durasi Beku</span> <b>{gameState.settings.freezeDuration} giliran</b></div>
                     <input type="range" min="1" max="5" value={gameState.settings.freezeDuration} onChange={e => setGameState(p => ({...p, settings: {...p.settings, freezeDuration: parseInt(e.target.value)}}))} className="w-full accent-cyan-400" />
                 </div>
                 <div>
                     <div className="flex justify-between text-xs mb-1"><span>Boost Roket</span> <b>{gameState.settings.rocketMin}-{gameState.settings.rocketMax} langkah</b></div>
                     <div className="flex gap-2">
                        <input type="number" min="1" max="10" value={gameState.settings.rocketMin} onChange={e => setGameState(p => ({...p, settings: {...p.settings, rocketMin: parseInt(e.target.value)}}))} className="w-16 bg-black/30 rounded px-2 py-1 text-xs" />
                        <span className="opacity-50">-</span>
                        <input type="number" min="1" max="10" value={gameState.settings.rocketMax} onChange={e => setGameState(p => ({...p, settings: {...p.settings, rocketMax: parseInt(e.target.value)}}))} className="w-16 bg-black/30 rounded px-2 py-1 text-xs" />
                     </div>
                 </div>
             </div>
         </section>
         
         {/* PowerUps */}
         <section>
             <h3 className="font-bold text-sm uppercase text-red-300 mb-2">Power-Up</h3>
             <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                 {Object.values(PowerUpType).map(type => (
                     <button 
                        key={type}
                        onClick={() => togglePowerUp(type)}
                        className={`flex flex-col items-center justify-center p-2 rounded-lg border ${gameState.settings.activePowerUps.includes(type) ? 'bg-red-500/20 border-red-500' : 'bg-black/20 border-transparent opacity-50'}`}
                     >
                         <span className="text-xl">{POWERUP_ICONS[type]}</span>
                     </button>
                 ))}
             </div>
             <div className="mt-4 p-4 bg-black/30 rounded-xl max-h-40 overflow-y-auto custom-scrollbar">
                 <h4 className="font-bold text-xs mb-2 opacity-70">PANDUAN</h4>
                 <div className="space-y-2">
                     {Object.entries(POWERUP_DESCRIPTIONS).map(([k, v]) => (
                         <div key={k} className="flex gap-2 text-xs opacity-80">
                             <span>{POWERUP_ICONS[k as PowerUpType]}</span>
                             <span>{v}</span>
                         </div>
                     ))}
                 </div>
             </div>
         </section>
     </div>
  );

  const renderPauseMenu = () => (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/20">
                  <h2 className="text-xl font-black">PAUSE DULU</h2>
                  <button onClick={() => setShowPauseMenu(false)} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center">✕</button>
              </div>
              
              <div className="flex border-b border-white/10">
                  <button onClick={() => setPauseTab('MENU')} className={`flex-1 py-3 text-sm font-bold ${pauseTab === 'MENU' ? 'bg-blue-500/20 text-blue-400' : 'hover:bg-white/5'}`}>MENU</button>
                  <button onClick={() => setPauseTab('SETTINGS')} className={`flex-1 py-3 text-sm font-bold ${pauseTab === 'SETTINGS' ? 'bg-blue-500/20 text-blue-400' : 'hover:bg-white/5'}`}>PENGATURAN</button>
                  <button onClick={() => setPauseTab('PLAYERS')} className={`flex-1 py-3 text-sm font-bold ${pauseTab === 'PLAYERS' ? 'bg-blue-500/20 text-blue-400' : 'hover:bg-white/5'}`}>PEMAIN</button>
              </div>

              <div className="p-6 flex-1 overflow-y-auto">
                  {pauseTab === 'MENU' && (
                      <div className="flex flex-col gap-3">
                          <button onClick={() => setShowPauseMenu(false)} className="py-4 bg-emerald-600 rounded-xl font-bold shadow-lg hover:brightness-110">LANJUTIN</button>
                          <button onClick={handleRestart} className="py-4 bg-amber-600 rounded-xl font-bold shadow-lg hover:brightness-110">ULANG MATCH</button>
                          <button onClick={handleQuit} className="py-4 bg-red-600 rounded-xl font-bold shadow-lg hover:brightness-110">KELUAR KE MENU</button>
                      </div>
                  )}
                  {pauseTab === 'SETTINGS' && renderSettingsMenu(true)}
                  {pauseTab === 'PLAYERS' && (
                      <div className="flex flex-col gap-4">
                          {gameState.players.map((p, i) => (
                              <div key={i} className="flex items-center justify-between bg-black/20 p-2 rounded-lg">
                                  <div className="flex items-center gap-2">
                                      <div className="w-8 h-8 rounded-full" style={{backgroundColor: p.hex}}></div>
                                      <input className="bg-transparent font-bold w-32" value={p.name} onChange={e => {
                                          const np = [...gameState.players];
                                          np[i].name = e.target.value;
                                          setGameState(pr => ({...pr, players: np}));
                                      }}/>
                                  </div>
                              </div>
                          ))}
                      </div>
                  )}
              </div>
          </div>
      </div>
  );

  const renderMainMenu = () => (
      <div className="w-full max-w-5xl h-[90vh] grid grid-cols-2 md:grid-cols-4 gap-4 p-4 animate-in fade-in zoom-in duration-500">
          <div className="col-span-2 row-span-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl shadow-2xl p-8 flex flex-col justify-between relative group cursor-pointer border-4 border-white/10 hover:border-white/30 transition-all hover:scale-[1.02]" onClick={() => setMenuView('SETUP')}>
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
              <h1 className="text-5xl md:text-7xl font-black italic tracking-tighter drop-shadow-lg z-10">LUDO<br/><span className="text-blue-200">KUY</span></h1>
              <div className="self-end bg-white text-blue-800 px-6 py-2 rounded-full font-black text-xl shadow-lg group-hover:bg-blue-100 z-10">MAIN SEKARANG ▶</div>
          </div>

          {hasSavedGame && (
              <div className="col-span-2 bg-emerald-600 rounded-3xl p-6 flex items-center justify-between cursor-pointer hover:brightness-110 shadow-xl border-4 border-white/10 relative overflow-hidden" onClick={handleLoadGame}>
                   <div className="z-10">
                       <h3 className="text-2xl font-black">LANJUT</h3>
                       <p className="text-emerald-100 text-sm">Lanjutin game sebelumnya</p>
                   </div>
                   <span className="text-6xl opacity-20 rotate-12 absolute right-4">💾</span>
              </div>
          )}

          <div className="bg-amber-500 rounded-3xl p-6 flex flex-col justify-center items-center cursor-pointer hover:brightness-110 shadow-xl border-4 border-white/10 aspect-square" onClick={() => setMenuView('LEADERBOARD')}>
              <span className="text-5xl mb-2">🏆</span>
              <span className="font-bold">RANGKING</span>
          </div>

          <div className="bg-purple-600 rounded-3xl p-6 flex flex-col justify-center items-center cursor-pointer hover:brightness-110 shadow-xl border-4 border-white/10 aspect-square" onClick={() => setMenuView('PLAYERS')}>
              <span className="text-5xl mb-2">👥</span>
              <span className="font-bold">PEMAIN</span>
          </div>

          <div className="bg-slate-700 rounded-3xl p-6 flex flex-col justify-center items-center cursor-pointer hover:brightness-110 shadow-xl border-4 border-white/10 aspect-square" onClick={() => setMenuView('SETTINGS')}>
              <span className="text-5xl mb-2">⚙️</span>
              <span className="font-bold">PENGATURAN</span>
          </div>
      </div>
  );

  const renderGame = () => {
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    
    // Dice position logic
    const dicePosClass = {
        0: 'bottom-8 left-8',
        1: 'top-8 left-8',
        2: 'top-8 right-8',
        3: 'bottom-8 right-8',
    }[gameState.currentPlayerIndex] || 'bottom-8 right-8';

    // Dynamic Notification Position based on Player Base Centroids
    // Base 0 (Red): Bottom Left -> top 18% left 18% (from bottom left corner)
    const getNotifPosition = (idx: number) => {
         switch(idx) {
             // Green (Top Left) - Rotated
             case 1: return "top-[18%] left-[18%] rotate-180"; 
             // Yellow (Top Right) - Rotated
             case 2: return "top-[18%] right-[18%] rotate-180";
             // Blue (Bottom Right)
             case 3: return "bottom-[18%] right-[18%]";
             // Red (Bottom Left)
             case 0: default: return "bottom-[18%] left-[18%]";
         }
    };
    const notifClass = getNotifPosition(gameState.currentPlayerIndex);
    const isTopPlayer = gameState.currentPlayerIndex === 1 || gameState.currentPlayerIndex === 2;

    return (
        <div className="relative w-full h-full flex items-center justify-center p-4">
             {/* HUD Top Right */}
             <div className="absolute top-4 right-4 flex gap-2 z-50">
                 <button onClick={toggleFullscreen} className="w-10 h-10 bg-black/40 backdrop-blur rounded-full flex items-center justify-center hover:bg-black/60">⛶</button>
                 <button onClick={() => setShowLog(!showLog)} className="w-10 h-10 bg-black/40 backdrop-blur rounded-full flex items-center justify-center hover:bg-black/60">📝</button>
                 <button onClick={() => setShowPauseMenu(true)} className="w-10 h-10 bg-black/40 backdrop-blur rounded-full flex items-center justify-center hover:bg-black/60">☰</button>
             </div>

             {/* NOTIFICATION TOAST */}
             <AnimatePresence>
                 {notification && (
                     <motion.div 
                        key="notif"
                        // Slide OUT from the base edge (upwards for bottom players, downwards for top players)
                        initial={{ opacity: 0, y: isTopPlayer ? -20 : 20, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className={`absolute z-[100] bg-black/80 text-white px-6 py-3 rounded-2xl border border-white/20 shadow-2xl backdrop-blur-md flex items-center gap-3 pointer-events-none ${notifClass}`}
                     >
                         <div className="w-3 h-3 rounded-full shadow-[0_0_10px_currentColor]" style={{backgroundColor: currentPlayer.hex}}></div>
                         <span className="text-lg font-bold whitespace-nowrap">{notification}</span>
                     </motion.div>
                 )}
             </AnimatePresence>

             {/* LOG OVERLAY */}
             <AnimatePresence>
                 {showLog && (
                     <motion.div 
                        initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }}
                        className="absolute top-16 right-4 w-64 h-64 bg-black/80 backdrop-blur rounded-xl p-4 overflow-y-auto text-xs font-mono border border-white/10 z-40 custom-scrollbar"
                     >
                         {gameState.turnLog.map((l, i) => <div key={i} className="mb-1 opacity-80 border-b border-white/5 pb-1">{l}</div>)}
                     </motion.div>
                 )}
             </AnimatePresence>

             {/* Full Screen Manual Picker */}
              {showManualPicker && (
                <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center animate-in fade-in">
                    <div className="bg-slate-900 p-8 rounded-3xl border border-white/10 shadow-2xl flex flex-col gap-6 items-center">
                        <h2 className="text-3xl font-black text-white">Pilih angka dadu</h2>
                        <div className="grid grid-cols-3 gap-4">
                            {[1,2,3,4,5,6].map(v => (
                                <button key={v} onClick={() => handleManualRoll(v)} className="w-20 h-20 bg-white/10 hover:bg-white/100 hover:text-black hover:scale-110 transition-all rounded-2xl text-4xl font-black border border-white/20">{v}</button>
                            ))}
                        </div>
                        <button onClick={() => setShowManualPicker(false)} className="text-red-400 font-bold hover:text-red-300 mt-2">Batal</button>
                    </div>
                </div>
             )}

             {/* BOARD CONTAINER */}
             <div className="relative aspect-square w-full max-w-[95vmin] max-h-[95vmin] shadow-2xl rounded-xl overflow-hidden">
                 <LudoBoard 
                    players={gameState.players} 
                    powerUps={gameState.boardPowerUps} 
                    boardColor={gameState.settings.boardColor}
                    theme={gameState.settings.theme}
                    currentPlayerIndex={gameState.currentPlayerIndex}
                 />
                 
                 {/* PAWNS LAYER */}
                 <div className="absolute inset-0 pointer-events-none">
                     {gameState.players.map((player, pIdx) => (
                         player.pawns.map((step, pawnIdx) => {
                             // Collision data from memoized map
                             const key = `${pIdx}-${pawnIdx}`;
                             const stackData = pawnStackMap.get(key) || { count: 1, index: 0 };

                             // Move Logic Check (Computed locally to avoid deep rerenders, but kept simple)
                             let moveable = false;
                             if (gameState.currentPlayerIndex === pIdx && gameState.waitingForMove && gameState.diceValue && !isAnimating) {
                                  if (player.pawnEffects[pawnIdx].frozenTurns === 0) {
                                      if (player.isReversed) {
                                          if (step > 0 && step < 56) moveable = true;
                                      } else {
                                          if (step === -1) moveable = gameState.diceValue === 6;
                                          else moveable = (step + gameState.diceValue) <= 56;
                                      }
                                  }
                             }

                             return (
                                 <Pawn 
                                    key={`${pIdx}-${pawnIdx}`}
                                    playerIndex={pIdx}
                                    pawnIndex={pawnIdx}
                                    stepIndex={step}
                                    color={player.hex}
                                    emotes={player.emotes}
                                    theme={gameState.settings.pawnTheme}
                                    isCurrentPlayer={gameState.currentPlayerIndex === pIdx}
                                    canMove={moveable}
                                    onClick={() => handlePawnClick(pawnIdx)}
                                    multipleOnSpot={stackData.count}
                                    spotIndex={stackData.index}
                                    isShielded={player.pawnEffects[pawnIdx].isShielded}
                                    frozenTurns={player.pawnEffects[pawnIdx].frozenTurns}
                                    disableEmotes={gameState.settings.disablePawnEmotes}
                                 />
                             );
                         })
                     ))}
                 </div>
             </div>

             {/* DICE CONTROL */}
             <div className={`absolute ${dicePosClass} transition-all duration-500 z-50`}>
                  <div className="relative group">
                      <Dice 
                         value={gameState.diceValue} 
                         rolling={rolling} 
                         onRoll={performRoll} 
                         disabled={gameState.currentPlayerIndex !== gameState.players[0].id && false /* TODO: AI */}
                         color={currentPlayer.hex}
                      />
                  </div>
             </div>
        </div>
    );
  };

  const bgImage = gameState.settings.boardBackground;

  return (
    <div 
      className="w-full h-screen text-white overflow-hidden flex items-center justify-center font-sans select-none relative"
      style={{
        backgroundColor: '#0f172a',
        backgroundImage: bgImage ? `url(${bgImage})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Background Gradient / overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 via-[#1a1b2e]/80 to-slate-900/90 -z-10"></div>
      
      {showPauseMenu && renderPauseMenu()}

      <AnimatePresence mode='wait'>
          {menuView === 'MAIN' && (
              <motion.div key="main" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="w-full h-full flex items-center justify-center">
                  {renderMainMenu()}
              </motion.div>
          )}
              {menuView === 'SETUP' && (
               <motion.div key="setup" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="w-full h-full flex items-center justify-center bg-black/50 p-4">
                  <div className="glass-panel p-8 rounded-2xl flex flex-col gap-6 max-w-md w-full text-center">
                      <h2 className="text-3xl font-black text-blue-400">Setelan Match</h2>
                      <div className="flex justify-between items-center bg-white/5 p-4 rounded-xl">
                          <span>Mode Dadu</span>
                          <button onClick={() => setDiceMode(m => m === 'AUTO' ? 'MANUAL' : 'AUTO')} className="font-bold text-amber-400">{diceMode}</button>
                      </div>
                      <div className="bg-white/5 p-4 rounded-xl text-left">
                          <h4 className="font-bold text-sm mb-2 opacity-50">RULES CEPET</h4>
                          <div className="text-xs space-y-1 opacity-70">
                              <p>• {gameState.settings.activePowerUps.length} power-up aktif</p>
                              <p>• Tema: {gameState.settings.theme}</p>
                              <p>• Batas 3x enam: {gameState.settings.limitTripleSix ? 'ON' : 'OFF'}</p>
                          </div>
                      </div>
                      <button onClick={handleStartNewGame} className="w-full py-4 bg-blue-600 rounded-xl font-bold text-xl hover:bg-blue-500 shadow-lg shadow-blue-500/30 transition-all">MULAI MATCH</button>
                      <button onClick={() => setMenuView('MAIN')} className="opacity-50 hover:opacity-100">Batal</button>
                  </div>
               </motion.div>
              )}
          {menuView === 'PLAYERS' && (
              <motion.div key="players" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="w-full h-full flex items-center justify-center p-4">
                  {renderPlayersMenu()}
              </motion.div>
          )}
          {menuView === 'SETTINGS' && (
              <motion.div key="settings" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="w-full h-full flex items-center justify-center p-4">
                  {renderSettingsMenu()}
              </motion.div>
          )}
          {menuView === 'LEADERBOARD' && (
               <motion.div key="lb" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="w-full h-full flex items-center justify-center p-4">
                  {renderLeaderboard()}
              </motion.div>
          )}
      </AnimatePresence>

      {gameState.gameStarted && (
          <motion.div key="game" initial={{opacity:0}} animate={{opacity:1}} className="absolute inset-0 z-0">
              {renderGame()}
          </motion.div>
      )}

          {gameState.winner && (
              <div className="absolute inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center gap-6 animate-in fade-in duration-1000">
              <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-600 drop-shadow-lg">MENANG!</h1>
              <div className="text-4xl font-bold text-white">{gameState.winner.name} menang!</div>
              <div className="text-xl opacity-70">Total kill: {gameState.winner.stats.kills}</div>
              <button onClick={() => setMenuView('MAIN')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition">Balik ke Menu</button>
              </div>
          )}
    </div>
  );
};

export default App;
