import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Brain, Cpu, Sparkles } from "lucide-react";

interface OpeningAnimationProps {
  onComplete: () => void;
}

export default function OpeningAnimation({ onComplete }: OpeningAnimationProps) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    // Stage 1: Pulse particles
    const t1 = setTimeout(() => setStage(1), 800);
    // Stage 2: Glow text
    const t2 = setTimeout(() => setStage(2), 1700);
    // Stage 3: Scale down & exit
    const t3 = setTimeout(() => {
      setStage(3);
      const t4 = setTimeout(() => {
        onComplete();
      }, 700);
      return () => clearTimeout(t4);
    }, 2800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 overflow-hidden">
      {/* Dynamic ambient particles */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.15)_0%,transparent_70%)] pointer-events-none animate-pulse" />
      
      <div className="relative flex flex-col items-center">
        {/* Animated Cyber Brain ring */}
        <div className="relative w-32 h-32 flex items-center justify-center mb-8">
          <svg className="absolute inset-0 w-full h-full animate-spin-slow" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="44"
              stroke="rgba(59, 130, 246, 0.15)"
              strokeWidth="2"
              fill="none"
            />
            <circle
              cx="50"
              cy="50"
              r="44"
              stroke="url(#blueGrad)"
              strokeWidth="3"
              strokeDasharray="60 120"
              fill="none"
            />
            <defs>
              <linearGradient id="blueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#eab308" />
              </linearGradient>
            </defs>
          </svg>

          <motion.div
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, type: "spring" }}
            className="text-blue-500 bg-slate-900/80 p-5 rounded-full border border-blue-500/20 backdrop-blur-md shadow-[0_0_30px_rgba(59,130,246,0.3)]"
          >
            <Brain className="w-12 h-12 text-blue-400 stroke-[1.5]" />
          </motion.div>

          {/* Floating light points */}
          <div className="absolute top-2 right-2 animate-bounce">
            <Sparkles className="w-5 h-5 text-yellow-500" />
          </div>
          <div className="absolute bottom-2 left-2 animate-pulse">
            <Cpu className="w-5 h-5 text-blue-400" />
          </div>
        </div>

        {/* Text presentation sequence */}
        <AnimatePresence>
          {stage >= 1 && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="text-center"
            >
              <motion.h1 
                className="text-5xl md:text-6xl font-extrabold tracking-wider bg-gradient-to-r from-blue-400 via-sky-300 to-yellow-200 bg-clip-text text-transparent"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                HIRE<span className="text-yellow-400 font-black">IQ</span>
              </motion.h1>

              {stage >= 2 && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4 }}
                  className="mt-3 text-sm md:text-base text-gray-400 font-medium tracking-widest font-mono"
                >
                  INTELLIGENCE MEETS OPPORTUNITY
                </motion.p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Cybernetic code elements at bottom */}
      <div className="absolute bottom-8 left-0 right-0 text-center z-10">
        <p className="text-[10px] text-gray-500 font-mono tracking-[0.3em]">
          INITIALIZING HIREIQ MASTER ENGINE v2.5
        </p>
      </div>
    </div>
  );
}
