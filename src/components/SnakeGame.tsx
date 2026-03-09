import { useEffect, useRef, useState, useCallback } from 'react';

interface SnakeGameProps {
    targetScore: number;
    onWin: () => void;
    onLose: () => void;
}

type Point = { x: number; y: number };

// Constants
const GRID_SIZE = 20;
const TILE_COUNT_X = 15;
const TILE_COUNT_Y = 20;
const INITIAL_SPEED = 8; // Tiles per second

export function SnakeGame({ targetScore, onWin, onLose }: SnakeGameProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const [score, setScore] = useState(0);
    const [gameOver, setGameOver] = useState(false);
    const [gameWon, setGameWon] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);

    const snakeRef = useRef<Point[]>([{ x: 7, y: 10 }]);
    const foodRef = useRef<Point>({ x: 7, y: 5 });
    const velocityRef = useRef<Point>({ x: 0, y: -1 });
    const nextVelocityRef = useRef<Point>({ x: 0, y: -1 });

    // RequestAnimationFrame ID
    const rafId = useRef<number | null>(null);
    const lastRenderTime = useRef<number>(0);

    const spawnFood = useCallback((currentSnake: Point[]) => {
        let newFood: Point = { x: 0, y: 0 };
        let isOccupied = true;
        while (isOccupied) {
            newFood = {
                x: Math.floor(Math.random() * TILE_COUNT_X),
                y: Math.floor(Math.random() * TILE_COUNT_Y)
            };
            // eslint-disable-next-line no-loop-func
            isOccupied = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
        }
        foodRef.current = newFood;
    }, []);

    const resetGame = useCallback(() => {
        snakeRef.current = [{ x: 7, y: 10 }];
        velocityRef.current = { x: 0, y: -1 };
        nextVelocityRef.current = { x: 0, y: -1 };
        setScore(0);
        setGameOver(false);
        setGameWon(false);
        spawnFood(snakeRef.current);
    }, [spawnFood]);

    const startGame = () => {
        resetGame();
        setIsPlaying(true);
    };

    const handleWin = useCallback(() => {
        setGameWon(true);
        setIsPlaying(false);
        setTimeout(() => {
            onWin();
        }, 2000);
    }, [onWin]);

    const update = useCallback(() => {
        if (gameOver || gameWon || !isPlaying) return;

        const currentVelocity = nextVelocityRef.current;
        velocityRef.current = currentVelocity; // Lock in the velocity for this frame

        const head = { ...snakeRef.current[0] };
        head.x += currentVelocity.x;
        head.y += currentVelocity.y;

        // Wall Collision
        if (head.x < 0 || head.x >= TILE_COUNT_X || head.y < 0 || head.y >= TILE_COUNT_Y) {
            setGameOver(true);
            setIsPlaying(false);
            return;
        }

        // Self Collision
        if (snakeRef.current.some(segment => segment.x === head.x && segment.y === head.y)) {
            setGameOver(true);
            setIsPlaying(false);
            return;
        }

        const newSnake = [head, ...snakeRef.current];

        // Food Collision
        if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
            const newScore = score + 1;
            setScore(newScore);
            spawnFood(newSnake);

            if (newScore >= targetScore) {
                handleWin();
            }
        } else {
            newSnake.pop(); // Remove tail
        }

        snakeRef.current = newSnake;
    }, [score, targetScore, gameOver, gameWon, isPlaying, spawnFood, handleWin]);

    const draw = useCallback((ctx: CanvasRenderingContext2D) => {
        const width = TILE_COUNT_X * GRID_SIZE;
        const height = TILE_COUNT_Y * GRID_SIZE;

        // Clear canvas
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, width, height);

        // Draw snake
        snakeRef.current.forEach((point, index) => {
            ctx.fillStyle = index === 0 ? '#4ade80' : '#22c55e'; // Head is lighter
            ctx.fillRect(point.x * GRID_SIZE + 1, point.y * GRID_SIZE + 1, GRID_SIZE - 2, GRID_SIZE - 2);
        });

        // Draw food (apple)
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(foodRef.current.x * GRID_SIZE + 2, foodRef.current.y * GRID_SIZE + 2, GRID_SIZE - 4, GRID_SIZE - 4);

    }, []);

    const gameLoop = useCallback((currentTime: number) => {
        rafId.current = requestAnimationFrame(gameLoop);

        const secondsSinceLastRender = (currentTime - lastRenderTime.current) / 1000;
        const speed = INITIAL_SPEED + (score * 0.5); // Gets slightly faster with each apple
        const secondsBetweenRender = 1 / speed;

        if (secondsSinceLastRender < secondsBetweenRender) return;

        lastRenderTime.current = currentTime;

        update();

        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) draw(ctx);
        }

    }, [draw, update, score]);

    useEffect(() => {
        if (isPlaying) {
            rafId.current = requestAnimationFrame(gameLoop);
        }
        return () => {
            if (rafId.current) cancelAnimationFrame(rafId.current);
        };
    }, [isPlaying, gameLoop]);

    // Touch controls for mobile
    const touchStartRef = useRef<{ x: number, y: number } | null>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isPlaying) return;

            const v = velocityRef.current;
            switch (e.key) {
                case 'ArrowUp':
                case 'w':
                    if (v.y !== 1) nextVelocityRef.current = { x: 0, y: -1 };
                    break;
                case 'ArrowDown':
                case 's':
                    if (v.y !== -1) nextVelocityRef.current = { x: 0, y: 1 };
                    break;
                case 'ArrowLeft':
                case 'a':
                    if (v.x !== 1) nextVelocityRef.current = { x: -1, y: 0 };
                    break;
                case 'ArrowRight':
                case 'd':
                    if (v.x !== -1) nextVelocityRef.current = { x: 1, y: 0 };
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isPlaying]);

    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY
        };
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!touchStartRef.current || !isPlaying) return;

        e.preventDefault(); // Prevent scrolling while swiping

        const touchEndX = e.touches[0].clientX;
        const touchEndY = e.touches[0].clientY;

        const dx = touchEndX - touchStartRef.current.x;
        const dy = touchEndY - touchStartRef.current.y;

        // Require a minimum swipe distance
        if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;

        const v = velocityRef.current;

        // Horizontal swipe
        if (Math.abs(dx) > Math.abs(dy)) {
            if (dx > 0 && v.x !== -1) {
                nextVelocityRef.current = { x: 1, y: 0 }; // Right
            } else if (dx < 0 && v.x !== 1) {
                nextVelocityRef.current = { x: -1, y: 0 }; // Left
            }
        }
        // Vertical swipe
        else {
            if (dy > 0 && v.y !== -1) {
                nextVelocityRef.current = { x: 0, y: 1 }; // Down
            } else if (dy < 0 && v.y !== 1) {
                nextVelocityRef.current = { x: 0, y: -1 }; // Up
            }
        }

        touchStartRef.current = { x: touchEndX, y: touchEndY };
    };

    return (
        <div className="arcade-board">
            <div className="arcade-header">
                <div className="score">
                    Maçãs: {score} / {targetScore}
                </div>
                <button className="btn-secondary btn-sm" onClick={onLose}>Desistir</button>
            </div>

            <div className="canvas-wrapper">
                <canvas
                    ref={canvasRef}
                    width={TILE_COUNT_X * GRID_SIZE}
                    height={TILE_COUNT_Y * GRID_SIZE}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    style={{ display: isPlaying || gameOver || gameWon ? 'block' : 'none' }}
                />

                {!isPlaying && !gameOver && !gameWon && (
                    <div className="overlay-menu">
                        <h2>Classic Snake</h2>
                        <p>Faça {targetScore} pontos.</p>
                        <p className="mobile-tip">📱 Deslize os dedos na tela (swipe) para virar.</p>
                        <p className="desktop-tip">💻 Use as setas do teclado.</p>
                        <button className="btn-arcade-lg pulse" onClick={startGame}>
                            ▶ Iniciar
                        </button>
                    </div>
                )}

                {gameOver && (
                    <div className="overlay-menu error">
                        <h2>GAME OVER</h2>
                        <p>Você bateu e fez apenas {score} pontos.</p>
                        <p>O date vai ter que esperar.</p>
                        <button className="btn-arcade-lg" onClick={startGame}>
                            Tentar Novamente
                        </button>
                    </div>
                )}

                {gameWon && (
                    <div className="overlay-menu success">
                        <h2>VITÓRIA! 🎉</h2>
                        <p>Você atingiu os {targetScore} pontos!</p>
                        <p>Date confirmado com sucesso.</p>
                        <div className="spinner-wrap" style={{ marginTop: 20 }}>
                            <div className="spinner" />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
