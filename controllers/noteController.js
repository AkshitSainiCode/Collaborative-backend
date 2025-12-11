const Note = require('../models/Note');

// Create a new note
exports.createNote = async (req, res) => {
  try {
    const { title, content = '' } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ 
        success: false,
        error: 'Title is required' 
      });
    }

    const note = new Note({ 
      title: title.trim(), 
      content 
    });
    
    await note.save();

    res.status(201).json({
      success: true,
      data: note
    });
  } catch (error) {
    console.error('Error creating note:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to create note',
      message: error.message 
    });
  }
};

// Get all notes
exports.getAllNotes = async (req, res) => {
  try {
    const { limit = 50, page = 1 } = req.query;
    
    const notes = await Note.find()
      .select('title content updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Note.countDocuments();

    res.json({
      success: true,
      data: notes,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching notes:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch notes',
      message: error.message 
    });
  }
};

// Get note by ID
exports.getNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ 
        success: false,
        error: 'Note not found' 
      });
    }

    res.json({
      success: true,
      data: note
    });
  } catch (error) {
    console.error('Error fetching note:', error);
    
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid note ID' 
      });
    }
    
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch note',
      message: error.message 
    });
  }
};

// Update note
exports.updateNote = async (req, res) => {
  try {
    const { content, title } = req.body;
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ 
        success: false,
        error: 'Note not found' 
      });
    }

    // Save to history if content changed
    if (content !== undefined && content !== note.content) {
      note.addToHistory();
    }

    if (title !== undefined) note.title = title.trim();
    if (content !== undefined) note.content = content;

    await note.save();

    res.json({
      success: true,
      data: note
    });
  } catch (error) {
    console.error('Error updating note:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update note',
      message: error.message 
    });
  }
};

// Delete note
exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findByIdAndDelete(req.params.id);

    if (!note) {
      return res.status(404).json({ 
        success: false,
        error: 'Note not found' 
      });
    }

    res.json({
      success: true,
      message: 'Note deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting note:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete note',
      message: error.message 
    });
  }
};

// Get note history
exports.getNoteHistory = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id)
      .select('history title version');

    if (!note) {
      return res.status(404).json({ 
        success: false,
        error: 'Note not found' 
      });
    }

    res.json({
      success: true,
      data: {
        title: note.title,
        currentVersion: note.version,
        history: note.history.sort((a, b) => b.savedAt - a.savedAt)
      }
    });
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch history',
      message: error.message 
    });
  }
};