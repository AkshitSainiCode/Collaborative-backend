const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    content: {
      type: String,
      default: '',
      maxlength: [50000, 'Content cannot exceed 50000 characters']
    },
    activeUsers: [
      {
        userId: {
          type: String,
          required: true
        },
        username: {
          type: String,
          default: 'Anonymous'
        },
        joinedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    version: {
      type: Number,
      default: 1
    },
    history: [
      {
        content: String,
        savedAt: {
          type: Date,
          default: Date.now
        },
        version: Number
      }
    ]
  },
  {
    timestamps: true
  }
);

// Indexes for performance
noteSchema.index({ updatedAt: -1 });
noteSchema.index({ createdAt: -1 });

// Instance method to add to history
noteSchema.methods.addToHistory = function() {
  this.history.push({
    content: this.content,
    savedAt: new Date(),
    version: this.version
  });
  
  // Keep only last 10 versions
  if (this.history.length > 10) {
    this.history = this.history.slice(-10);
  }
  
  this.version += 1;
};

module.exports = mongoose.model('Note', noteSchema);