const { MongoClient } = require('mongodb');
const clubSeed = require('../../database/mongodb/clubinfo.json');
const rosterSeed = require('../../database/mongodb/roster.json');

const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.MONGO_DB || 'kastoria_fc';

let dbInstance = null;

async function getMongoDb() {
  if (dbInstance) return dbInstance;

  const client = new MongoClient(uri);
  await client.connect();
  dbInstance = client.db(dbName);

  //Auto-seed if MongoDB does not have info 
  const clubCount = await dbInstance.collection('club_info').countDocuments();
  if (clubCount === 0) {
    await dbInstance.collection('club_info').insertOne(clubSeed);
  }

  const rosterCount = await dbInstance.collection('roster').countDocuments();
  if (rosterCount === 0) {
    await dbInstance.collection('roster').insertOne(rosterSeed);
  }

  return dbInstance;
}

module.exports = { getMongoDb };
