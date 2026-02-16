import { createContext, useContext, useState, useCallback } from 'react';
import { wsManager } from '../services/websocket';

const RealtimeContext = createContext(null);

export const useRealtime = () => {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used within RealtimeProvider');
  }
  return context;
};

export const RealtimeProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [currentBoard, setCurrentBoard] = useState(null);

  const joinBoard = useCallback((boardId) => {
    if (currentBoard !== boardId) {
      // Disconnect from current board
      if (currentBoard) {
        wsManager.disconnect();
      }

      // Connect to new board
      setCurrentBoard(boardId);
      wsManager.connect(boardId);
      setIsConnected(true);
    }
  }, [currentBoard]);

  const leaveBoard = useCallback(() => {
    if (currentBoard) {
      wsManager.disconnect();
      setCurrentBoard(null);
      setIsConnected(false);
    }
  }, [currentBoard]);

  const subscribe = useCallback((event, callback) => {
    wsManager.on(event, callback);
    return () => wsManager.off(event, callback);
  }, []);

  const emit = useCallback((data) => {
    wsManager.send(data);
  }, []);

  const value = {
    isConnected,
    currentBoard,
    joinBoard,
    leaveBoard,
    subscribe,
    emit,
  };

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
};
