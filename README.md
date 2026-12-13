# Kastoria FC Booking System

## Οδηγίες Εγκατάστασης & Εκκίνησης

1. **Βάση Δεδομένων (MySQL):**
   ```bash
   mysql -u root -p < database/01schema.sql
   mysql -u root -p kastoria_fc < database/02seed.sql

Για να κατβασετε τα node_modules και σε frontend και σε backend κανετε : 

cd backend
npm install
npm start

Για να κατεβασετε στο Vite αρχειο στο frontend κανετε : 

cd frontend
npm install
npm run dev
