import { useMemo } from 'react';
import './WeatherOverlay.css';

export default function WeatherOverlay({ weather }) {
  const drops = useMemo(() => {
    if (weather === '비' || weather === '눈') {
      return Array.from({ length: 100 }).map((_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        animationDelay: `${Math.random() * 2}s`,
        animationDuration: weather === '비' ? `${Math.random() * 0.3 + 0.3}s` : `${Math.random() * 4 + 3}s`,
        opacity: Math.random() * 0.5 + 0.3,
        size: weather === '눈' ? `${Math.random() * 5 + 3}px` : '1px' 
      }));
    }
    return [];
  }, [weather]);

  return (
    <div className={`weather-overlay ${weather === '흐림' || weather === '비' || weather === '눈' ? 'darken' : ''}`}>
      {weather === '비' && drops.map(drop => (
        <div 
          key={drop.id} 
          className="rain-drop" 
          style={{
            left: drop.left, 
            animationDelay: drop.animationDelay, 
            animationDuration: drop.animationDuration,
            opacity: drop.opacity
          }} 
        />
      ))}
      {weather === '눈' && drops.map(drop => (
        <div 
          key={drop.id} 
          className="snow-flake" 
          style={{
            left: drop.left, 
            animationDelay: drop.animationDelay, 
            animationDuration: drop.animationDuration,
            opacity: drop.opacity,
            width: drop.size,
            height: drop.size
          }} 
        />
      ))}
    </div>
  );
}
