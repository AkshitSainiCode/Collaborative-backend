// require('dotenv').config();
// const express = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');
// const http = require('http');
// const { Server } = require('socket.io');
// const notesRouter = require('./routes/notes');
// const Note = require('./models/Note');

// const app = express();
// const server = http.createServer(app);

// // Socket.IO setup
// const io = new Server(server, {
//   cors: {
//     origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
//     methods: ['GET', 'POST', 'PUT', 'DELETE'],
//     credentials: true
//   },
//   pingTimeout: 60000,
//   pingInterval: 25000
// });

// // Middleware
// app.use(cors({
//   origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
//   credentials: true
// }));
// app.use(express.json({ limit: '10mb' }));
// app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// // API Routes
// app.use('/api/notes', notesRouter);

// // Health check endpoint
// app.get('/api/health', (req, res) => {
//   res.json({ 
//     status: 'ok', 
//     timestamp: new Date(),
//     uptime: process.uptime(),
//     environment: process.env.NODE_ENV || 'development'
//   });
// });

// // Root endpoint
// app.get('/', (req, res) => {
//   res.json({ 
//     message: 'Collaborative Notes API',
//     version: '1.0.0',
//     endpoints: {
//       health: '/api/health',
//       notes: '/api/notes'
//     }
//   });
// });

// // Track active users per note room
// const noteRooms = new Map();

// // Socket.IO connection handling
// io.on('connection', (socket) => {
//   console.log('✓ Client connected:', socket.id);

//   // Join a note room
//   socket.on('join_note', async ({ noteId, userId, username = 'Anonymous' }) => {
//     try {
//       socket.join(noteId);

//       // Track user in room
//       if (!noteRooms.has(noteId)) {
//         noteRooms.set(noteId, new Set());
//       }
      
//       const userInfo = { 
//         socketId: socket.id, 
//         userId, 
//         username 
//       };
      
//       noteRooms.get(noteId).add(JSON.stringify(userInfo));

//       // Update database with active user
//       try {
//         await Note.findByIdAndUpdate(noteId, {
//           $addToSet: {
//             activeUsers: {
//               userId,
//               username,
//               joinedAt: new Date()
//             }
//           }
//         });
//       } catch (dbError) {
//         console.error('Database update error:', dbError);
//       }

//       // Notify all users in room
//       const activeCount = noteRooms.get(noteId).size;
//       const users = Array.from(noteRooms.get(noteId)).map(u => JSON.parse(u));
      
//       io.to(noteId).emit('active_users', {
//         count: activeCount,
//         users
//       });

//       socket.emit('joined_note', { noteId, userId });
//       console.log(`✓ User ${userId} joined note ${noteId}`);
//     } catch (error) {
//       console.error('Error joining note:', error);
//       socket.emit('error', { message: 'Failed to join note' });
//     }
//   });

//   // Handle real-time note updates
//   socket.on('note_update', ({ noteId, content, userId, title }) => {
//     try {
//       // Broadcast to all other clients in the room
//       socket.to(noteId).emit('note_updated', {
//         noteId,
//         content,
//         title,
//         userId,
//         timestamp: new Date().toISOString()
//       });

//       console.log(`✓ Note ${noteId} updated by ${userId}`);
//     } catch (error) {
//       console.error('Error broadcasting update:', error);
//     }
//   });

//   // Handle cursor position sharing (bonus feature)
//   socket.on('cursor_move', ({ noteId, userId, position, username }) => {
//     socket.to(noteId).emit('cursor_update', {
//       userId,
//       username,
//       position
//     });
//   });

//   // Leave note room
//   socket.on('leave_note', async ({ noteId, userId }) => {
//     try {
//       socket.leave(noteId);

//       if (noteRooms.has(noteId)) {
//         const users = noteRooms.get(noteId);
//         const usersArray = Array.from(users).map(u => JSON.parse(u));
//         const user = usersArray.find(u => u.socketId === socket.id);

//         if (user) {
//           users.delete(JSON.stringify(user));

//           const activeCount = users.size;
//           const remainingUsers = Array.from(users).map(u => JSON.parse(u));

//           io.to(noteId).emit('active_users', {
//             count: activeCount,
//             users: remainingUsers
//           });

//           // Update database
//           try {
//             await Note.findByIdAndUpdate(noteId, {
//               $pull: {
//                 activeUsers: { userId }
//               }
//             });
//           } catch (dbError) {
//             console.error('Database update error:', dbError);
//           }

//           if (users.size === 0) {
//             noteRooms.delete(noteId);
//           }
//         }
//       }

//       console.log(`✓ User ${userId} left note ${noteId}`);
//     } catch (error) {
//       console.error('Error leaving note:', error);
//     }
//   });

//   // Handle disconnection
//   socket.on('disconnect', async () => {
//     console.log('✗ Client disconnected:', socket.id);

//     // Remove user from all rooms they were in
//     for (const [noteId, users] of noteRooms.entries()) {
//       const usersArray = Array.from(users).map(u => JSON.parse(u));
//       const disconnectedUser = usersArray.find(u => u.socketId === socket.id);

//       if (disconnectedUser) {
//         users.delete(JSON.stringify(disconnectedUser));

//         const activeCount = users.size;
//         const remainingUsers = Array.from(users).map(u => JSON.parse(u));

//         io.to(noteId).emit('active_users', {
//           count: activeCount,
//           users: remainingUsers
//         });

//         // Update database
//         try {
//           await Note.findByIdAndUpdate(noteId, {
//             $pull: {
//               activeUsers: { userId: disconnectedUser.userId }
//             }
//           });
//         } catch (dbError) {
//           console.error('Database cleanup error:', dbError);
//         }

//         // Clean up empty rooms
//         if (users.size === 0) {
//           noteRooms.delete(noteId);
//         }
//       }
//     }
//   });
// });

// // MongoDB Connection
// const connectDB = async () => {
//   try {
//     const mongoURI = process.env.MONGODB_URI || process.env.MONGO_URI;
    
//     if (!mongoURI) {
//       throw new Error('MongoDB URI not found in environment variables');
//     }

//     await mongoose.connect(mongoURI);
//     console.log('✓ Connected to MongoDB');
//     console.log(`✓ Database: ${mongoose.connection.name}`);
//   } catch (error) {
//     console.error('✗ MongoDB connection error:', error.message);
//     process.exit(1);
//   }
// };

// // Start Server
// const startServer = async () => {
//   await connectDB();

//   const PORT = process.env.PORT || 5000;
//   server.listen(PORT, () => {
//     console.log('========================================');
//     console.log(`✓ Server running on port ${PORT}`);
//     console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
//     console.log(`✓ API: http://localhost:${PORT}/api`);
//     console.log(`✓ Health: http://localhost:${PORT}/api/health`);
//     console.log('========================================');
//   });
// };

// // Graceful shutdown
// const gracefulShutdown = async (signal) => {
//   console.log(`\n${signal} received. Starting graceful shutdown...`);
  
//   try {
//     await mongoose.connection.close();
//     console.log('✓ MongoDB connection closed');
    
//     server.close(() => {
//       console.log('✓ HTTP server closed');
//       process.exit(0);
//     });

//     // Force close after 10 seconds
//     setTimeout(() => {
//       console.error('✗ Forced shutdown after timeout');
//       process.exit(1);
//     }, 10000);
//   } catch (error) {
//     console.error('✗ Error during shutdown:', error);
//     process.exit(1);
//   }
// };

// // Handle shutdown signals
// process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
// process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// // Handle uncaught exceptions
// process.on('uncaughtException', (error) => {
//   console.error('✗ Uncaught Exception:', error);
//   gracefulShutdown('uncaughtException');
// });

// process.on('unhandledRejection', (reason, promise) => {
//   console.error('✗ Unhandled Rejection at:', promise, 'reason:', reason);
//   gracefulShutdown('unhandledRejection');
// });

// // Start the application
// startServer();

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const notesRouter = require('./routes/notes');
const Note = require('./models/Note');

const app = express();
const server = http.createServer(app);

// CORS configuration - Support multiple origins
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://collaborative-one.vercel.app',
  process.env.CORS_ORIGIN
].filter(Boolean);

// Socket.IO setup with proper CORS
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000
});

// Express CORS middleware
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API Routes
app.use('/api/notes', notesRouter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Collaborative Notes API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      notes: '/api/notes'
    }
  });
});

// Track active users per note room
const noteRooms = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('✓ Client connected:', socket.id);

  // Join a note room
  socket.on('join_note', async ({ noteId, userId, username = 'Anonymous' }) => {
    try {
      socket.join(noteId);

      // Track user in room
      if (!noteRooms.has(noteId)) {
        noteRooms.set(noteId, new Set());
      }
      
      const userInfo = { 
        socketId: socket.id, 
        userId, 
        username 
      };
      
      noteRooms.get(noteId).add(JSON.stringify(userInfo));

      // Update database with active user
      try {
        await Note.findByIdAndUpdate(noteId, {
          $addToSet: {
            activeUsers: {
              userId,
              username,
              joinedAt: new Date()
            }
          }
        });
      } catch (dbError) {
        console.error('Database update error:', dbError);
      }

      // Notify all users in room
      const activeCount = noteRooms.get(noteId).size;
      const users = Array.from(noteRooms.get(noteId)).map(u => JSON.parse(u));
      
      io.to(noteId).emit('active_users', {
        count: activeCount,
        users
      });

      socket.emit('joined_note', { noteId, userId });
      console.log(`✓ User ${userId} joined note ${noteId}`);
    } catch (error) {
      console.error('Error joining note:', error);
      socket.emit('error', { message: 'Failed to join note' });
    }
  });

  // Handle real-time note updates
  socket.on('note_update', ({ noteId, content, userId, title }) => {
    try {
      // Broadcast to all other clients in the room
      socket.to(noteId).emit('note_updated', {
        noteId,
        content,
        title,
        userId,
        timestamp: new Date().toISOString()
      });

      console.log(`✓ Note ${noteId} updated by ${userId}`);
    } catch (error) {
      console.error('Error broadcasting update:', error);
    }
  });

  // Handle cursor position sharing (bonus feature)
  socket.on('cursor_move', ({ noteId, userId, position, username }) => {
    socket.to(noteId).emit('cursor_update', {
      userId,
      username,
      position
    });
  });

  // Leave note room
  socket.on('leave_note', async ({ noteId, userId }) => {
    try {
      socket.leave(noteId);

      if (noteRooms.has(noteId)) {
        const users = noteRooms.get(noteId);
        const usersArray = Array.from(users).map(u => JSON.parse(u));
        const user = usersArray.find(u => u.socketId === socket.id);

        if (user) {
          users.delete(JSON.stringify(user));

          const activeCount = users.size;
          const remainingUsers = Array.from(users).map(u => JSON.parse(u));

          io.to(noteId).emit('active_users', {
            count: activeCount,
            users: remainingUsers
          });

          // Update database
          try {
            await Note.findByIdAndUpdate(noteId, {
              $pull: {
                activeUsers: { userId }
              }
            });
          } catch (dbError) {
            console.error('Database update error:', dbError);
          }

          if (users.size === 0) {
            noteRooms.delete(noteId);
          }
        }
      }

      console.log(`✓ User ${userId} left note ${noteId}`);
    } catch (error) {
      console.error('Error leaving note:', error);
    }
  });

  // Handle disconnection
  socket.on('disconnect', async () => {
    console.log('✗ Client disconnected:', socket.id);

    // Remove user from all rooms they were in
    for (const [noteId, users] of noteRooms.entries()) {
      const usersArray = Array.from(users).map(u => JSON.parse(u));
      const disconnectedUser = usersArray.find(u => u.socketId === socket.id);

      if (disconnectedUser) {
        users.delete(JSON.stringify(disconnectedUser));

        const activeCount = users.size;
        const remainingUsers = Array.from(users).map(u => JSON.parse(u));

        io.to(noteId).emit('active_users', {
          count: activeCount,
          users: remainingUsers
        });

        // Update database
        try {
          await Note.findByIdAndUpdate(noteId, {
            $pull: {
              activeUsers: { userId: disconnectedUser.userId }
            }
          });
        } catch (dbError) {
          console.error('Database cleanup error:', dbError);
        }

        // Clean up empty rooms
        if (users.size === 0) {
          noteRooms.delete(noteId);
        }
      }
    }
  });
});

// MongoDB Connection
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || process.env.MONGO_URI;
    
    if (!mongoURI) {
      throw new Error('MongoDB URI not found in environment variables');
    }

    await mongoose.connect(mongoURI);
    console.log('✓ Connected to MongoDB');
    console.log(`✓ Database: ${mongoose.connection.name}`);
  } catch (error) {
    console.error('✗ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

// Start Server
const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => {
    console.log('========================================');
    console.log(`✓ Server running on port ${PORT}`);
    console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`✓ Allowed origins:`, allowedOrigins);
    console.log(`✓ API: http://localhost:${PORT}/api`);
    console.log(`✓ Health: http://localhost:${PORT}/api/health`);
    console.log('========================================');
  });
};

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);
  
  try {
    await mongoose.connection.close();
    console.log('✓ MongoDB connection closed');
    
    server.close(() => {
      console.log('✓ HTTP server closed');
      process.exit(0);
    });

    // Force close after 10 seconds
    setTimeout(() => {
      console.error('✗ Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  } catch (error) {
    console.error('✗ Error during shutdown:', error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('✗ Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('✗ Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('unhandledRejection');
});

// Start the application
startServer();