
import { Coordinate, PlayerColor, PowerUpType } from './types';

export const CELL_SIZE = 100 / 15; // Percentage width for a cell

// Standard Ludo Path for Player 0 (Red - Bottom Left Start)
export const BASE_PATH_COORDS: Coordinate[] = [
  // RED TURN (0-12)
  { x: 6, y: 13 }, { x: 6, y: 12 }, { x: 6, y: 11 }, { x: 6, y: 10 }, { x: 6, y: 9 }, 
  { x: 5, y: 8 },  
  { x: 4, y: 8 }, { x: 3, y: 8 }, { x: 2, y: 8 }, { x: 1, y: 8 }, { x: 0, y: 8 }, 
  { x: 0, y: 7 },  
  { x: 0, y: 6 },  
  
  // GREEN TURN (13-25)
  { x: 1, y: 6 }, { x: 2, y: 6 }, { x: 3, y: 6 }, { x: 4, y: 6 }, { x: 5, y: 6 },
  { x: 6, y: 5 },  
  { x: 6, y: 4 }, { x: 6, y: 3 }, { x: 6, y: 2 }, { x: 6, y: 1 }, { x: 6, y: 0 }, 
  { x: 7, y: 0 },  
  { x: 8, y: 0 },  
  
  // YELLOW TURN (26-38)
  { x: 8, y: 1 }, { x: 8, y: 2 }, { x: 8, y: 3 }, { x: 8, y: 4 }, { x: 8, y: 5 },
  { x: 9, y: 6 },  
  { x: 10, y: 6 }, { x: 11, y: 6 }, { x: 12, y: 6 }, { x: 13, y: 6 }, { x: 14, y: 6 }, 
  { x: 14, y: 7 }, 
  { x: 14, y: 8 }, 

  // BLUE TURN (39-50)
  { x: 13, y: 8 }, { x: 12, y: 8 }, { x: 11, y: 8 }, { x: 10, y: 8 }, { x: 9, y: 8 },
  { x: 8, y: 9 },  
  { x: 8, y: 10 }, { x: 8, y: 11 }, { x: 8, y: 12 }, { x: 8, y: 13 }, { x: 8, y: 14 }, 
  { x: 7, y: 14 }, 

  // HOME RUN (51-55)
  { x: 7, y: 13 }, { x: 7, y: 12 }, { x: 7, y: 11 }, { x: 7, y: 10 }, { x: 7, y: 9 },
  
  // GOAL (56)
  { x: 7, y: 7 }
];

export const SAFE_SPOTS_INDICES = [0, 8, 13, 21, 26, 34, 39, 47]; 

// Geometric centers for the 6x6 base areas
// We want them centered in the 6x6 block (indexes 0-5). Center is 2.5, 2.5 relative to corner.
// Red (Bottom Left): x=0..5, y=9..14. Center around x=2.5, y=11.5
// Green (Top Left): x=0..5, y=0..5. Center around x=2.5, y=2.5
// Yellow (Top Right): x=9..14, y=0..5. Center around x=11.5, y=2.5
// Blue (Bottom Right): x=9..14, y=9..14. Center around x=11.5, y=11.5
const BASE_OFFSETS = [
    // Red (Bottom Left)
    [{ x: 1.8, y: 10.8 }, { x: 3.2, y: 10.8 }, { x: 1.8, y: 12.2 }, { x: 3.2, y: 12.2 }], 
    // Green (Top Left)
    [{ x: 1.8, y: 1.8 }, { x: 3.2, y: 1.8 }, { x: 1.8, y: 3.2 }, { x: 3.2, y: 3.2 }],
    // Yellow (Top Right)
    [{ x: 10.8, y: 1.8 }, { x: 12.2, y: 1.8 }, { x: 10.8, y: 3.2 }, { x: 12.2, y: 3.2 }],
    // Blue (Bottom Right)
    [{ x: 10.8, y: 10.8 }, { x: 12.2, y: 10.8 }, { x: 10.8, y: 12.2 }, { x: 12.2, y: 12.2 }]
];

export const POWERUP_ICONS: Record<PowerUpType, string> = {
    [PowerUpType.ROCKET]: '🚀',
    [PowerUpType.SHIELD]: '🛡️',
    [PowerUpType.TRAP]: '❄️', 
    [PowerUpType.DOUBLE]: '⚡',
    [PowerUpType.SWAP]: '⇄',
    [PowerUpType.DICE_PLUS]: '🎲',
    [PowerUpType.TELEPORT]: '🌀',
    [PowerUpType.SHIELD_BREAKER]: '🔨',
    [PowerUpType.REVERSE]: '◀',
    [PowerUpType.EXTRA_KILL]: '⚔️',
    [PowerUpType.MAGNET]: '🧲',
    [PowerUpType.SAFE_BOOST]: '⭐'
};

export const POWERUP_DESCRIPTIONS: Record<PowerUpType, string> = {
    [PowerUpType.ROCKET]: 'Roket: Meluncur maju 2-4 langkah.',
    [PowerUpType.SHIELD]: 'Tameng: Nahan satu sergapan.',
    [PowerUpType.TRAP]: 'Perangkap: Bekuin bidak (ga bisa jalan).',
    [PowerUpType.DOUBLE]: 'Double: Lemparan berikut dikali dua.',
    [PowerUpType.SWAP]: 'Tukar: Tukeran posisi sama yang depan.',
    [PowerUpType.DICE_PLUS]: 'Dice+: Langsung dapet lempar gratis.',
    [PowerUpType.TELEPORT]: 'Teleport: Lompat ke petak random yang valid.',
    [PowerUpType.SHIELD_BREAKER]: 'Palu: Ancurin semua tameng musuh.',
    [PowerUpType.REVERSE]: 'Reverse: Kutuk pemimpin biar jalannya mundur.',
    [PowerUpType.EXTRA_KILL]: 'Kill Bonus: Kill berikut bonus +3 langkah.',
    [PowerUpType.MAGNET]: 'Magnet: Narik musuh di dekatmu ke belakang.',
    [PowerUpType.SAFE_BOOST]: 'Boost Aman: Loncat maju 5 langkah.'
};

export const getGlobalPathIndex = (playerIndex: number, stepIndex: number) => {
    if (stepIndex < 0 || stepIndex > 51) return -1;
    return (stepIndex + (playerIndex * 13)) % 52;
};

// Generate random powerups on the board
export const generatePowerUps = (allowedTypes: PowerUpType[]): Record<number, PowerUpType> => {
    if (allowedTypes.length === 0) return {};

    const powerUps: Record<number, PowerUpType> = {};
    const validIndices = [];
    
    // Only standard path, exclude safe spots
    for (let i = 0; i < 52; i++) {
        if (!SAFE_SPOTS_INDICES.includes(i)) {
            validIndices.push(i);
        }
    }

    // Shuffle
    validIndices.sort(() => Math.random() - 0.5);

    // Pick spots (Max 8 as requested)
    const count = Math.min(8, validIndices.length);
    for (let i = 0; i < count; i++) {
        const idx = validIndices[i];
        if (typeof idx === 'number') {
            const randomType = allowedTypes[Math.floor(Math.random() * allowedTypes.length)];
            powerUps[idx] = randomType;
        }
    }
    
    return powerUps;
};

// Spawn a single new powerup if space exists
export const spawnRandomPowerUp = (
    currentMap: Record<number, PowerUpType>, 
    allowedTypes: PowerUpType[],
    occupiedIndices: number[] = []
): Record<number, PowerUpType> => {
    if (Object.keys(currentMap).length >= 8 || allowedTypes.length === 0) return currentMap;

    const validIndices = [];
    for (let i = 0; i < 52; i++) {
        // Must not be a safe spot, not already have a powerup, AND NOT occupied by a player
        if (!SAFE_SPOTS_INDICES.includes(i) && !currentMap[i] && !occupiedIndices.includes(i)) {
            validIndices.push(i);
        }
    }

    if (validIndices.length === 0) return currentMap;

    const randIdx = validIndices[Math.floor(Math.random() * validIndices.length)];
    const randType = allowedTypes[Math.floor(Math.random() * allowedTypes.length)];
    
    return {
        ...currentMap,
        [randIdx]: randType
    };
};

export const getPawnCoordinates = (playerIndex: number, stepIndex: number, pawnId: number = 0): Coordinate => {
  if (stepIndex === -1) {
    return BASE_OFFSETS[playerIndex][pawnId]; 
  }

  if (stepIndex >= 56) {
    // Determine Winning Position (Clustered away from center to avoid blocking view)
    // Red (0): Bottom Triangle. x range 6-8, y range 7.5-8.5
    // Green (1): Left Triangle. x range 5.5-6.5, y range 6-8
    // Yellow (2): Top Triangle. x range 6-8, y range 5.5-6.5
    // Blue (3): Right Triangle. x range 7.5-8.5, y range 6-8
    
    let fx = 7, fy = 7;
    const spacing = 0.6; 
    const col = pawnId % 2;
    const row = Math.floor(pawnId / 2);

    if (playerIndex === 0) { // Red (Bottom)
        fx = 6.7 + (col * spacing);
        fy = 7.8 + (row * spacing);
    } else if (playerIndex === 1) { // Green (Left)
        fx = 6.2 - (row * spacing);
        fy = 6.7 + (col * spacing);
    } else if (playerIndex === 2) { // Yellow (Top)
        fx = 6.7 + (col * spacing);
        fy = 6.2 - (row * spacing);
    } else if (playerIndex === 3) { // Blue (Right)
        fx = 7.8 + (row * spacing);
        fy = 6.7 + (col * spacing);
    }

    return { x: fx, y: fy };
  }
  
  const rawCoord = BASE_PATH_COORDS[stepIndex];
  const cx = 7;
  const cy = 7;
  let x = rawCoord.x - cx;
  let y = rawCoord.y - cy;
  
  let newX = x;
  let newY = y;
  
  if (playerIndex === 1) { // Green
     newX = -y;
     newY = x;
  } else if (playerIndex === 2) { // Yellow
     newX = -x;
     newY = -y;
  } else if (playerIndex === 3) { // Blue
     newX = y;
     newY = -x;
  }
  
  return {
    x: newX + cx,
    y: newY + cy
  };
};

export const INITIAL_PLAYERS = [
  { id: 0, color: PlayerColor.Red, name: 'Dzaky', hex: '#EF4444', pawns: [-1, -1, -1, -1], pawnEffects: Array(4).fill({isShielded:false, isFrozen:false}), hasDoubleStep: false, isReversed: false, hasExtraKillBuff: false, finishedPawns: 0, rank: 0, stats: { kills: 0, wins: 0 }, emotes: { idle: null, happy: null, sad: null, mad: null, boss: null, cameos: Array(5).fill(null) } },
  { id: 1, color: PlayerColor.Green, name: 'Rizky', hex: '#22C55E', pawns: [-1, -1, -1, -1], pawnEffects: Array(4).fill({isShielded:false, isFrozen:false}), hasDoubleStep: false, isReversed: false, hasExtraKillBuff: false, finishedPawns: 0, rank: 0, stats: { kills: 0, wins: 0 }, emotes: { idle: null, happy: null, sad: null, mad: null, boss: null, cameos: Array(5).fill(null) } },
  { id: 2, color: PlayerColor.Yellow, name: 'Nelka', hex: '#EAB308', pawns: [-1, -1, -1, -1], pawnEffects: Array(4).fill({isShielded:false, isFrozen:false}), hasDoubleStep: false, isReversed: false, hasExtraKillBuff: false, finishedPawns: 0, rank: 0, stats: { kills: 0, wins: 0 }, emotes: { idle: null, happy: null, sad: null, mad: null, boss: null, cameos: Array(5).fill(null) } },
  { id: 3, color: PlayerColor.Blue, name: 'Lia', hex: '#3B82F6', pawns: [-1, -1, -1, -1], pawnEffects: Array(4).fill({isShielded:false, isFrozen:false}), hasDoubleStep: false, isReversed: false, hasExtraKillBuff: false, finishedPawns: 0, rank: 0, stats: { kills: 0, wins: 0 }, emotes: { idle: null, happy: null, sad: null, mad: null, boss: null, cameos: Array(5).fill(null) } },
];
