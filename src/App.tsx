/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Music, Trophy, Gamepad2, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 120;

const AUDIO_TRACKS = [
  {
    id: 1,
    title: "Neon Horizon",
    artist: "SynthWave AI",
    duration: "3:45",
    color: "#00ffff",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: 2,
    title: "Cyber Chase",
    artist: "Pulse Mind",
    duration: "4:12",
    color: "#ff00ff",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: 3,
    title: "Retro Future",
    artist: "Digital Dream",
    duration: "2:58",
    color: "#39ff14",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

// --- Types ---
type Point = { x: number; y: number };

// --- App Component ---
export default function App() {
  // Music State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('neon-snake-high-score');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameOver'>('idle');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const currentTrack = AUDIO_TRACKS[currentTrackIndex];

  // --- Music Logic ---
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => console.error("Playback failed", e));
    }
    setIsPlaying(!isPlaying);
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % AUDIO_TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + AUDIO_TRACKS.length) % AUDIO_TRACKS.length);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrackIndex]);

  // --- Game Logic ---
  const generateFood = useCallback((snakeBody: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      const hit = snakeBody.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!hit) break;
    }
    return newFood;
  }, []);

  const moveSnake = useCallback(() => {
    setSnake(prevSnake => {
      const newHead = {
        x: (prevSnake[0].x + direction.x + GRID_SIZE) % GRID_SIZE,
        y: (prevSnake[0].y + direction.y + GRID_SIZE) % GRID_SIZE
      };

      // Check collision with self
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameState('gameOver');
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, generateFood]);

  useEffect(() => {
    if (gameState !== 'playing') return;
    const interval = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(interval);
  }, [moveSnake, gameState]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (gameState === 'idle' || gameState === 'gameOver') {
        if (e.key === 'Enter' || e.key === ' ') startGame();
        return;
      }
      
      switch (e.key) {
        case 'ArrowUp': if (direction.y === 0) setDirection({ x: 0, y: -1 }); break;
        case 'ArrowDown': if (direction.y === 0) setDirection({ x: 0, y: 1 }); break;
        case 'ArrowLeft': if (direction.x === 0) setDirection({ x: -1, y: 0 }); break;
        case 'ArrowRight': if (direction.x === 0) setDirection({ x: 1, y: 0 }); break;
        case 'w': if (direction.y === 0) setDirection({ x: 0, y: -1 }); break;
        case 's': if (direction.y === 0) setDirection({ x: 0, y: 1 }); break;
        case 'a': if (direction.x === 0) setDirection({ x: -1, y: 0 }); break;
        case 'd': if (direction.x === 0) setDirection({ x: 1, y: 0 }); break;
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [direction, gameState]);

  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameState('playing');
    setFood(generateFood(INITIAL_SNAKE));
  };

  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('neon-snake-high-score', score.toString());
    }
  }, [score, highScore]);

  // --- Rendering Game ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cellSize = canvas.width / GRID_SIZE;

    // Draw grid lines (subtle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Draw food (Neon pulse)
    const pulse = Math.sin(Date.now() / 200) * 0.2 + 0.8;
    ctx.shadowBlur = 15 * pulse;
    ctx.shadowColor = '#ff00ff';
    ctx.fillStyle = '#ff00ff';
    ctx.beginPath();
    ctx.arc(
      food.x * cellSize + cellSize / 2,
      food.y * cellSize + cellSize / 2,
      (cellSize / 3) * pulse,
      0, Math.PI * 2
    );
    ctx.fill();

    // Draw snake
    snake.forEach((segment, index) => {
      const isHead = index === 0;
      ctx.shadowBlur = isHead ? 20 : 10;
      ctx.shadowColor = currentTrack.color;
      ctx.fillStyle = isHead ? '#ffffff' : currentTrack.color;
      
      const padding = 2;
      ctx.fillRect(
        segment.x * cellSize + padding,
        segment.y * cellSize + padding,
        cellSize - padding * 2,
        cellSize - padding * 2
      );
    });

    // Reset shadow
    ctx.shadowBlur = 0;
  }, [snake, food, currentTrack, score]);

  return (
    <div className="flex flex-col h-screen w-full items-center justify-center relative overflow-hidden font-sans">
      {/* Background Ambience */}
      <div 
        className="absolute inset-0 transition-colors duration-1000 opacity-20 pointer-events-none"
        style={{ 
          background: `radial-gradient(circle at center, ${currentTrack.color} 0%, transparent 70%)` 
        }} 
      />
      
      {/* HUD Bar Top */}
      <div className="fixed top-0 left-0 w-full p-6 flex justify-between items-center z-20">
        <div className="flex items-center gap-4">
          <div className="text-xl font-bold tracking-tighter neon-text-cyan flex items-center gap-2">
            <Music className="w-6 h-6" /> NEON RHYTHM
          </div>
        </div>
        <div className="flex gap-8">
          <div className="text-center group">
            <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest leading-none mb-1">Score</div>
            <div className="text-2xl font-mono neon-text-magenta">{score.toString().padStart(4, '0')}</div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest leading-none mb-1">High Score</div>
            <div className="text-2xl font-mono text-white/50">{highScore.toString().padStart(4, '0')}</div>
          </div>
        </div>
      </div>

      {/* Main Game Frame */}
      <div className="relative group w-full max-w-[min(80vh,500px)] aspect-square p-1 rounded-sm glass neon-border-cyan overflow-hidden">
        <div className="absolute inset-0 crt-overlay opacity-50 z-10" />
        <canvas 
          ref={canvasRef} 
          width={500} 
          height={500} 
          className="w-full h-full block"
        />
        
        {/* Game State Overlays */}
        <AnimatePresence>
          {gameState !== 'playing' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ y: 20 }}
                animate={{ y: 0 }}
                className="text-center space-y-6 px-12"
              >
                {gameState === 'idle' ? (
                  <>
                    <h2 className="text-4xl font-black italic tracking-tighter neon-text-cyan">INSERT COIN</h2>
                    <p className="text-sm text-zinc-400 font-mono max-w-xs mx-auto">
                      Use Arrow keys or WASD to navigate. Move to the rhythm of the neon pulse.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="text-4xl font-black italic tracking-tighter text-red-500 neon-text-magenta">WAVELINE COLLAPSE</h2>
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Final Waveform</div>
                      <div className="text-5xl font-mono text-white">{score}</div>
                    </div>
                  </>
                )}
                
                <button 
                  onClick={startGame}
                  id="start-btn"
                  className="px-8 py-3 bg-white text-black font-black uppercase tracking-widest hover:bg-cyan-400 transition-colors shadow-[4px_4px_0_#00ffff]"
                >
                  {gameState === 'idle' ? 'START SESSION' : 'RETRY LINK'}
                </button>
                <div className="text-[10px] text-zinc-500 animate-pulse font-mono">[ PRESS SPACE TO START ]</div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Music Player Bar Bottom */}
      <div className="fixed bottom-0 left-0 w-full p-8 z-20">
        <div className="max-w-3xl mx-auto glass p-1 rounded-full flex items-center justify-between neon-border-magenta shadow-2xl">
          {/* Track Info */}
          <div className="flex items-center gap-4 pl-4 w-1/3">
            <div 
              className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 animate-spin-slow"
              style={{ background: currentTrack.color, boxShadow: `0 0 15px ${currentTrack.color}44` }}
            >
              <Music className="text-black w-6 h-6" />
            </div>
            <div className="overflow-hidden">
              <div className="text-sm font-bold truncate text-white">{currentTrack.title}</div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 truncate">{currentTrack.artist}</div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-6">
            <button 
              onClick={prevTrack} 
              id="prev-btn"
              className="p-2 text-zinc-400 hover:text-white transition-colors"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            <button 
              onClick={togglePlay} 
              id="play-pause-btn"
              className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg"
            >
              {isPlaying ? <Pause className="fill-current w-6 h-6" /> : <Play className="fill-current w-6 h-6 translate-x-0.5" />}
            </button>
            <button 
              onClick={nextTrack} 
              id="next-btn"
              className="p-2 text-zinc-400 hover:text-white transition-colors"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Audio Visualizer (Dummy) */}
          <div className="w-1/3 flex items-end justify-center gap-1 h-8 pr-8">
            {[...Array(12)].map((_, i) => (
              <motion.div
                key={i}
                animate={{
                  height: isPlaying ? [10, Math.random() * 32 + 4, 10] : 4
                }}
                transition={{
                  duration: 0.5 + Math.random() * 0.5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="w-1 rounded-t-full bg-magenta-500"
                style={{ backgroundColor: isPlaying ? currentTrack.color : '#333' }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Hidden Audio Element */}
      <audio 
        ref={audioRef} 
        src={currentTrack.url}
        onEnded={nextTrack}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
      `}} />
    </div>
  );
}

