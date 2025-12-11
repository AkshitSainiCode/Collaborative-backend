const express = require('express');
const router = express.Router();
const noteController = require('../controllers/noteController');

// Create new note
router.post('/', noteController.createNote);

// Get all notes
router.get('/', noteController.getAllNotes);

// Get note by ID
router.get('/:id', noteController.getNote);

// Update note
router.put('/:id', noteController.updateNote);

// Delete note
router.delete('/:id', noteController.deleteNote);

// Get note history
router.get('/:id/history', noteController.getNoteHistory);

module.exports = router;