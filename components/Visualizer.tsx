import React, { useEffect, useRef } from 'react';

interface VisualizerProps {
  volume: number;
  active: boolean;
}

const Visualizer: React.FC<VisualizerProps> = ({ volume, active }) => {
  const bars = 20;
  
  return (
    <div className="flex items-end justify-center space-x-1 h-16 w-full opacity-80">
      {Array.from({ length: bars }).map((_, i) => {
        const height = active 
          ? Math.max(10, Math.min(100, volume * (0.5 + Math.random()))) 
          : 5;
        
        return (
          <div
            key={i}
            className="w-1.5 bg-nexor-primary transition-all duration-75 ease-out rounded-t-sm"
            style={{ 
              height: `${height}%`,
              opacity: active ? 0.8 : 0.2
            }}
          />
        );
      })}
    </div>
  );
};

export default Visualizer;