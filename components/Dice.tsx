import React, { useEffect, useState } from 'react';

interface DiceProps {
  value: number | null;
  rolling: boolean;
  onRoll: () => void;
  disabled: boolean;
  color: string;
}

const Dice: React.FC<DiceProps> = ({ value, rolling, onRoll, disabled, color }) => {
  const [transform, setTransform] = useState('rotateX(0deg) rotateY(0deg)');

  useEffect(() => {
    if (rolling) {
      const interval = setInterval(() => {
        const rx = Math.floor(Math.random() * 360);
        const ry = Math.floor(Math.random() * 360);
        setTransform(`rotateX(${rx}deg) rotateY(${ry}deg)`);
      }, 100);
      return () => clearInterval(interval);
    } else if (value) {
      // Precise rotations to show faces
      const rotations: Record<number, string> = {
        1: 'rotateX(0deg) rotateY(0deg)',
        6: 'rotateX(180deg) rotateY(0deg)',
        2: 'rotateX(0deg) rotateY(-90deg)', // Right face
        5: 'rotateX(0deg) rotateY(90deg)',  // Left face
        3: 'rotateX(-90deg) rotateY(0deg)', // Bottom face
        4: 'rotateX(90deg) rotateY(0deg)',  // Top face
      };
      setTransform(rotations[value]);
    }
  }, [rolling, value]);

  // We use fixed pixels for the cube to ensure perfect seams, then scale it responsively
  const size = 60; // Base size in px
  const translateZ = size / 2;

  return (
    <div 
        className={`relative w-24 h-24 flex items-center justify-center ${!disabled ? 'cursor-pointer hover:scale-110' : 'opacity-80 cursor-not-allowed'} transition-all duration-300`}
        onClick={!disabled ? onRoll : undefined}
    >
      {/* Scene Container */}
      <div 
        style={{ 
            perspective: '600px', 
            width: `${size}px`, 
            height: `${size}px` 
        }}
      >
        {/* Cube */}
        <div
            className="w-full h-full relative transition-transform duration-500 ease-out"
            style={{
                transformStyle: 'preserve-3d',
                transform: transform
            }}
        >
            {/* Faces */}
            {[1, 2, 3, 4, 5, 6].map((face) => (
                <div
                    key={face}
                    className="absolute w-full h-full bg-white border border-gray-200 rounded-md flex items-center justify-center box-border"
                    style={{
                        // Add a slight overlap or background to prevent gaps
                        backfaceVisibility: 'hidden', 
                        boxShadow: `inset 0 0 10px ${color}30`,
                        transform: getFaceTransform(face, translateZ)
                    }}
                >
                    {/* Inner glossy highlight */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-gray-100 to-transparent opacity-50 rounded-md"></div>
                    {getDots(face, color)}
                </div>
            ))}
            
            {/* Inner Filler (to hide gaps if any) */}
            <div className="absolute inset-0 bg-gray-200" style={{ transform: 'translateZ(-1px)' }}></div>
        </div>
      </div>
      
      {/* Shadow */}
      <div className="absolute bottom-2 w-16 h-4 bg-black/20 blur-md rounded-full pointer-events-none transform translate-y-6"></div>
    </div>
  );
};

// Transform helper
const getFaceTransform = (face: number, z: number) => {
    switch (face) {
        case 1: return `translateZ(${z}px)`;
        case 6: return `rotateY(180deg) translateZ(${z}px)`;
        case 2: return `rotateY(90deg) translateZ(${z}px)`;
        case 5: return `rotateY(-90deg) translateZ(${z}px)`;
        case 3: return `rotateX(90deg) translateZ(${z}px)`;
        case 4: return `rotateX(-90deg) translateZ(${z}px)`;
        default: return '';
    }
};

const getDots = (face: number, color: string) => {
    const dotStyle = "absolute w-3 h-3 rounded-full shadow-sm transform -translate-x-1/2 -translate-y-1/2";
    // Positions in percentages
    const positions: Record<number, {t: number, l: number}[]> = {
        1: [{t: 50, l: 50}],
        2: [{t: 25, l: 50}, {t: 75, l: 50}],
        3: [{t: 20, l: 20}, {t: 50, l: 50}, {t: 80, l: 80}],
        4: [{t: 20, l: 20}, {t: 20, l: 80}, {t: 80, l: 20}, {t: 80, l: 80}],
        5: [{t: 20, l: 20}, {t: 20, l: 80}, {t: 50, l: 50}, {t: 80, l: 20}, {t: 80, l: 80}],
        6: [{t: 20, l: 20}, {t: 20, l: 80}, {t: 50, l: 20}, {t: 50, l: 80}, {t: 80, l: 20}, {t: 80, l: 80}],
    };

    return positions[face].map((pos, i) => (
        <div
            key={i}
            className={dotStyle}
            style={{
                backgroundColor: color,
                top: `${pos.t}%`,
                left: `${pos.l}%`
            }}
        />
    ));
}

export default React.memo(Dice, (prev, next) => {
  return (
    prev.value === next.value &&
    prev.rolling === next.rolling &&
    prev.disabled === next.disabled &&
    prev.color === next.color &&
    prev.onRoll === next.onRoll
  );
});
