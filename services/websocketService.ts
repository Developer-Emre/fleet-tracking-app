'use client';

import { io, Socket } from 'socket.io-client';

// Event handler type
type EventHandler = (...args: unknown[]) => void;

// User type for role-based rooms
interface User {
  user_id: string;
  role: 'admin' | 'driver' | 'guide';
  vehicle_id?: string;
}

// WebSocket Service Class - Backend dokümanına göre
class WebSocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private onConnectionChange?: (status: boolean) => void;
  private eventHandlers: Map<string, Set<EventHandler>> = new Map();

  /**
   * WebSocket bağlantısını başlat - Backend auth pattern'e göre
   * @param token - JWT authentication token
   * @param serverUrl - WebSocket server URL (default: localhost:5000)
   */
  connect(token: string, serverUrl: string = 'http://localhost:5000') {
    if (this.isConnected) {
      console.warn('WebSocket already connected');
      return;
    }

    this.token = token;
    
    this.socket = io(serverUrl, {
      auth: {
        token: token  // Backend expects auth.token
      },
      path: '/socket.io/',
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: this.maxReconnectAttempts,
      timeout: 10000,
      pingTimeout: 60000,
      pingInterval: 25000
    });

    this.setupEventListeners();
    this.setupReconnectionLogic();
  }

  /**
   * Temel event listener'ları kur - Backend pattern'e göre
   */
  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ WebSocket Connected');
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.onConnectionChange?.(true);
    });

    // Backend'den gelen connection confirmation
    this.socket.on('connection:confirmed', (data) => {
      console.log('📡 Connection confirmed by backend:', data);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ WebSocket Disconnected:', reason);
      this.isConnected = false;
      this.onConnectionChange?.(false);
    });

    this.socket.on('connect_error', (error) => {
      console.error('🔥 WebSocket Connection Error:', error);
      this.reconnectAttempts++;
    });

    // Backend subscription confirmations
    this.socket.on('subscription:confirmed', (data) => {
      console.log(`✅ Subscription confirmed: ${data.type}:${data.id}`);
    });

    this.socket.on('subscription:error', (error) => {
      console.error('🚫 Subscription Error:', error);
    });
  }

  /**
   * Reconnection logic
   */
  private setupReconnectionLogic() {
    if (!this.socket) return;

    this.socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') {
        // Server tarafından disconnect edildi, manuel reconnect gerekli
        setTimeout(() => {
          if (!this.isConnected && this.reconnectAttempts < this.maxReconnectAttempts) {
            console.log(`Reconnecting... (${this.reconnectAttempts + 1}/${this.maxReconnectAttempts})`);
            this.socket?.connect();
          }
        }, 2000 * this.reconnectAttempts);
      }
    });
  }

  /**
   * Connection status callback
   * @param callback - Connection status değiştiğinde çağrılacak fonksiyon
   */
  setConnectionChangeCallback(callback: (status: boolean) => void) {
    this.onConnectionChange = callback;
  }

  /**
   * Backend subscription pattern'e göre room'lara katıl
   */
  subscribeToVehicle(vehicleId: string) {
    if (this.socket && this.isConnected) {
      this.socket.emit('subscribe:vehicle', vehicleId);
      console.log(`📍 Subscribed to vehicle: ${vehicleId}`);
    }
  }

  subscribeToOperation(operationId: string) {
    if (this.socket && this.isConnected) {
      this.socket.emit('subscribe:operation', operationId);
      console.log(`📋 Subscribed to operation: ${operationId}`);
    }
  }

  unsubscribeFromVehicle(vehicleId: string) {
    if (this.socket) {
      this.socket.emit('unsubscribe:vehicle', vehicleId);
      console.log(`📤 Unsubscribed from vehicle: ${vehicleId}`);
    }
  }

  unsubscribeFromOperation(operationId: string) {
    if (this.socket) {
      this.socket.emit('unsubscribe:operation', operationId);
      console.log(`📤 Unsubscribed from operation: ${operationId}`);
    }
  }

  /**
   * Event listener ekle
   * @param event - Event adı
   * @param callback - Callback fonksiyonu
   */
  on(event: string, callback: EventHandler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    
    const handlers = this.eventHandlers.get(event)!;
    handlers.add(callback);

    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  /**
   * Event listener kaldır
   * @param event - Event adı
   * @param callback - Callback fonksiyonu (opsiyonel)
   */
  off(event: string, callback?: EventHandler) {
    if (callback) {
      const handlers = this.eventHandlers.get(event);
      if (handlers) {
        handlers.delete(callback);
        if (handlers.size === 0) {
          this.eventHandlers.delete(event);
        }
      }
      
      if (this.socket) {
        this.socket.off(event, callback);
      }
    } else {
      // Remove all handlers for this event
      this.eventHandlers.delete(event);
      if (this.socket) {
        this.socket.off(event);
      }
    }
  }

  /**
   * Event emit et
   * @param event - Event adı
   * @param data - Gönderilecek data
   */
  emit(event: string, data?: unknown) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    } else {
      console.warn('WebSocket not connected, cannot emit event:', event);
    }
  }

  /**
   * Bağlantıyı kapat
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.eventHandlers.clear();
    }
  }

  /**
   * Bağlantı durumunu kontrol et
   * @returns Bağlı mı değil mi
   */
  isSocketConnected(): boolean {
    return this.isConnected && this.socket?.connected === true;
  }

  /**
   * Socket instance'ını döndür (debugging için)
   */
  getSocket(): Socket | null {
    return this.socket;
  }

  /**
   * Backend auto-join pattern - role:admin, user:userId şeklinde otomatik join
   * Bu metodun çağrılmasına gerek yok, backend otomatik olarak role-based room'lara ekliyor
   */
  joinRoleBasedRooms(user: User) {
    // Backend otomatik olarak şu room'lara ekliyor:
    // - role:${user.role}  (role:admin, role:driver, role:guide) 
    // - user:${user.id}    (user:670abc123def456789)
    console.log(`🏠 User ${user.user_id} auto-joined role-based rooms by backend`);
  }
}

const websocketService = new WebSocketService();
export default websocketService;