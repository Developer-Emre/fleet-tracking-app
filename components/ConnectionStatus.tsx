'use client';

import { useWebSocket } from '@/hooks/useWebSocket';

// Connection Status Component - Dokümanındaki pattern'e göre
export function ConnectionStatus() {
  const { isConnected } = useWebSocket();

  return (
    <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
      isConnected 
        ? 'bg-green-100 text-green-800' 
        : 'bg-red-100 text-red-800'
    }`}>
      <div className={`w-2 h-2 rounded-full ${
        isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
      }`}></div>
      <span className="font-medium">
        {isConnected ? 'Bağlı' : 'Bağlantı Yok'}
      </span>
    </div>
  );
}