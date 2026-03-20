import React, { useState, useCallback, useEffect } from 'react';
import { Play, Pause, RotateCcw, FastForward } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const SPEED_OPTIONS = [
  { label: '1X', delay: 1200, rate: 1 },
  { label: '1.5X', delay: 600, rate: 1.25 },
  { label: '2X', delay: 0, rate: 1.5 },
  { label: '0.5X', delay: 2000, rate: 0.8 }
];

function App() {
  const [drawnNumbers, setDrawnNumbers] = useState<number[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);

  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const isPlayingRef = React.useRef(false);
  const drawnNumbersRef = React.useRef<number[]>([]);
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentSpeedRef = React.useRef(SPEED_OPTIONS[0]);

  // Đồng bộ ref với state
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    drawnNumbersRef.current = drawnNumbers;
  }, [drawnNumbers]);

  useEffect(() => {
    currentSpeedRef.current = SPEED_OPTIONS[speedIndex];
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEED_OPTIONS[speedIndex].rate;
    }
  }, [speedIndex]);

  // Clean up khi unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.onended = null;
        audioRef.current = null;
      }
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const lineSequence = [
    'line1.png', 'line2.png', 'line3.png', 'line4.png',
    'line1.png', 'line2.png', 'line3.png', 'line4.png',
    'line1.png', 'line2.png', 'line3.png', 'line4.png',
    'line1.png', 'line2.png', 'line3.png', 'line4.png'
  ];

  const playNextNumber = useCallback(() => {
    // 1. Dừng mọi audio và timer đang chạy
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current = null;
    }
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    // 2. Kiểm tra giới hạn
    if (drawnNumbersRef.current.length >= 90) {
      alert("Đã sổ hết 90 số!");
      setIsPlaying(false);
      setIsSpinning(false);
      return;
    }

    // 3. Chọn số tiếp theo (dùng Ref để lấy data mới nhất)
    let nextNum: number;
    const currentList = drawnNumbersRef.current;
    do {
      nextNum = Math.floor(Math.random() * 90) + 1;
    } while (currentList.includes(nextNum));

    // 4. Tạo và phát audio
    const audio = new Audio(`audio/raoloto${nextNum}.webm`);
    audio.defaultPlaybackRate = currentSpeedRef.current.rate;
    audio.playbackRate = currentSpeedRef.current.rate;
    audioRef.current = audio;

    audio.onplay = () => {
      audio.playbackRate = currentSpeedRef.current.rate;
      setIsSpinning(true);
    };

    audio.onended = () => {
      audioRef.current = null;
      setIsSpinning(false);

      // Hiện số ngay khi hết nhạc
      setDrawnNumbers(prev => [nextNum, ...prev]);

      // Nếu đang Auto, đợi rồi tiếp tục
      if (isPlayingRef.current) {
        timeoutRef.current = setTimeout(() => {
          timeoutRef.current = null;
          if (isPlayingRef.current) playNextNumber();
        }, currentSpeedRef.current.delay);
      }
    };

    audio.play().catch(err => {
      console.error("Audio play failed:", err);
      setIsPlaying(false);
      setIsSpinning(false);
    });
  }, []); // Không phụ thuộc state nào nhờ dùng Ref

  useEffect(() => {
    if (isPlaying) {
      const currentAudio = audioRef.current;
      const isTimerPending = timeoutRef.current !== null;

      if (!currentAudio && !isTimerPending) {
        // Chỉ gọi mới nếu không có nhạc đang chơi và không có lịch hẹn tiếp theo
        playNextNumber();
      } else if (currentAudio && currentAudio.paused) {
        currentAudio.play().catch(() => { });
        setIsSpinning(true);
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.playbackRate = currentSpeedRef.current.rate; // Đảm bảo rate không mất khi pause
        setIsSpinning(false);
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    }
  }, [isPlaying, playNextNumber]);

  const handleTogglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleResetClick = () => {
    setShowResetModal(true);
  };

  const handleSpeedToggle = () => {
    setSpeedIndex((prev) => (prev + 1) % SPEED_OPTIONS.length);
  };

  const confirmReset = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    window.location.reload();
  };

  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-white text-black overflow-hidden"
      style={{
        backgroundImage: 'url("pattern.png")',
        backgroundRepeat: 'repeat',
        backgroundSize: 'auto'
      }}
    >
      {/* Top Border */}
      <div className="absolute top-0 left-0 w-full h-[6.25vw] z-10 flex">
        {lineSequence.map((src, i) => (
          <div key={`top-${i}`} className="flex-1 aspect-square">
            <img src={src} className="w-full h-full object-cover" alt="" />
          </div>
        ))}
      </div>

      {/* Bottom Border */}
      <div className="absolute bottom-0 left-0 w-full h-[6.25vw] z-10 flex">
        {lineSequence.map((src, i) => (
          <div key={`bottom-${i}`} className="flex-1 aspect-square">
            <img src={src} className="w-full h-full object-cover" alt="" />
          </div>
        ))}
      </div>

      {/* Content Container */}
      <div className="relative z-0 flex flex-col items-center justify-center gap-12 p-8 pt-24 pb-24 w-full max-w-5xl text-center">

        {/* Animated Globe with Balls */}
        <div className="relative">
          <motion.div
            animate={isSpinning ? {
              rotate: [0, 360],
              scale: [1, 1.05, 1],
              backgroundColor: "#ffffff",
              borderColor: "#1d327d"
            } : {
              scale: 1,
              backgroundColor: "#1d327d",
              borderColor: "rgba(255, 255, 255, 0.2)"
            }}
            transition={isSpinning ? {
              rotate: { repeat: Infinity, duration: 2, ease: "linear" },
              scale: { repeat: Infinity, duration: 1 },
              backgroundColor: { duration: 0.5 },
              borderColor: { duration: 0.5 }
            } : { duration: 0.5 }}
            className="w-48 h-48 md:w-64 md:h-64 rounded-full flex items-center justify-center shadow-2xl border-4 overflow-hidden relative flex-shrink-0"
          >
            {/* Background Texture for the inner globe */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_white_0%,_transparent_70%)]" />

            {/* "Floating Balls" inside the globe - SHOWN when spinning */}
            <AnimatePresence>
              {isSpinning && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-wrap items-center justify-center gap-2 p-6 opacity-80 font-sans"
                >
                  {[...Array(15)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{
                        x: [0, Math.random() * 40 - 20, 0],
                        y: [0, Math.random() * 40 - 20, 0],
                        rotate: [0, 360]
                      }}
                      transition={{ repeat: Infinity, duration: 0.5 + Math.random() }}
                      className="w-7 h-7 md:w-9 md:h-9 rounded-full border-[4px] border-[#1d327d] bg-white shadow-inner flex items-center justify-center overflow-hidden"
                    >
                      <span className="text-[10px] md:text-xs font-bold text-[#1d327d] select-none">
                        {Math.floor(Math.random() * 90) + 1}
                      </span>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Logo Text Overlay - HIDDEN when spinning */}
            <AnimatePresence>
              {!isSpinning && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.2 }}
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center p-4"
                >
                  <h1 className="text-white text-4xl md:text-6xl font-black tracking-tight leading-none mb-1">
                    LÔ TÔ
                  </h1>
                  <h2 className="text-white text-2xl md:text-4xl font-black tracking-[0.2em] leading-none uppercase">
                    THEKAS
                  </h2>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-center gap-6">
          {!isPlaying ? (
            <TicketButton
              onClick={handleTogglePlay}
              color="bg-[#008ba3]"
              icon={<Play fill="currentColor" size={24} />}
              label="Play"
            />
          ) : (
            <TicketButton
              onClick={handleTogglePlay}
              color="bg-[#273577]"
              icon={<Pause fill="currentColor" size={24} />}
              label="Pause"
            />
          )}
          <TicketButton
            onClick={handleSpeedToggle}
            color="bg-[#ab47bc]"
            icon={<FastForward fill="currentColor" size={24} />}
            label={`SPEED ${SPEED_OPTIONS[speedIndex].label}`}
          />
          <TicketButton
            onClick={handleResetClick}
            color="bg-[#9fa8da]"
            icon={<RotateCcw size={24} />}
            label="Reset"
          />
        </div>

        {/* History Numbers Row */}
        <div className="flex flex-wrap justify-center gap-4 py-8 min-h-[120px] w-full px-4 overflow-x-auto no-scrollbar font-sans">
          <AnimatePresence>
            {drawnNumbers.map((num, i) => (
              <motion.div
                key={`${num}-${drawnNumbers.length - i}`}
                initial={{ scale: 0, opacity: 0, x: -20 }}
                animate={{ scale: 1, opacity: 1, x: 0 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="w-14 h-14 md:w-16 md:h-16 rounded-full border-[6px] border-[#1d327d] flex items-center justify-center bg-white shadow-[0_10px_20px_rgba(0,0,0,0.15)] flex-shrink-0"
              >
                <span className="text-2xl md:text-3xl font-bold text-[#1d327d]">
                  {num < 10 ? `0${num}` : num}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

      </div>

      {/* Simple & Thin Reset Modal */}
      <AnimatePresence>
        {showResetModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetModal(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-[320px] rounded-2xl shadow-xl border border-[#1d327d]/20 p-8 flex flex-col gap-6"
            >
              <p className="text-[#1d327d] text-lg font-bold text-center leading-snug">
                Bạn muốn chơi lại từ đầu?
              </p>

              <div className="flex flex-nowrap gap-3">
                <button
                  onClick={() => setShowResetModal(false)}
                  className="flex-1 bg-slate-100 text-[#1d327d] py-3 rounded-xl font-bold text-base uppercase tracking-wider hover:bg-slate-200 active:scale-[0.98] transition-all"
                >
                  Hủy bỏ
                </button>
                <button
                  onClick={confirmReset}
                  className="flex-1 bg-[#1d327d] text-white py-3 rounded-xl font-bold text-base uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all"
                >
                  Đồng ý
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  )
}

function TicketButton({ color, icon, label, onClick }: { color: string, icon: React.ReactNode, label: string, onClick?: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`${color} relative px-10 py-4 text-white flex items-center gap-3 font-bold text-xl md:text-2xl shadow-xl ticket-shape transition-all cursor-pointer hover:brightness-110`}
    >
      {icon}
      <span className="uppercase tracking-widest italic">{label}</span>
    </motion.button>
  )
}

export default App;
