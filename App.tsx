import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Mic, MicOff, RefreshCcw, Trophy, ArrowRight, Hash, Volume2 } from 'lucide-react';
import Keypad from './components/Keypad';
import { GamePhase, GameState, Range } from './types';

// Speech Recognition Type Definition
interface IWindow extends Window {
  webkitSpeechRecognition: any;
  SpeechRecognition: any;
}

const App: React.FC = () => {
  // Game State
  const [gameState, setGameState] = useState<GameState>({
    phase: GamePhase.SETUP,
    targetNumber: null,
    currentRange: { min: 1, max: 100 }, // Default placeholder
    history: [],
  });

  // Input State
  const [inputValue, setInputValue] = useState<string>('');
  const [setupMax, setSetupMax] = useState<string>('');
  
  // UI State
  const [isListening, setIsListening] = useState(false);
  const [feedback, setFeedback] = useState<string>('');
  const [shake, setShake] = useState(false);

  // Refs
  const recognitionRef = useRef<any>(null);

  // --- Logic: Game Lifecycle ---

  const startGame = () => {
    const max = parseInt(setupMax, 10);
    if (isNaN(max) || max <= 1) {
      triggerShake();
      setFeedback('请输入大于 1 的正整数');
      return;
    }

    const target = Math.floor(Math.random() * max) + 1;

    setGameState({
      phase: GamePhase.PLAYING,
      targetNumber: target,
      currentRange: { min: 1, max: max },
      history: [],
    });
    setInputValue('');
    setFeedback('');
  };

  const handleGuess = () => {
    if (!inputValue) return;
    
    const guess = parseInt(inputValue, 10);
    const { targetNumber, currentRange } = gameState;

    if (isNaN(guess)) {
      setFeedback('请输入有效数字');
      triggerShake();
      return;
    }

    // Check bounds
    if (guess < currentRange.min || guess > currentRange.max) {
      setFeedback(`数字必须在 ${currentRange.min} 到 ${currentRange.max} 之间`);
      triggerShake();
      return;
    }

    if (targetNumber === null) return;

    // Logic: Compare
    if (guess === targetNumber) {
      setGameState(prev => ({ ...prev, phase: GamePhase.WON }));
    } else {
      let newRange = { ...currentRange };
      
      if (guess < targetNumber) {
        // Guess is smaller, so it becomes the new minimum
        // However, we want to start from guess + 1 logically, 
        // but the prompt example says: Range [1, 1000], guess 700 (too big) -> [1, 700].
        // Example 2: Guess 300 (too small) -> [300, 700]. 
        // So the new bound IS the guess itself (inclusive for visual simplicity, though logically exclusive).
        // Let's stick strictly to prompt rules:
        // Rule 1: Input < Target => Range becomes [Input, Max]
        // Rule 2: Input > Target => Range becomes [Min, Input]
        newRange.min = guess;
      } else {
        newRange.max = guess;
      }

      setGameState(prev => ({
        ...prev,
        currentRange: newRange,
        history: [...prev.history, guess]
      }));
      setInputValue('');
    }
  };

  const resetGame = () => {
    setGameState({
      phase: GamePhase.SETUP,
      targetNumber: null,
      currentRange: { min: 1, max: 100 },
      history: [],
    });
    setSetupMax('');
    setInputValue('');
    setFeedback('');
  };

  // --- Logic: Voice Input ---

  useEffect(() => {
    // Initialize Speech Recognition
    const { webkitSpeechRecognition, SpeechRecognition } = window as unknown as IWindow;
    const Recognition = SpeechRecognition || webkitSpeechRecognition;

    if (Recognition) {
      const recognition = new Recognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'zh-CN'; // Default to Mandarin, generally works for numbers in English too

      recognition.onstart = () => setIsListening(true);
      
      recognition.onend = () => setIsListening(false);
      
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        // Simple heuristic to extract numbers from string
        const numbers = transcript.match(/\d+/g);
        
        // Handle common Chinese number words if digits aren't returned immediately by browser
        // (Note: Modern browsers usually convert "一百" to "100" automatically in this context, 
        // but we take the raw string just in case).
        if (numbers) {
            const numStr = numbers.join('');
            if (gameState.phase === GamePhase.SETUP) {
                setSetupMax(prev => {
                    // Prevent crazy concatenation
                    return numStr.length > 6 ? numStr.substring(0, 6) : numStr;
                });
            } else if (gameState.phase === GamePhase.PLAYING) {
                setInputValue(numStr);
                // Optional: Auto-submit on voice? Better to let user confirm.
            }
        }
      };
      
      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [gameState.phase]);

  const toggleMic = () => {
    if (!recognitionRef.current) {
      setFeedback('您的浏览器不支持语音输入');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  // --- Helper: Visuals ---
  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleKeypadPress = (key: string) => {
    if (gameState.phase === GamePhase.SETUP) {
      if (setupMax.length < 6) setSetupMax(prev => prev + key);
    } else {
      if (inputValue.length < 6) setInputValue(prev => prev + key);
    }
  };

  const handleKeypadDelete = () => {
    if (gameState.phase === GamePhase.SETUP) {
      setSetupMax(prev => prev.slice(0, -1));
    } else {
      setInputValue(prev => prev.slice(0, -1));
    }
  };

  const handleKeypadSubmit = () => {
    if (gameState.phase === GamePhase.SETUP) {
      startGame();
    } else {
      handleGuess();
    }
  };

  // --- Render Components ---

  // 1. Setup Screen
  if (gameState.phase === GamePhase.SETUP) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="w-full max-w-md space-y-8 z-10">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-sm mb-4">
              <Hash className="text-indigo-600 w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">设定范围</h1>
            <p className="text-gray-500">请输入最大的随机整数</p>
          </div>

          <div className={`transition-transform ${shake ? 'translate-x-[-5px]' : ''} ${shake ? 'translate-x-[5px]' : ''}`}>
             <div className="relative mb-8">
                <input
                  type="text"
                  readOnly
                  value={setupMax}
                  placeholder="1000"
                  className="w-full text-center text-5xl font-bold bg-transparent border-none outline-none text-gray-900 placeholder-gray-200 py-4"
                />
                <div className="h-1 w-24 bg-indigo-600 mx-auto rounded-full mt-2"></div>
             </div>
             
             {feedback && <p className="text-red-500 text-center mb-4 text-sm font-medium animate-pulse">{feedback}</p>}

             <Keypad 
                onKeyPress={handleKeypadPress} 
                onDelete={handleKeypadDelete} 
                onSubmit={handleKeypadSubmit} 
             />
             
             <div className="mt-8 flex justify-center">
                <button 
                  onClick={toggleMic}
                  className={`p-4 rounded-full transition-all ${isListening ? 'bg-red-50 text-red-500 ring-2 ring-red-500' : 'bg-white text-gray-500 hover:text-indigo-600 shadow-sm'}`}
                >
                  {isListening ? <Mic className="animate-pulse" /> : <MicOff />}
                </button>
             </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Win Screen
  if (gameState.phase === GamePhase.WON) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-6 text-center">
         <div className="animate-bounce mb-8">
            <Trophy size={64} className="text-yellow-400" />
         </div>
         <h2 className="text-4xl font-bold mb-2">猜中了!</h2>
         <p className="text-gray-400 text-lg mb-8">答案就是 <span className="text-indigo-400 font-bold">{gameState.targetNumber}</span></p>
         
         <div className="p-4 bg-gray-800 rounded-2xl w-full max-w-xs mb-8">
            <div className="text-sm text-gray-400 mb-2 uppercase tracking-wider">总尝试次数</div>
            <div className="text-3xl font-bold">{gameState.history.length + 1}</div>
         </div>

         <button 
            onClick={resetGame}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-xl font-semibold transition-colors shadow-lg shadow-indigo-500/30"
         >
            <RefreshCcw size={20} />
            再玩一次
         </button>
      </div>
    );
  }

  // 3. Playing Screen
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header / Range Display */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 pb-0">
        <div className="w-full max-w-md space-y-6">
            
            {/* Range Indicator */}
            <div className="flex items-center justify-between text-gray-400 font-medium text-sm uppercase tracking-widest">
                <span>Min</span>
                <span>Max</span>
            </div>
            <div className="flex items-center justify-between text-3xl font-bold text-gray-300">
                <div className="transition-all duration-300 ease-out">{gameState.currentRange.min}</div>
                <div className="flex-1 h-px bg-gray-100 mx-4 relative">
                   {/* Progress bar visual could go here, but kept simple for minimalism */}
                </div>
                <div className="transition-all duration-300 ease-out">{gameState.currentRange.max}</div>
            </div>

            {/* Input Area */}
            <div className={`py-8 text-center relative ${shake ? 'animate-shake' : ''}`}>
                <input
                  type="text"
                  readOnly
                  value={inputValue}
                  placeholder="?"
                  className="w-full text-center text-6xl font-black bg-transparent border-none outline-none text-gray-900 placeholder-gray-100"
                />
                 {feedback ? (
                    <p className="text-indigo-500 text-sm font-medium mt-2 absolute w-full left-0 bottom-0 translate-y-full">{feedback}</p>
                 ) : (
                    <p className="text-gray-400 text-xs font-medium mt-2 absolute w-full left-0 bottom-0 translate-y-full flex justify-center items-center gap-1">
                      {isListening ? <span className="text-red-500 animate-pulse flex items-center gap-1"><Mic size={12}/> 正在聆听...</span> : "请输入数字"}
                    </p>
                 )}
            </div>
        </div>
      </div>

      {/* Controls Area */}
      <div className="bg-gray-50 rounded-t-[2.5rem] shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)] p-8 pt-10 mt-6">
        <div className="flex justify-center mb-6">
           <button 
              onClick={toggleMic}
              className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-medium transition-all duration-200 ${isListening ? 'bg-red-500 text-white shadow-md shadow-red-500/20' : 'bg-white text-gray-600 border border-gray-200 shadow-sm hover:bg-gray-100'}`}
           >
              {isListening ? <Volume2 size={16} className="animate-pulse" /> : <Mic size={16} />}
              {isListening ? "停止" : "语音输入"}
           </button>
        </div>

        <Keypad 
            onKeyPress={handleKeypadPress}
            onDelete={handleKeypadDelete}
            onSubmit={handleKeypadSubmit}
        />
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.3s cubic-bezier(.36,.07,.19,.97) both;
        }
      `}</style>
    </div>
  );
};

export default App;