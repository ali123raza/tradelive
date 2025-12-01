import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';

interface PriceData {
  [asset: string]: number;
}

interface PriceHistory {
  [asset: string]: number[];
}

interface WebSocketContextType {
  prices: PriceData;
  priceHistory: PriceHistory;
  connected: boolean;
}

const WebSocketContext = createContext<WebSocketContextType>({ prices: {}, priceHistory: {}, connected: false });

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [prices, setPrices] = useState<PriceData>({});
  const [priceHistory, setPriceHistory] = useState<PriceHistory>({});
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const newSocket = io({
      transports: ['polling', 'websocket'],
      path: '/socket.io/',
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      upgrade: true,
    });

    newSocket.on('connect', () => {
      console.log('WebSocket connected');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      setConnected(false);
    });

    newSocket.on('prices', (priceData: PriceData) => {
      console.log('Received prices update:', priceData);
      setPrices(priceData);
    });

    newSocket.on('price-history', (history: PriceHistory) => {
      console.log('Received price history:', history);
      setPriceHistory(history);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  return (
    <WebSocketContext.Provider value={{ prices, priceHistory, connected }}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  return useContext(WebSocketContext);
}
