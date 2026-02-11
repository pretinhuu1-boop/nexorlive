import React from 'react';
import { NexorState } from '../types';

interface NexorCoreProps {
  state: NexorState;
}

const NexorCore: React.FC<NexorCoreProps> = ({ state }) => {
  
  // Dynamic styles based on state
  const getCoreColor = () => {
    switch (state) {
      case NexorState.LISTENING: return 'border-green-400 shadow-[0_0_30px_#4ade80]';
      case NexorState.THINKING: return 'border-violet-500 shadow-[0_0_40px_#8b5cf6]';
      case NexorState.SPEAKING: return 'border-nexor-primary shadow-[0_0_50px_#00E5FF]';
      case NexorState.EXCITED: return 'border-pink-500 shadow-[0_0_50px_#ec4899]';
      case NexorState.DISCONNECTED: return 'border-gray-700 opacity-20';
      default: return 'border-nexor-primary shadow-[0_0_20px_#00E5FF]';
    }
  };

  const getInnerAnimation = () => {
    switch (state) {
      case NexorState.LISTENING: return 'animate-pulse-fast bg-green-900/50';
      case NexorState.THINKING: return 'animate-spin-slow bg-violet-900/50';
      case NexorState.SPEAKING: return 'animate-ping opacity-75 bg-cyan-500/30';
      default: return 'bg-nexor-primary/10';
    }
  };

  return (
    <div className="relative w-64 h-64 flex items-center justify-center animate-float">
      {/* Outer Rings */}
      <div className={`absolute inset-0 rounded-full border-2 border-dashed ${state === NexorState.THINKING ? 'animate-spin border-violet-500' : 'border-gray-800'} opacity-40 duration-700`}></div>
      <div className={`absolute inset-4 rounded-full border border-solid border-gray-700 opacity-30`}></div>
      
      {/* The Core */}
      <div 
        className={`relative w-40 h-40 rounded-full border-4 flex items-center justify-center transition-all duration-500 bg-black ${getCoreColor()}`}
      >
         {/* Inner geometric shape */}
         <div className={`w-20 h-20 rounded-md rotate-45 transition-all duration-300 ${getInnerAnimation()}`}></div>
         
         {/* Text Status Overlay */}
         <div className="absolute -bottom-16 text-center w-full">
            <span className="font-mono text-xs tracking-[0.2em] text-gray-400 uppercase">
              {state === NexorState.DISCONNECTED ? 'OFFLINE' : state}
            </span>
         </div>
      </div>

      {/* Holographic grid effect behind */}
      <div className="absolute -z-10 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-transparent opacity-50"></div>
    </div>
  );
};

export default NexorCore;