
import React, { useMemo, useEffect, useState } from 'react';
import { motion, Variants } from 'framer-motion';
import { Coordinate, PawnTheme } from '../types';
import { getPawnCoordinates, CELL_SIZE } from '../constants';

interface PawnProps {
    playerIndex: number;
    pawnIndex: number;
    stepIndex: number; // -1 to 57
    color: string;
    emotes: {
        idle: string | null;
        happy: string | null;
        sad: string | null;
        mad: string | null;
        boss?: string | null;
        cameos?: (string | null)[];
    };
    theme: PawnTheme;
    isCurrentPlayer: boolean;
    canMove: boolean;
    onClick: () => void;
    multipleOnSpot: number;
    spotIndex: number;
    isShielded?: boolean;
    frozenTurns: number;
    disableEmotes?: boolean;
    isAttacking?: boolean;
    disableIdleAnimations?: boolean;
}

type IdleAction = 'breathing' | 'jump' | 'shimmy' | 'float' | 'warp' | 'wave' | 'peek' | 'look';

const Pawn: React.FC<PawnProps> = ({
    playerIndex,
    pawnIndex,
    stepIndex,
    color,
    emotes,
    theme,
    isCurrentPlayer,
    canMove,
    onClick,
    multipleOnSpot,
    spotIndex,
    isShielded,
    frozenTurns,
    disableEmotes,
    isAttacking,
    disableIdleAnimations
}) => {
    const [prevStep, setPrevStep] = useState(stepIndex);
    const [isKilled, setIsKilled] = useState(false);
    const [idleAction, setIdleAction] = useState<IdleAction>('breathing');
    const [imgError, setImgError] = useState(false);

    const isFrozen = frozenTurns > 0;

    // Randomize Idle Animation
    useEffect(() => {
        if (disableIdleAnimations) return;
        // Random delay to desync pawns
        const initialDelay = Math.random() * 2000;

        const timeout = setTimeout(() => {
            const loop = setInterval(() => {
                if (Math.random() > 0.6) {
                    const actions: IdleAction[] = ['jump', 'shimmy', 'float', 'warp', 'wave', 'peek', 'look'];
                    const nextAction = actions[Math.floor(Math.random() * actions.length)];
                    setIdleAction(nextAction);
                    const resetDelay = nextAction === 'float' ? 1800 : 1500;
                    setTimeout(() => setIdleAction('breathing'), resetDelay);
                }
            }, 2400 + Math.random() * 2600); // Check every ~2.4-5s

            return () => clearInterval(loop);
        }, initialDelay);

        return () => clearTimeout(timeout);
    }, [disableIdleAnimations]);

    useEffect(() => {
        if (prevStep !== -1 && stepIndex === -1) {
            setIsKilled(true);
            setTimeout(() => setIsKilled(false), 2000);
        }
        setPrevStep(stepIndex);
    }, [stepIndex, prevStep]);

    const pos: Coordinate = useMemo(() => {
        return getPawnCoordinates(playerIndex, stepIndex, pawnIndex);
    }, [playerIndex, stepIndex, pawnIndex]);

    let offsetX = 0;
    let offsetY = 0;
    let scale = 1;
    const STACK_OFFSET = 6;

    if (multipleOnSpot > 1 && stepIndex !== -1 && stepIndex < 56) {
        scale = 0.85;
        if (multipleOnSpot === 2) {
            offsetX = spotIndex === 0 ? -STACK_OFFSET : STACK_OFFSET;
        } else if (multipleOnSpot === 3) {
            if (spotIndex === 0) { offsetY = -STACK_OFFSET; }
            if (spotIndex === 1) { offsetX = -STACK_OFFSET; offsetY = 4; }
            if (spotIndex === 2) { offsetX = STACK_OFFSET; offsetY = 4; }
        } else {
            const angle = (spotIndex / multipleOnSpot) * 2 * Math.PI;
            offsetX = Math.cos(angle) * STACK_OFFSET;
            offsetY = Math.sin(angle) * STACK_OFFSET;
        }
    }

    // Determine current sprite/emoji based on state
    let currentSprite = emotes.idle;
    let fallbackEmoji = "😐"; // Idle

    if (isKilled) {
        currentSprite = emotes.sad || emotes.idle;
        fallbackEmoji = "😭";
    } else if (stepIndex >= 56) {
        currentSprite = emotes.boss || emotes.happy || emotes.idle;
        fallbackEmoji = "😎";
    } else if (isFrozen) {
        currentSprite = emotes.mad || emotes.idle;
        fallbackEmoji = "😡";
    } else if (idleAction === 'jump') {
        // Use happy sprite for active idle animations if available
        currentSprite = emotes.happy || emotes.idle;
    }

    const showFace = !disableEmotes;

    // Reset image error state when sprite changes
    useEffect(() => {
        setImgError(false);
    }, [currentSprite]);

    // --- VARIANTS ---
    // Visual lift to make them look like they are standing ON the tile
    const VISUAL_LIFT = -25; // % 

    // Position Variants (Outer Wrapper)
    const positionVariants: Variants = {
        normal: {
            y: `${offsetY + VISUAL_LIFT}%`,
            x: offsetX,
            scale: (canMove ? 1.1 : 1) * scale,
            zIndex: canMove ? 100 : 10
        },
        moving: {
            y: [`${offsetY + VISUAL_LIFT}%`, `${offsetY + VISUAL_LIFT - 20}%`, `${offsetY + VISUAL_LIFT}%`],
            zIndex: 100,
            transition: { duration: 0.3 }
        },
        won: {
            y: `${offsetY + VISUAL_LIFT}%`,
            x: offsetX,
            scale: 1,
            zIndex: 10
        }
    };

    // Alive Variants (Inner Content)
    const aliveVariants: Variants = {
        breathing: {
            scale: [1, 1.05, 1],
            y: [0, -3, 2, -2, 0],
            rotate: [0, 1, -1, 1, 0],
            transition: { repeat: Infinity, duration: 2.6, ease: "easeInOut" }
        },
        jump: {
            x: [0, 3, -2, 2, 0],
            y: [0, -12, 0, -6, 0],
            scale: [1, 1.1, 1],
            transition: { duration: 0.9, ease: "easeOut" }
        },
        attack: {
            y: [0, -40, 0],
            scale: [1, 1.4, 1],
            transition: { duration: 0.4, type: "spring" }
        },
        shimmy: {
            x: [0, -4, 4, -6, 6, 0],
            rotate: [0, -6, 6, -5, 5, 0],
            transition: { duration: 1.1, ease: "easeInOut" }
        },
        float: {
            x: [0, 4, -3, 3, -2, 0],
            y: [0, -8, 1, -6, 2, 0],
            scale: [1, 1.03, 0.98, 1.02, 1],
            rotate: [0, -2, 2, -1, 1, 0],
            transition: { duration: 1.8, ease: "easeInOut" }
        },
        warp: {
            y: [0, -14, 0, -10, 0],
            scale: [1, 1.08, 0.94, 1.05, 1],
            rotate: [0, 3, -3, 2, 0],
            transition: { duration: 1.2, ease: "easeInOut" }
        },
        wave: {
            x: [0, -4, 4, -5, 5, 0],
            y: [0, -2, -2, 0, 0, 0],
            rotate: [0, -6, 6, -5, 5, 0],
            transition: { duration: 1.4, ease: "easeInOut" }
        },
        peek: {
            y: [0, -6, -2, 0, -3, 0],
            scale: [1, 1.04, 1, 1.02, 1, 1],
            rotate: [0, -4, 4, -2, 2, 0],
            transition: { duration: 1.3, ease: "easeInOut" }
        },
        look: {
            x: [0, -3, 3, -2, 2, 0],
            rotate: [0, -8, 8, -5, 5, 0],
            scale: [1, 1.02, 1, 1.01, 1, 1],
            transition: { duration: 1.5, ease: "easeInOut" }
        },
        won: {
            // Loose two-step dance for a natural celebration
            x: [0, -8, 8, -6, 6, 0],
            y: [0, -12, -8, -10, -6, 0],
            rotate: [0, -10, 10, -8, 8, 0],
            scale: [1, 1.08, 1.02, 1.06, 1.02, 1],
            transition: {
                repeat: Infinity,
                duration: 1.8,
                ease: "easeInOut"
            }
        },
        killed: {
            rotate: 720,
            scale: [1, 0, 1],
            opacity: [1, 0, 1],
            transition: { duration: 1.5 }
        },
        static: {
            scale: 1,
            y: 0,
            rotate: 0,
            transition: { duration: 0 }
        }
    };

    let posState = "normal";
    if (isKilled) posState = "normal"; // The inner animation handles the spin
    else if (stepIndex >= 56) posState = "won";

    let animState = "breathing";
    if (disableIdleAnimations) {
        animState = "static";
    } else if (isAttacking) animState = "attack";
    else if (isKilled) animState = "killed";
    else if (stepIndex >= 56) animState = "won";
    else animState = idleAction;

    // --- RENDERERS ---

  const renderStandee = (mode: 'REGULAR' | 'WIDE' | 'TALL' | 'BIG') => {
    let width = '100%';
    let height = '100%';
    let transform = 'rotateX(-20deg) translateY(-30%)'; 
    let containerClass = "w-10 h-14";
    let baseScale = 1.5; 

        if (mode === 'WIDE') {
            width = '140%';
            height = '90%';
            containerClass = "w-16 h-10";
            baseScale = 1.4;
    } else if (mode === 'TALL') {
        width = '140%';
        height = '140%';
        transform = 'rotateX(-20deg) translateY(-40%)'; 
        containerClass = "w-12 h-20";
        baseScale = 1.6;
    } else if (mode === 'BIG') {
        width = '170%';
        height = '170%';
        transform = 'rotateX(-20deg) translateY(-45%)';
        containerClass = "w-16 h-24";
        baseScale = 1.8;
    }

        return (
            <motion.div
                className={`relative flex items-end justify-center transition-all duration-300 origin-bottom ${canMove ? 'drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]' : ''}`}
                style={{
                    width,
                    height,
                    transformStyle: 'preserve-3d',
                    transform: `${transform} scale(${baseScale})`,
                    transformOrigin: 'bottom center'
                }}
                variants={aliveVariants}
                animate={animState}
            >
                {currentSprite && !imgError ? (
                    <img
                        src={currentSprite}
                        alt="pawn"
                        className="w-full h-full object-contain select-none drop-shadow-md"
                        style={{ opacity: isFrozen ? 0.8 : 1 }}
                        onError={() => setImgError(true)}
                    />
                ) : (
                    <div
                        className={`rounded-t-xl rounded-b-md flex items-center justify-center text-2xl border-2 border-white/40 shadow-inner relative overflow-hidden ${containerClass}`}
                        style={{ backgroundColor: color }}
                    >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                        <span className="relative z-10 drop-shadow-md">{fallbackEmoji}</span>
                    </div>
                )}
            </motion.div>
        );
    };

    const renderShape = (content: React.ReactNode) => (
        <motion.div
            className="w-full h-full flex items-center justify-center"
            variants={aliveVariants}
            animate={animState}
        >
            {content}
        </motion.div>
    );

    const renderMarble = () => renderShape(
        <div className={`relative w-[80%] h-[80%] rounded-full shadow-lg ${canMove ? 'ring-2 ring-white' : ''}`}
            style={{
                backgroundColor: color,
                background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.8) 0%, ${color} 50%, rgba(0,0,0,0.5) 100%)`,
                boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5), 0 5px 10px rgba(0,0,0,0.4)'
            }}
        >
            <div className="absolute top-[15%] left-[20%] w-[30%] h-[20%] bg-white rounded-full blur-[1px] opacity-70"></div>
            {showFace && (
                <div className="absolute inset-0 flex items-center justify-center opacity-80 text-lg pointer-events-none">
                    {fallbackEmoji}
                </div>
            )}
        </div>
    );

    const renderPin = () => renderShape(
        <div className="relative w-full h-full flex items-center justify-center">
            <div
                className="w-[70%] h-[90%] relative"
                style={{
                    backgroundColor: color,
                    clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
                    background: `linear-gradient(90deg, rgba(0,0,0,0.2) 0%, ${color} 50%, rgba(255,255,255,0.3) 100%)`
                }}
            >
                <div className="absolute top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-white/50 rounded-full blur-[1px]"></div>
            </div>
            <div className="absolute bottom-0 w-[80%] h-[20%] bg-black/30 rounded-full blur-sm -z-10"></div>
            {showFace && (
                <div className="absolute bottom-2 inset-x-0 flex justify-center text-sm pointer-events-none z-10 drop-shadow-md">
                    {fallbackEmoji}
                </div>
            )}
        </div>
    );

    const renderVoxel = () => {
        const size = 30; // px
        return (
            <motion.div variants={aliveVariants} animate={animState} style={{ perspective: '400px', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="relative" style={{ width: size, height: size, transformStyle: 'preserve-3d', transform: 'rotateX(-30deg) rotateY(45deg)' }}>
                    {/* Faces */}
                    <div className="absolute w-full h-full border border-black/10" style={{ transform: `translateZ(${size / 2}px)`, backgroundColor: color }}>
                        {showFace && <div className="absolute inset-0 flex items-center justify-center text-xs">{fallbackEmoji}</div>}
                    </div>
                    <div className="absolute w-full h-full border border-black/10 bg-black/10" style={{ transform: `rotateY(90deg) translateZ(${size / 2}px)`, backgroundColor: color, filter: 'brightness(0.8)' }}></div>
                    <div className="absolute w-full h-full border border-black/10 bg-black/20" style={{ transform: `rotateY(-90deg) translateZ(${size / 2}px)`, backgroundColor: color, filter: 'brightness(0.7)' }}></div>
                    <div className="absolute w-full h-full border border-black/10 bg-white/20" style={{ transform: `rotateX(90deg) translateZ(${size / 2}px)`, backgroundColor: color, filter: 'brightness(1.2)' }}></div>
                    <div className="absolute w-full h-full border border-black/10 bg-black/30" style={{ transform: `rotateX(-90deg) translateZ(${size / 2}px)`, backgroundColor: color, filter: 'brightness(0.5)' }}></div>
                    <div className="absolute w-full h-full border border-black/10" style={{ transform: `rotateY(180deg) translateZ(${size / 2}px)`, backgroundColor: color }}></div>
                </div>
            </motion.div>
        )
    };

    const renderHolo = () => renderShape(
        <div className="relative w-full h-full flex items-center justify-center">
            <div className="w-[80%] h-[80%] rounded-full border-2 bg-black/40 backdrop-blur-sm flex items-center justify-center relative shadow-[0_0_15px_currentColor]" style={{ color: color, borderColor: color }}>
                <div className="absolute inset-0 rounded-full border border-white/50 animate-spin-slow" style={{ borderTopColor: 'transparent', borderBottomColor: 'transparent' }}></div>
                {showFace && (
                    <>
                        <img
                            src={currentSprite || "https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/72x72/1f600.png"}
                            className="w-[70%] h-[70%] object-contain rounded-full opacity-90"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                        {!currentSprite && <span className="text-xl">{fallbackEmoji}</span>}
                    </>
                )}
            </div>
            <div className="absolute bottom-0 w-[60%] h-1 bg-white blur-[4px]" style={{ backgroundColor: color }}></div>
        </div>
    );

    const renderRing = () => renderShape(
        <div className="relative w-full h-full flex items-center justify-center">
            <div
                className="w-[85%] h-[85%] rounded-full border-[6px] shadow-[0_0_10px_currentColor]"
                style={{ borderColor: color, color: color, boxShadow: `0 0 10px ${color}, inset 0 0 10px ${color}` }}
            >
                {showFace && (
                    <div className="w-full h-full flex items-center justify-center bg-black/20 rounded-full backdrop-blur-[1px]">
                        <span className="text-lg">{fallbackEmoji}</span>
                    </div>
                )}
            </div>
        </div>
    );

    const renderGem = () => renderShape(
        <div className="relative w-full h-full flex items-center justify-center drop-shadow-lg">
            <div
                className="w-[70%] h-[90%]"
                style={{
                    backgroundColor: color,
                    clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
                    background: `linear-gradient(135deg, rgba(255,255,255,0.4) 0%, ${color} 50%, rgba(0,0,0,0.6) 100%)`
                }}
            >
                <div className="absolute top-2 right-2 w-full h-[1px] bg-white/40 rotate-45"></div>
                {showFace && <div className="absolute inset-0 flex items-center justify-center text-sm text-white/90 drop-shadow-md">{fallbackEmoji}</div>}
            </div>
        </div>
    );

    const isStandee = theme === PawnTheme.STANDEE || theme === PawnTheme.STANDEE_FACE || theme === PawnTheme.STANDEE_TALL;

    return (
        <motion.div
            className="absolute flex items-center justify-center cursor-pointer pointer-events-auto will-change-transform"
            layout
            initial={false}
            animate={{
                left: `${pos.x * CELL_SIZE}%`,
                top: `${pos.y * CELL_SIZE}%`,
                zIndex: canMove ? 1000 : (stepIndex === -1 ? 10 : 100 + spotIndex + Math.floor(pos.y)),
                ...positionVariants[posState] as any
            }}
            transition={{ type: 'spring', stiffness: 220, damping: 26, mass: 0.8 }}
            onClick={(e) => {
                if (canMove) {
                    e.stopPropagation();
                    onClick();
                }
            }}
            style={{
                width: `${CELL_SIZE}%`,
                height: `${CELL_SIZE}%`,
                perspective: '500px'
            }}
        >
            {/* Shadow Base (only if not Holo) */}
            {theme !== PawnTheme.HOLO && <div className="absolute bottom-1 w-8 h-2 bg-black/30 rounded-full blur-[2px]" />}

            {/* Content Wrapper */}
            <div className="w-full h-full flex items-center justify-center">
                {theme === PawnTheme.STANDEE && renderStandee('REGULAR')}
                {theme === PawnTheme.STANDEE_FACE && renderStandee('WIDE')}
            {theme === PawnTheme.STANDEE_TALL && renderStandee('TALL')}
            {theme === PawnTheme.STANDEE_BIG && renderStandee('BIG')}
                {theme === PawnTheme.MARBLE && renderMarble()}
                {theme === PawnTheme.PIN && renderPin()}
                {theme === PawnTheme.VOXEL && renderVoxel()}
                {theme === PawnTheme.HOLO && renderHolo()}
                {theme === PawnTheme.RING && renderRing()}
                {theme === PawnTheme.GEM && renderGem()}

                {/* SHIELD OVERLAY (Bubble) */}
                {isShielded && (
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1.2 }}
                        className="absolute bottom-0 w-12 h-12 bg-blue-400/20 rounded-full border border-blue-300/60 shadow-[0_0_15px_rgba(59,130,246,0.4)] z-20 pointer-events-none backdrop-blur-[1px]"
                    />
                )}

                {/* FROZEN OVERLAY */}
                {isFrozen && (
                    <div className="absolute inset-0 bg-cyan-200/40 z-30 pointer-events-none rounded-lg border border-cyan-200/60 flex items-end justify-center pb-1">
                        <span className="text-[10px] animate-pulse">❄️ {frozenTurns}</span>
                    </div>
                )}
            </div>

            {/* Tap Indicator */}
            {canMove && (
                <motion.div
                    className="absolute -top-10 text-[8px] font-bold bg-black/50 backdrop-blur-sm text-white px-2 py-0.5 rounded-full pointer-events-none whitespace-nowrap z-50 border border-white/20"
                    initial={{ opacity: 0.5, scale: 0.9 }}
                    animate={{ opacity: [0.4, 1, 0.4], scale: [0.9, 1.05, 0.9] }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                >
                    TAP
                </motion.div>
            )}
        </motion.div>
    );
};

// Optimization: Prevent re-renders unless essential props change
export default React.memo(Pawn, (prev, next) => {
    return (
        prev.stepIndex === next.stepIndex &&
        prev.canMove === next.canMove &&
        prev.isCurrentPlayer === next.isCurrentPlayer &&
        prev.multipleOnSpot === next.multipleOnSpot &&
        prev.spotIndex === next.spotIndex &&
        prev.isShielded === next.isShielded &&
        prev.frozenTurns === next.frozenTurns &&
        prev.theme === next.theme &&
        prev.disableEmotes === next.disableEmotes &&
        prev.color === next.color &&
        prev.isAttacking === next.isAttacking &&
        prev.disableIdleAnimations === next.disableIdleAnimations
    );
});
