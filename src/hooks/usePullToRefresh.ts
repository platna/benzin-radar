import React, { useState, useRef } from 'react';

export const PULL_THRESHOLD = 70;

interface UsePullToRefreshOptions {
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function usePullToRefresh({ isRefreshing, onRefresh }: UsePullToRefreshOptions) {
  const [pullOffset, setPullOffset] = useState(0);
  const touchStartY = useRef(0);
  const touchStartX = useRef(0);
  const isPullingRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0) {
      touchStartY.current = e.touches[0].clientY;
      touchStartX.current = e.touches[0].clientX;
      isPullingRef.current = true;
    } else {
      isPullingRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPullingRef.current || isRefreshing) return;
    if (window.scrollY > 0) {
      isPullingRef.current = false;
      setPullOffset(0);
      return;
    }

    const currentY = e.touches[0].clientY;
    const currentX = e.touches[0].clientX;
    const deltaY = currentY - touchStartY.current;
    const deltaX = Math.abs(currentX - touchStartX.current);

    if (deltaX > deltaY) {
      isPullingRef.current = false;
      setPullOffset(0);
      return;
    }

    if (deltaY > 0) {
      const damped = Math.min(100, Math.pow(deltaY, 0.85) * 2.2);
      setPullOffset(damped);
    } else {
      setPullOffset(0);
    }
  };

  const handleTouchEnd = () => {
    if (!isPullingRef.current) return;
    isPullingRef.current = false;

    if (pullOffset >= PULL_THRESHOLD && !isRefreshing) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(20);
        } catch {
          // Ignore
        }
      }
      onRefresh();
    }
    setPullOffset(0);
  };

  return {
    pullOffset,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  };
}
