# Fleet Tracking System

A modern, real-time fleet tracking application built with Next.js 15, TypeScript, and Google Maps integration. Features live vehicle tracking, passenger management, and operation coordination with WebSocket support.

## 📷 Screenshots

### Real-time Vehicle Tracking
![Real-time Fleet Tracking](./images/realtime-tracking.png)
*Live vehicle movement with WebSocket updates on Google Maps*

## 🚀 Features

- **Real-time Vehicle Tracking** - Live GPS location updates via WebSocket
- **Interactive Google Maps** - Advanced route visualization with speed-based coloring
- **Operation Management** - Create, monitor, and track fleet operations
- **Passenger Management** - Handle passenger check-ins and route planning
- **Vehicle Fleet Management** - Comprehensive vehicle database with location data
- **Live Dashboard** - Real-time monitoring and status updates
- **Responsive Design** - Mobile-friendly interface with modern UI

## 🛠️ Tech Stack

- **Frontend**: Next.js 15.5.3, TypeScript, Tailwind CSS
- **Maps**: Google Maps JavaScript API with custom overlays
- **Real-time**: WebSocket integration for live updates
- **Authentication**: JWT-based auth system
- **State Management**: React Hooks and Context API
- **UI Components**: Custom components with Lucide icons

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- Google Maps API Key
- Backend API server (Node.js/Express with MongoDB)

## ⚡ Quick Start

### 1. Clone the repository
```bash
git clone <repository-url>
cd fleet-tracking-app
```

### 2. Install dependencies
```bash
npm install
# or
yarn install
```

### 3. Environment Setup
Create `.env.local` file in the root directory:

```env
# Backend API Configuration
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000

# WebSocket Configuration
NEXT_PUBLIC_WS_URL=http://localhost:5000

# Google Maps API Configuration
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### 4. Google Maps Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable **Maps JavaScript API**
4. Create an API key
5. Add the API key to your `.env.local` file

### 5. Start Development Server
```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🏗️ Project Structure

```
├── app/                     # Next.js 13+ App Router
│   ├── auth/               # Authentication pages
│   ├── operations/         # Fleet operations management
│   ├── vehicles/           # Vehicle management
│   ├── passengers/         # Passenger management
│   └── layout.tsx          # Root layout
├── components/             # Reusable UI components
│   ├── forms/              # Form components
│   ├── layout/             # Layout components
│   ├── maps/               # Google Maps integration
│   └── ui/                 # Basic UI components
├── contexts/               # React Context providers
├── hooks/                  # Custom React hooks
├── lib/                    # Utility libraries
│   └── services/           # API service layers
├── types/                  # TypeScript type definitions
└── public/                 # Static assets
```

## 🔧 Configuration

### API Endpoints
The app communicates with a backend API. Default endpoints:
- `GET /api/vehicles` - Fetch vehicles
- `POST /api/vehicles` - Create vehicle
- `POST /api/vehicles/:id/heartbeat` - Update vehicle location
- `GET /api/operations` - Fetch operations
- `POST /api/operations` - Create operation

### WebSocket Events
Real-time updates via WebSocket:
- `vehicle:location` - Vehicle GPS updates
- `pax:checkin` - Passenger check-in events
- `operation:update` - Operation status changes

## 🚗 Usage Guide

### Vehicle Management
1. Navigate to **Vehicles** page
2. Click **Add Vehicle** to create new vehicle
3. Fill in vehicle details including initial GPS coordinates
4. Vehicle location will be set via heartbeat API

### Operation Management
1. Go to **Operations** page
2. Create new operation with route details
3. Assign vehicles and passengers
4. Monitor live tracking on operation detail page

### Live Tracking
1. Click **View Details** on any operation
2. See real-time vehicle movement on Google Maps
3. Monitor passenger check-in status
4. Watch route progress with speed-based coloring

## 🎨 Features in Detail

### Google Maps Integration
- **Custom Markers**: Vehicle and passenger location markers
- **Route Visualization**: Multi-color polylines based on speed
- **Smooth Animations**: Interpolated vehicle movement
- **Interactive Controls**: Zoom, pan, and marker interactions

### Real-time Updates
- **Live Vehicle Tracking**: GPS coordinates via WebSocket
- **Status Monitoring**: Online/offline vehicle status
- **Route History**: Complete journey tracking
- **Performance Metrics**: Speed and heading data

### Authentication System
- **JWT Authentication**: Secure API access
- **Role-based Access**: Admin, driver, and operator roles
- **Session Management**: Automatic token refresh

## 🔧 Development

### Available Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript checks
```

### Code Style
- **ESLint**: Code quality and consistency
- **Prettier**: Code formatting
- **TypeScript**: Type safety
- **Tailwind CSS**: Utility-first styling

## 🐛 Troubleshooting

### Common Issues

**Maps not loading?**
- Verify Google Maps API key is correct
- Check if Maps JavaScript API is enabled
- Ensure API key has proper restrictions

**WebSocket connection fails?**
- Verify backend server is running
- Check WebSocket URL in environment variables
- Confirm CORS settings on backend

**API requests failing?**
- Verify backend API URL is correct
- Check if backend server is running on correct port
- Confirm authentication token is valid

## 📝 API Integration

### Backend Requirements
Your backend should provide:
- RESTful API endpoints for CRUD operations
- WebSocket server for real-time updates
- JWT authentication
- MongoDB or similar database

### Example Vehicle Creation
```typescript
const vehicleData = {
  plate: "34ABC123",
  vehicle_model: "Mercedes Sprinter",
  capacity: 16,
  lat: 41.0082,
  lng: 28.9784
};
```

## 🚀 Deployment

### Vercel (Recommended)
```bash
npm run build
npx vercel --prod
```

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Check existing documentation
- Review troubleshooting section

---
