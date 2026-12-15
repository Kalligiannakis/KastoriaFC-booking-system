## Σύνοψη Παραδοτέων Π1 & Π4 — MongoDB 8, Ενοποίηση Σχήματος & Data Generator
**Υπεύθυνος Μέλος:** Νίκος Μουστάκας

### 1. Αρχεία & Αλλαγές
* **`database/01schema.sql` (Τροποποίηση):**
  * Ενοποιήθηκε το σχήμα της MySQL 8 σε **11 πίνακες** (`InnoDB`, `utf8mb4`).
  * Διατηρήθηκαν αυτούσιοι οι 4 αρχικοί πίνακες και οι stored procedures του backend (`stadium_config`, `matches`, `season_tickets`, `match_bookings`) ώστε το API και το React UI να λειτουργούν κανονικά.
  * Προστέθηκαν **7 αναλυτικοί πίνακες** (`stadium_sections`, `seats`, `ticket_categories`, `users`, `orders`, `tickets`, `payments`) για τη μοντελοποίηση της Θύρας 1 (10 τμήματα, 20.000 θέσεις) και των 4 κατηγοριών εισιτηρίων.
* **`scripts/generate_data.py` & `scripts/requirements.txt` (Νέα αρχεία):**
  * Επαναλήψιμο Python script (`faker`, `mysql-connector-python`, `pymongo`) που αρχικοποιεί τη βάση και παράγει:
    * **MySQL 8:** **100.000 εισιτήρια** (`tickets`), **20.000 θέσεις** (`seats`), **12.000 χρήστες** και **15 αγώνες**.
    * **MongoDB 8:** **20.000 έγγραφα** στη συλλογή `seats_catalog` (συγχρονισμένα με κοινό `seat_id` με τη MySQL, ενσωματωμένα `features`, `amenities` και `reviews`) και **25.000 έγγραφα** στη συλλογή `search_logs` + δημιουργία indexes.
* **`database/mongodb/aggregations.js` (Νέο αρχείο):**
  * **Faceted Search Pipeline:** Αναζήτηση θέσεων στη Θύρα 1 με ταυτόχρονη εξαγωγή φίλτρων/μετρητών ανά τμήμα, τύπο καθίσματος και παροχές (`$match`, `$facet`, `$unwind`, `$group`, `$sort`).
  * **Reporting Pipelines:** Στατιστικά αξιολογήσεων φιλάθλων ανά τμήμα (`SEC-01` έως `SEC-10`) και ανάλυση δημοφιλέστερων φίλτρων/χρόνων εκτέλεσης από τα 25.000 `search_logs`.
  * **Updates:** Ατομική προσθήκη κριτικής με επανυπολογισμό μέσου όρου (`$push`, `$inc`, `$set` με `$avg`) και μαζική προσθήκη `δωρεάν_wifi` στις VIP θέσεις (`updateMany` με `$addToSet`).

### 2. Οδηγίες Εκτέλεσης
1. `pip install -r scripts/requirements.txt`
2. `python scripts/generate_data.py`
3. `mongosh database/mongodb/aggregations.js`

### 3. Καταγραφή Χρήσης AI (για το Ημερολόγιο / Τεκμηρίωση)
Αξιοποιήθηκε το **Google Gemini** υποστηρικτικά για τον σχεδιασμό της υβριδικής δομής εγγράφων NoSQL (`seats_catalog` / `search_logs`), τη σύνταξη προσχεδίων για το `generate_data.py` και τα aggregation pipelines (`$facet`, `$unwind`, `$group`, `$addToSet`), καθώς και για troubleshooting κατά την ενοποίηση με το υπάρχον backend. Όλος ο κώδικας ελέγχθηκε και δοκιμάστηκε τοπικά end-to-end (MySQL 8, MongoDB 8, Node.js & React).
