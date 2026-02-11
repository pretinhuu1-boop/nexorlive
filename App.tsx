import React from 'react';
import { useNexorLive } from './hooks/useNexorLive';
import NexorCore from './components/NexorCore';
import HUD from './components/HUD';
import Visualizer from './components/Visualizer';
import { NexorState } from './types';

const App: React.FC = () => {
  const { isConnected, nexorState, connect, disconnect, logs, volume } = useNexorLive();

  const handleToggle = () => {
    if (isConnected) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className="relative w-full h-screen bg-black text-white overflow-hidden font-sans selection:bg-nexor-primary selection:text-black">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-black to-black z-0"></div>
      <div className="scanline z-10"></div>
      <div className="flicker absolute inset-0 bg-transparent pointer-events-none z-20 mix-blend-overlay"></div>

      {/* Main Container */}
      <div className="relative z-30 w-full h-full flex flex-col">
        
        {/* Header */}
        <header className="flex justify-between items-center p-6 border-b border-white/5 bg-black/40 backdrop-blur-sm">
          <div className="flex items-center gap-3">
             <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500'}`}></div>
             <h1 className="font-mono text-xl tracking-widest text-nexor-primary font-bold">NEXOR<span className="font-light text-white opacity-50">.SYS</span></h1>
          </div>
          <button 
            onClick={handleToggle}
            className={`px-6 py-2 font-mono text-xs tracking-widest border border-current rounded hover:bg-white/10 transition-colors uppercase ${
              isConnected ? 'text-red-400 border-red-500' : 'text-nexor-primary border-nexor-primary'
            }`}
          >
            {isConnected ? 'Terminate Link' : 'Initialize Link'}
          </button>
        </header>

        {/* Center Stage */}
        <main className="flex-1 flex items-center justify-center relative">
          
          {/* HUD Layer - Absolute Positioned */}
          <div className="absolute inset-0 w-full h-full">
            <HUD logs={logs} />
          </div>

          {/* Avatar Layer */}
          <div className="z-40 scale-125">
             <NexorCore state={nexorState} />
          </div>

        </main>

        {/* Footer / Visualizer */}
        <footer className="p-6 border-t border-white/5 bg-black/40 backdrop-blur-sm relative z-40">
           <div className="flex items-center justify-between gap-4">
              <div className="w-1/3 text-xs font-mono text-gray-500">
                AUDIO_INPUT_GAIN :: {(volume).toFixed(1)} dB
              </div>
              <div className="flex-1 flex justify-center">
                 <Visualizer volume={volume} active={nexorState !== NexorState.DISCONNECTED && nexorState !== NexorState.IDLE} />
              </div>
              <div className="w-1/3 text-right text-xs font-mono text-gray-500">
                LATENCY :: {isConnected ? '24ms' : '--'}
              </div>
           </div>
        </footer>
      </div>

      {/* Grid Overlay */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none z-50"></div>
    </div>
  );
};

export default App;