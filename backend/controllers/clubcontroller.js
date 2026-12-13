const { getMongoDb } = require('../config/mongo');

exports.getClubInfo = async (_req, res) => {
  try {
    const db = await getMongoDb();
    const club = await db.collection('club_info').findOne({}, { projection: { _id: 0 } });
    res.json(club);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load club info' });
  }
};

exports.getRoster = async (_req, res) => {
  try {
    const db = await getMongoDb();
    const roster = await db.collection('roster').findOne({}, { projection: { _id: 0 } });
    res.json(roster);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load roster' });
  }
};
