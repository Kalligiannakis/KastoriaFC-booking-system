// NOTE (Presentation Demo): Στέλνει ταυτόχρονα αιτήματα ανά αγώνα με φθίνουσα ένταση:
// Match 1 (Μακεδονικός Σιάτιστας) = 40 αιτήματα, Match 2 = 25, Match 3 = 15, Match 4 = 8.
const API_URL = 'http://localhost:5000/api/tickets/match';

const waves = [
  { matchId: 1, name: 'Μακεδονικός Σιάτιστας', concurrentUsers: 40 },
  { matchId: 2, name: 'Αναγέννηση Άρτας',      concurrentUsers: 25 },
  { matchId: 3, name: 'ΠΑΣ Γιάννινα',          concurrentUsers: 15 },
  { matchId: 4, name: 'Βέροια FC',             concurrentUsers: 8  }
];

async function runWave(wave) {
  const requests = Array.from({ length: wave.concurrentUsers }, (_, idx) =>
    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        matchId: wave.matchId,
        buyerName: `SimFan_${wave.matchId}_${idx + 1}`,
        buyerEmail: `fan${idx + 1}@kastoria.local`,
        quantity: (idx % 3) + 1
      })
    })
  );

  const results = await Promise.all(requests);
  const ok = results.filter((r) => r.status === 200).length;
  const blocked = results.filter((r) => r.status === 409).length;
  console.log(`Match #${wave.matchId} (${wave.name}) -> OK: ${ok} | Rejected (409): ${blocked}`);
}

(async () => {
  console.log('--- Έναρξη προσομοίωσης φθίνοντος traffic ---');
  for (const w of waves) {
    await runWave(w);
  }
  console.log('--- Ολοκλήρωση προσομοίωσης ---');
})();
