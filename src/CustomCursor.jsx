import { useEffect, useRef } from 'react';
import { Hand } from 'lucide-react';

export default function CustomCursor() {
  const cursorRef = useRef(null);

  useEffect(() => {
    const handleHandMove = (e) => {
      if (!cursorRef.current) return;
      const { x, y, isGrabbing } = e.detail;
      
      // 커서를 가운데 정렬하기 위해 아이콘 크기의 절반만큼 이동 보정
      cursorRef.current.style.transform = `translate(${x - 24}px, ${y - 24}px) scale(${isGrabbing ? 0.8 : 1})`;
      cursorRef.current.style.opacity = '1';
      
      // 그랩 상태에 따른 색상이나 효과 변경
      if (isGrabbing) {
        cursorRef.current.style.color = '#ef4444'; // 빨간색
      } else {
        cursorRef.current.style.color = '#3b82f6'; // 파란색
      }
    };

    window.addEventListener('hand-move', handleHandMove);
    return () => window.removeEventListener('hand-move', handleHandMove);
  }, []);

  return (
    <div
      ref={cursorRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '48px',
        height: '48px',
        pointerEvents: 'none', // 커서가 클릭을 가로채지 않도록
        zIndex: 9999,
        transition: 'transform 0.05s linear, color 0.2s ease',
        willChange: 'transform',
        opacity: 0, // 손이 인식되기 전까지는 숨김
        color: '#3b82f6',
        filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))',
      }}
    >
      <Hand size={48} strokeWidth={1.5} />
    </div>
  );
}
