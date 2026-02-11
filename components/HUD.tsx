import React, { useState, useEffect } from 'react';
import { LogEntry, SystemStats } from '../types';

interface HUDProps {
  logs: LogEntry[];
}

const HUD: React.FC<HUDProps> = ({ logs }) => {
  const [stats, setStats] = useState<SystemStats>({
    cpu: 12,
    ram: 45,
    network: 24,
    fps: 60
  });

  // Simulation effect for stats
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(prev => ({
        cpu: Math.min(100, Math.max(5, prev.cpu + (Math.random() * 10 - 5))),
        ram: Math.min(100, Math.max(20, prev.ram + (Math.random() * 4 - 2))),
        network: Math.min(500, Math.max(0, prev.network + (Math.random() * 50 - 25))),
        fps: 59 + Math.random() * 2
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-full justify-between pointer-events-none p-6">
      {/* Top Bar Stats */}
      <div className="flex justify-between w-full font-mono text-xs text-nexor-primary/70 tracking-widest">
        <div className="flex gap-6">
           <div className="flex flex-col">
             <span className="text-gray-500">CPU_LOAD</span>
             <span className="text-lg">{stats.cpu.toFixed(1)}%</span>
           </div>
           <div className="flex flex-col">
             <span className="text-gray-500">MEM_ALLOC</span>
             <span className="text-lg">{stats.ram.toFixed(1)}%</span>
           </div>
        </div>
        <div className="flex gap-6 text-right">
           <div className="flex flex-col">
             <span className="text-gray-500">NET_IO</span>
             <span className="text-lg">{Math.floor(stats.network)} Mb/s</span>
           </div>
           <div className="flex flex-col">
             <span className="text-gray-500">RENDER</span>
             <span className="text-lg">{stats.fps.toFixed(0)} FPS</span>
           </div>
        </div>
      </div>

      {/* Log Console */}
      <div className="w-80 h-48 overflow-hidden flex flex-col justify-end">
        <div className="border-l-2 border-nexor-primary/30 pl-3 bg-gradient-to-r from-nexor-base/80 to-transparent">
          <h3 className="font-mono text-xs text-gray-500 mb-2 border-b border-gray-800 pb-1">SYSTEM_LOGS :: STREAM_8765</h3>
          <div className="flex flex-col-reverse gap-1 max-h-40 overflow-hidden font-mono text-[10px]">
             {logs.slice(0, 8).map(log => (
               <div key={log.id} className="opacity-80 hover:opacity-100 transition-opacity">
                 <span className="text-gray-600">[{log.timestamp}]</span>
                 <span className={`ml-2 font-bold ${
                   log.source === 'NEXOR' ? 'text-nexor-primary' : 
                   log.source === 'USER' ? 'text-green-400' : 'text-gray-400'
                 }`}>
                   {log.source}
                 </span>
                 <span className="ml-2 text-gray-300">:: {log.message}</span>
               </div>
             ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HUD;