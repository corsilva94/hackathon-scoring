import { io } from 'socket.io-client';

// In dev, Vite proxies /socket.io to localhost:3001.
// In production, the server serves the client, so same origin.
const socket = io();

export default socket;
