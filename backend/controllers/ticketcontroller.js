const mysqlPool = require('../config/mysql');
const { getMongoDb } = require('../config/mongo');

async function logTraffic(event) {
  try {
    const db = await getMongoDb();
    await db.collection('traffic_logs').insertOne({
      ...event,
      timestamp: new Date()
    });
  } catch (_) {
    // Το logging δεν πρέπει να μπλοκάρει την αγορά εισιτηρίου
  }
}

exports.getTicketsSummary = async (_req, res) => {
  try {
    const [[config]] = await mysqlPool.query('SELECT * FROM stadium_config WHERE id = 1');
    const [matches] = await mysqlPool.query('SELECT * FROM matches ORDER BY id ASC');

    const baseAvailable = config.total_capacity - config.season_tickets_sold;

    const formattedMatches = matches.map((m) => ({
      id: m.id,
      opponent: m.opponent,
      opponentLogo: m.opponent_logo,
      matchDate: m.match_date,
      kickoffTime: m.kickoff_time,
      trafficWeight: m.traffic_weight,
        ticketPrice: Number(m.ticket_price ?? 10),
      matchTicketsSold: m.match_tickets_sold,
      availableTickets: Math.max(0, baseAvailable - m.match_tickets_sold)
    }));

    res.json({
      stadiumName: config.stadium_name,
      totalCapacity: config.total_capacity,
      seasonTicketPrice: Number(config.season_ticket_price ?? 80),
      seasonTicketsSold: config.season_tickets_sold,
      baseAvailableForMatches: baseAvailable,
      matches: formattedMatches
    });
  } catch (err) {
    res.status(500).json({ error: 'Database read failed' });
  }
};

exports.bookSeasonTicket = async (req, res) => {
  const { buyerName = 'Φίλαθλος Καστοριάς', buyerEmail = 'fan@kastoriafc.gr', quantity } = req.body;
  const qty = Number(quantity);

  if (!Number.isInteger(qty) || qty < 1) {
    return res.status(400).json({ error: 'Μη έγκυρη ποσότητα εισιτηρίων.' });
  }

  const startedAt = Date.now();
  try {
    await mysqlPool.query('CALL sp_book_season_ticket(?, ?, ?)', [buyerName, buyerEmail, qty]);
    await logTraffic({
      type: 'SEASON_TICKET',
      quantity: qty,
      status: 'CONFIRMED',
      latencyMs: Date.now() - startedAt
    });
    return exports.getTicketsSummary(req, res);
  } catch (err) {
    const isSoldOut = err.sqlMessage === 'NOT_ENOUGH_SEASON_CAPACITY';
    await logTraffic({
      type: 'SEASON_TICKET',
      quantity: qty,
      status: 'REJECTED',
      latencyMs: Date.now() - startedAt
    });
    return res.status(isSoldOut ? 409 : 500).json({
      error: isSoldOut
        ? 'Δεν επαρκούν οι διαθέσιμες θέσεις για τόσα εισιτήρια διαρκείας.'
        : 'Σφάλμα κατά την κράτηση διαρκείας.'
    });
  }
};

exports.bookMatchTicket = async (req, res) => {
  const { matchId, buyerName = 'Φίλαθλος Καστοριάς', buyerEmail = 'fan@kastoriafc.gr', quantity } = req.body;
  const qty = Number(quantity);
  const mId = Number(matchId);

  if (!Number.isInteger(qty) || qty < 1 || !Number.isInteger(mId)) {
    return res.status(400).json({ error: 'Μη έγκυρα στοιχεία κράτησης.' });
  }

  const startedAt = Date.now();
  try {
    await mysqlPool.query('CALL sp_book_match_ticket(?, ?, ?, ?)', [mId, buyerName, buyerEmail, qty]);
    await logTraffic({
      type: 'MATCH_TICKET',
      matchId: mId,
      quantity: qty,
      status: 'CONFIRMED',
      latencyMs: Date.now() - startedAt
    });
    return exports.getTicketsSummary(req, res);
  } catch (err) {
    const isConflict = err.sqlMessage === 'NOT_ENOUGH_MATCH_TICKETS';
    await logTraffic({
      type: 'MATCH_TICKET',
      matchId: mId,
      quantity: qty,
      status: 'REJECTED',
      latencyMs: Date.now() - startedAt
    });
    return res.status(isConflict ? 409 : 500).json({
      error: isConflict
        ? 'Δεν υπάρχουν αρκετά διαθέσιμα εισιτήρια για αυτόν τον αγώνα.'
        : 'Σφάλμα κατά την κράτηση αγώνα.'
    });
  }
};

exports.getTrafficStats = async (_req, res) => {
  try {
    const db = await getMongoDb();
    const [matches] = await mysqlPool.query('SELECT id, opponent, traffic_weight FROM matches ORDER BY id ASC');

    const agg = await db.collection('traffic_logs').aggregate([
      { $match: { type: 'MATCH_TICKET' } },
      {
        $group: {
          _id: '$matchId',
          requests: { $sum: 1 },
          ticketsBooked: {
            $sum: { $cond: [{ $eq: ['$status', 'CONFIRMED'] }, '$quantity', 0] }
          },
          avgLatencyMs: { $avg: '$latencyMs' }
        }
      }
    ]).toArray();

    const byMatch = new Map(agg.map((item) => [item._id, item]));

    const stats = matches.map((m) => {
      const row = byMatch.get(m.id) || { requests: 0, ticketsBooked: 0, avgLatencyMs: 0 };
      return {
        matchId: m.id,
        opponent: m.opponent,
        trafficWeight: m.traffic_weight,
        requests: row.requests,
        ticketsBooked: row.ticketsBooked,
        avgLatencyMs: Math.round(row.avgLatencyMs || 0)
      };
    });

    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load traffic telemetry' });
  }
};
