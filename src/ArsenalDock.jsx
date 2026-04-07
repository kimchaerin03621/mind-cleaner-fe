import { useMemo } from 'react';
import './ArsenalDock.css'

export default function ArsenalDock({ planes = [], onClickFlyAll }) {
  const count = planes.length;

  // 컴포넌트 렌더링 시마다 Math.random()이 계속 실행되어 비행기들이 덜덜 떨리는 현상 방지
  // 배열 길이가 바뀔 때(추가되었을 때)만 랜덤 위치를 새로 고정 계산
  const memoizedStyles = useMemo(() => {
    return planes.slice(-12).map(() => ({
      left: `${Math.random() * 60 + 10}%`,
      top: `${Math.random() * 50 + 10}%`,
      transform: `rotate(${Math.random() * 120 - 60}deg) scale(${0.7 + Math.random() * 0.4})`
    }));
  }, [count]);

  // 사용자가 그려준 레이아웃(회색 테두리 박스 형태 + 아래 5개 식의 글씨)
  return (
    <div className="arsenal-dock-wrapper">
      <div className="arsenal-dock-container">
         <div className="arsenal-dock-inner">
           {/* 종이비행기 아이콘들을 랜덤 각도로 배치하여 바구니에 담긴 느낌 시뮬레이션 */}
           {planes.slice(-12).map((p, i) => (
             <svg 
               key={p.id}
               className="mock-plane-icon" 
               viewBox="0 0 24 24" 
               fill={p.color} 
               stroke="rgba(0,0,0,0.5)" 
               strokeWidth="1.5"
               style={{
                 ...memoizedStyles[i],
                 zIndex: i
               }}
             >
                {/* 간략한 종이비행기 패스 */}
                <path d="M22 2L11 13M22 2L15 22L11 13M11 13L2 9L22 2" />
             </svg>
           ))}
           {count === 0 && (
             <div className="empty-hint">접은 비행기를<br/>여기로 끌어오세요</div>
           )}
         </div>
      </div>
      <div className="arsenal-dock-count">
        {count}개
      </div>
      {count > 0 && (
        <button className="fly-all-button" onClick={onClickFlyAll}>
          전부 다 꺼내기
        </button>
      )}
    </div>
  )
}
