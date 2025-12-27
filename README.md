# Frontend - Customer Support Ticket Analyzer

React application with TypeScript and Vite for ticket analysis interface.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

Application runs on http://localhost:5173

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Features

- Step-by-step workflow (Input → Method Selection → Results)
- File upload and manual input options
- Real-time validation with helpful error messages
- Responsive design for desktop and mobile
- Loading states for long-running LLM analysis
- Health check monitoring of backend connection

## Tech Stack

- React 18
- TypeScript
- Vite
- CSS with custom properties
- Fetch API for backend communication

## Project Structure

```
src/
├── App.tsx          # Main application component
├── App.css          # Application styles
├── services/
│   └── api.ts       # Backend API service
└── utils/
    └── validation.ts # Input validation utilities
```
