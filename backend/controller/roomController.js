import Room from '../models/Rooms.js';

export const GETROOM = async (req, res, next) => {
  try {
    res.json(await Room.find({}));
  } catch (err) {
    next(err);
  }
};

export const POSTROOM = async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ message: 'Room name is required' });
    if (name.length > 50) return res.status(400).json({ message: 'Room name can have at most 50 characters' });
    // "squad:<id>" is the private chat of a squad.
    if (name.toLowerCase().startsWith('squad:')) {
      return res.status(400).json({ message: 'Room names cannot start with "squad:"' });
    }

    if (await Room.exists({ name })) return res.status(409).json({ message: 'Room already exists' });
    res.status(201).json(await Room.create({ name }));
  } catch (err) {
    next(err);
  }
};
