class WebSocketManager {
  constructor() {
    this.ws = null;
    this.listeners = {};
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
    this.shouldReconnect = true;  // Flag to control reconnection
  }

  connect(boardId) {
    const token = localStorage.getItem('access_token');
    if (!token) {
      console.error('No auth token found');
      return;
    }

    const wsUrl = `${import.meta.env.VITE_WS_URL}/boards/${boardId}/?token=${token}`;
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    this.ws.onclose = () => {
      console.log('WebSocket disconnected');
      this.reconnect(boardId);
    };
  }

  disconnect() {
    // Stop reconnection attempts
    this.shouldReconnect = false;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  connect(boardId) {
    const token = localStorage.getItem('access_token');
    if (!token) {
      console.error('No auth token found');
      return;
    }

    // Reset reconnection flag when manually connecting
    this.shouldReconnect = true;

    const wsUrl = `${import.meta.env.VITE_WS_URL}/boards/${boardId}/?token=${token}`;
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    this.ws.onclose = () => {
      console.log('WebSocket disconnected');
      this.reconnect(boardId);
    };
  }

  reconnect(boardId) {
    // Check if we should reconnect
    if (!this.shouldReconnect) {
      console.log('Reconnection disabled');
      return;
    }

    // Check if token exists before reconnecting
    const token = localStorage.getItem('access_token');
    if (!token) {
      console.log('No auth token, skipping reconnection');
      return;
    }

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`);
      setTimeout(() => {
        this.connect(boardId);
      }, this.reconnectDelay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  handleMessage(data) {
    // Handle different event types
    const eventType = data.event_type || data.type;

    if (this.listeners[eventType]) {
      this.listeners[eventType].forEach((callback) => callback(data));
    }

    // Global listener for all events
    if (this.listeners['*']) {
      this.listeners['*'].forEach((callback) => callback(data));
    }
  }

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter((cb) => cb !== callback);
    }
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.error('WebSocket is not connected');
    }
  }
}

// Export singleton instance
export const wsManager = new WebSocketManager();

// Export hook for React
export const useWebSocket = (boardId) => {
  const connect = () => {
    wsManager.connect(boardId);
  };

  const disconnect = () => {
    wsManager.disconnect();
  };

  const on = (event, callback) => {
    wsManager.on(event, callback);
  };

  const off = (event, callback) => {
    wsManager.off(event, callback);
  };

  const send = (data) => {
    wsManager.send(data);
  };

  return {
    connect,
    disconnect,
    on,
    off,
    send,
  };
};

export default wsManager;
