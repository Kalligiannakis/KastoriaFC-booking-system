import os
import random
from datetime import datetime, timedelta, timezone
from faker import Faker
import mysql.connector
from pymongo import MongoClient, ASCENDING

fake = Faker(['el_GR', 'en_US'])
Faker.seed(42)
random.seed(42)

MYSQL_CONFIG = {
    "host": os.getenv("MYSQL_HOST", "localhost"),
    "port": int(os.getenv("MYSQL_PORT", 3306)),
    "user": os.getenv("MYSQL_USER", "root"),
    "password": os.getenv("MYSQL_PASSWORD", "rootpassword"),
    "database": os.getenv("MYSQL_DB", "kastoria_fc"),
}

MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/")
MONGO_DB_NAME = os.getenv("MONGO_DB", "kastoria_fc")

# Σταθερές Όγκου Δεδομένων
NUM_SECTIONS = 10          # SEC-01 έως SEC-10 στη Θύρα 1
ROWS_PER_SECTION = 100     # 100 σειρές ανά τμήμα
SEATS_PER_ROW = 20         # 20 θέσεις ανά σειρά -> Σύνολο: 20.000 θέσεις
NUM_MATCHES = 15           # 15 εντός έδρας αγώνες
NUM_USERS = 12000          # 12.000 φίλαθλοι
TARGET_TICKETS = 100000    # 100.000 εισιτήρια (μεγαλύτερος πίνακας MySQL)
NUM_SEARCH_LOGS = 25000    # 25.000 καταγραφές αναζητήσεων MongoDB


def setup_mysql_schema_and_procedures(cursor):
    """Δημιουργεί τους 11 πίνακες και τις 2 stored procedures του backend."""
    cursor.execute("SET FOREIGN_KEY_CHECKS = 0;")
    tables = [
        "payments", "tickets", "orders", "users",
        "ticket_categories", "seats", "stadium_sections",
        "match_bookings", "season_tickets", "matches", "stadium_config"
    ]
    for t in tables:
        cursor.execute(f"DROP TABLE IF EXISTS {t};")

    # 1. stadium_config (απαραίτητος για το UI/controller)
    cursor.execute("""
        CREATE TABLE stadium_config (
            id INT PRIMARY KEY DEFAULT 1,
            stadium_name VARCHAR(120) NOT NULL,
            total_capacity INT NOT NULL DEFAULT 20000,
            season_tickets_sold INT NOT NULL DEFAULT 0,
            season_ticket_price DECIMAL(6,2) NOT NULL DEFAULT 80.00,
            CONSTRAINT chk_season_cap CHECK (season_tickets_sold >= 0 AND season_tickets_sold <= total_capacity)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 2. matches (ακριβώς με τις στήλες που περιμένει ο ticketcontroller.js)
    cursor.execute("""
        CREATE TABLE matches (
            id INT AUTO_INCREMENT PRIMARY KEY,
            opponent VARCHAR(100) NOT NULL,
            opponent_logo VARCHAR(120) NOT NULL,
            match_date DATE NOT NULL,
            kickoff_time VARCHAR(10) NOT NULL,
            ticket_price DECIMAL(6,2) NOT NULL DEFAULT 10.00,
            match_tickets_sold INT NOT NULL DEFAULT 0,
            traffic_weight INT NOT NULL DEFAULT 1,
            CONSTRAINT chk_match_sold CHECK (match_tickets_sold >= 0)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 3. season_tickets
    cursor.execute("""
        CREATE TABLE season_tickets (
            id INT AUTO_INCREMENT PRIMARY KEY,
            buyer_name VARCHAR(100) NOT NULL,
            buyer_email VARCHAR(120) NOT NULL,
            quantity INT NOT NULL,
            purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 4. match_bookings
    cursor.execute("""
        CREATE TABLE match_bookings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            match_id INT NOT NULL,
            buyer_name VARCHAR(100) NOT NULL,
            buyer_email VARCHAR(120) NOT NULL,
            quantity INT NOT NULL,
            booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (match_id) REFERENCES matches(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 5. stadium_sections
    cursor.execute("""
        CREATE TABLE stadium_sections (
            section_id INT AUTO_INCREMENT PRIMARY KEY,
            gate_name VARCHAR(30) NOT NULL DEFAULT 'Θύρα 1',
            section_code VARCHAR(15) UNIQUE NOT NULL,
            section_name VARCHAR(80) NOT NULL,
            price_multiplier DECIMAL(4,2) NOT NULL DEFAULT 1.00,
            capacity INT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 6. seats (20.000 θέσεις - κοινό seat_id με MongoDB)
    cursor.execute("""
        CREATE TABLE seats (
            seat_id INT PRIMARY KEY,
            section_id INT NOT NULL,
            row_num INT NOT NULL,
            seat_num INT NOT NULL,
            UNIQUE KEY uq_seat_loc (section_id, row_num, seat_num),
            FOREIGN KEY (section_id) REFERENCES stadium_sections(section_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 7. ticket_categories
    cursor.execute("""
        CREATE TABLE ticket_categories (
            category_id INT AUTO_INCREMENT PRIMARY KEY,
            category_name VARCHAR(50) UNIQUE NOT NULL,
            discount_rate DECIMAL(4,2) NOT NULL,
            requires_id_check BOOLEAN NOT NULL DEFAULT FALSE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 8. users
    cursor.execute("""
        CREATE TABLE users (
            user_id INT AUTO_INCREMENT PRIMARY KEY,
            full_name VARCHAR(120) NOT NULL,
            email VARCHAR(150) UNIQUE NOT NULL,
            phone VARCHAR(25),
            amka_hash VARCHAR(64),
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 9. orders
    cursor.execute("""
        CREATE TABLE orders (
            order_id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            order_date DATETIME NOT NULL,
            total_amount DECIMAL(8,2) NOT NULL,
            order_status ENUM('CONFIRMED', 'PENDING', 'REFUNDED') DEFAULT 'CONFIRMED',
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 10. tickets (100.000 εγγραφές)
    cursor.execute("""
        CREATE TABLE tickets (
            ticket_id INT AUTO_INCREMENT PRIMARY KEY,
            order_id INT NOT NULL,
            match_id INT NOT NULL,
            seat_id INT NOT NULL,
            category_id INT NOT NULL,
            final_price DECIMAL(6,2) NOT NULL,
            ticket_code VARCHAR(36) UNIQUE NOT NULL,
            issued_at DATETIME NOT NULL,
            UNIQUE KEY uq_match_seat (match_id, seat_id),
            FOREIGN KEY (order_id) REFERENCES orders(order_id),
            FOREIGN KEY (match_id) REFERENCES matches(id),
            FOREIGN KEY (seat_id) REFERENCES seats(seat_id),
            FOREIGN KEY (category_id) REFERENCES ticket_categories(category_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # 11. payments
    cursor.execute("""
        CREATE TABLE payments (
            payment_id INT AUTO_INCREMENT PRIMARY KEY,
            order_id INT UNIQUE NOT NULL,
            payment_method ENUM('CARD', 'IRIS', 'CASH_BOXOFFICE', 'APPLE_PAY') NOT NULL,
            transaction_ref VARCHAR(64) UNIQUE NOT NULL,
            paid_at DATETIME NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(order_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """)

    # Stored Procedures της ομάδας (03procedures.sql) για live κρατήσεις στο UI
    cursor.execute("DROP PROCEDURE IF EXISTS sp_book_season_ticket;")
    cursor.execute("""
        CREATE PROCEDURE sp_book_season_ticket(
          IN p_buyer_name VARCHAR(100),
          IN p_buyer_email VARCHAR(120),
          IN p_qty INT
        )
        BEGIN
          DECLARE v_total INT;
          DECLARE v_season_sold INT;
          DECLARE v_max_match_sold INT;

          START TRANSACTION;
          SELECT total_capacity, season_tickets_sold INTO v_total, v_season_sold
            FROM stadium_config WHERE id = 1 FOR UPDATE;
          SELECT COALESCE(MAX(match_tickets_sold), 0) INTO v_max_match_sold
            FROM matches FOR UPDATE;

          IF p_qty <= 0 OR (v_season_sold + p_qty + v_max_match_sold) > v_total THEN
            ROLLBACK;
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'NOT_ENOUGH_SEASON_CAPACITY';
          ELSE
            UPDATE stadium_config SET season_tickets_sold = season_tickets_sold + p_qty WHERE id = 1;
            INSERT INTO season_tickets (buyer_name, buyer_email, quantity)
            VALUES (p_buyer_name, p_buyer_email, p_qty);
            COMMIT;
          END IF;
        END
    """)

    cursor.execute("DROP PROCEDURE IF EXISTS sp_book_match_ticket;")
    cursor.execute("""
        CREATE PROCEDURE sp_book_match_ticket(
          IN p_match_id INT,
          IN p_buyer_name VARCHAR(100),
          IN p_buyer_email VARCHAR(120),
          IN p_qty INT
        )
        BEGIN
          DECLARE v_total INT;
          DECLARE v_season_sold INT;
          DECLARE v_match_sold INT;

          START TRANSACTION;
          SELECT total_capacity, season_tickets_sold INTO v_total, v_season_sold
            FROM stadium_config WHERE id = 1;
          SELECT match_tickets_sold INTO v_match_sold
            FROM matches WHERE id = p_match_id FOR UPDATE;

          IF v_match_sold IS NULL THEN
            ROLLBACK;
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'MATCH_NOT_FOUND';
          ELSEIF p_qty <= 0 OR (v_season_sold + v_match_sold + p_qty) > v_total THEN
            ROLLBACK;
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'NOT_ENOUGH_MATCH_TICKETS';
          ELSE
            UPDATE matches SET match_tickets_sold = match_tickets_sold + p_qty WHERE id = p_match_id;
            INSERT INTO match_bookings (match_id, buyer_name, buyer_email, quantity)
            VALUES (p_match_id, p_buyer_name, p_buyer_email, p_qty);
            COMMIT;
          END IF;
        END
    """)

    cursor.execute("SET FOREIGN_KEY_CHECKS = 1;")


def generate_all_data():
    print("1. Σύνδεση με MySQL 8 και MongoDB 8...")
    mysql_conn = mysql.connector.connect(**MYSQL_CONFIG)
    cursor = mysql_conn.cursor()

    mongo_client = MongoClient(MONGO_URI)
    mongo_db = mongo_client[MONGO_DB_NAME]

    print("2. Αρχικοποίηση ενοποιημένου σχήματος MySQL (11 πίνακες + procedures)...")
    setup_mysql_schema_and_procedures(cursor)

    # --- Εισαγωγή stadium_config ---
    cursor.execute("""
        INSERT INTO stadium_config (id, stadium_name, total_capacity, season_tickets_sold, season_ticket_price)
        VALUES (1, 'Δημοτικό Στάδιο Καστοριάς — Θύρα 1', 20000, 1250, 80.00)
    """)

    # --- Εισαγωγή Αγώνων (με τα πραγματικά logos από frontend/Public/img) ---
    opponents = [
        ("ΠΑΣ Γιάννινα", "/img/PAS_Giannina_emblem_2017.png", 5),
        ("ΠΣ Βέροια", "/img/ΠΣ_Βέροια.svg", 4),
        ("Αναγέννηση Άρτας", "/img/Anagenisi_Arta_logo.png", 3),
        ("Μακεδονικός Σιάτιστας", "/img/Μακεδονικός_Σιάτιστας.svg.webp", 4),
        ("ΑΟ Τρίκαλα", "/img/Kastoria_1980.png", 2),
    ]

    base_date = datetime(2026, 9, 13, 16, 0, 0)
    tickets_per_match = TARGET_TICKETS // NUM_MATCHES
    remainder = TARGET_TICKETS % NUM_MATCHES

    matches_data = []
    for m_idx in range(1, NUM_MATCHES + 1):
        opp_name, opp_logo, weight = opponents[(m_idx - 1) % len(opponents)]
        m_date = (base_date + timedelta(days=14 * (m_idx - 1))).date()
        base_price = random.choice([10.00, 12.00, 15.00])
        sold_for_match = tickets_per_match + (1 if m_idx <= remainder else 0)
        matches_data.append((opp_name, opp_logo, m_date, "16:00", base_price, sold_for_match, weight))

    cursor.executemany("""
        INSERT INTO matches (opponent, opponent_logo, match_date, kickoff_time, ticket_price, match_tickets_sold, traffic_weight)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
    """, matches_data)

    # --- Εισαγωγή Κατηγοριών Εισιτηρίων ---
    categories = [
        ("Κανονικό", 0.00, False),
        ("Φοιτητικό", 0.50, True),
        ("Παιδικό", 0.70, False),
        ("Ανέργων", 0.60, True),
    ]
    cursor.executemany(
        "INSERT INTO ticket_categories (category_name, discount_rate, requires_id_check) VALUES (%s, %s, %s)",
        categories
    )

    # --- Εισαγωγή Τμημάτων Θύρας 1 ---
    sections_meta = [
        ("SEC-01", "Βόρειο Πέταλο Α", 0.80, "πλαστικό", False, "μερική"),
        ("SEC-02", "Βόρειο Πέταλο Β", 0.85, "πλαστικό", False, "καλή"),
        ("SEC-03", "Κεντρική Κερκίδα Α", 1.50, "VIP", True, "άριστη"),
        ("SEC-04", "Κεντρική Κερκίδα Β", 1.50, "αναδιπλούμενο", True, "άριστη"),
        ("SEC-05", "Επίσημα / Δημοσιογραφικά", 2.00, "VIP", True, "άριστη"),
        ("SEC-06", "Κεντρική Κερκίδα Γ", 1.30, "αναδιπλούμενο", True, "άριστη"),
        ("SEC-07", "Κεντρική Κερκίδα Δ", 1.20, "πλαστικό", True, "καλή"),
        ("SEC-08", "Νότιο Πέταλο Α (ΑΜΕΑ)", 0.80, "ειδική_θέση_ΑΜΕΑ", True, "καλή"),
        ("SEC-09", "Νότιο Πέταλο Β", 0.85, "πλαστικό", False, "καλή"),
        ("SEC-10", "Κερκίδα Φιλοξενούμενων", 1.00, "πλαστικό", False, "μερική"),
    ]
    sec_cap = ROWS_PER_SECTION * SEATS_PER_ROW
    cursor.executemany(
        "INSERT INTO stadium_sections (gate_name, section_code, section_name, price_multiplier, capacity) VALUES ('Θύρα 1', %s, %s, %s, %s)",
        [(s[0], s[1], s[2], sec_cap) for s in sections_meta]
    )

    # --- Παραγωγή 20.000 Θέσεων (MySQL seats + MongoDB seats_catalog) ---
    print("3. Παραγωγή 20.000 θέσεων σε MySQL και MongoDB (seats_catalog)...")
    mysql_seats = []
    mongo_seats_docs = []
    possible_amenities = ["ποτηροθήκη", "πρίζα_usb", "κοντά_σε_κυλικείο", "εύκολη_έξοδος", "μαξιλαράκι"]
    sample_comments = [
        "Άριστη θέα σε όλο το γήπεδο, αξίζει τα λεφτά της.",
        "Πολύ καλή ατμόσφαιρα, κοντά στον αγωνιστικό χώρο.",
        "Το σκέπαστρο έσωσε την κατάσταση στη βροχή!",
        "Λίγο στενός χώρος για τα πόδια, αλλά καλή ορατότητα.",
        "Εύκολη πρόσβαση από την είσοδο της Θύρας 1."
    ]

    seat_id_counter = 1
    now_utc = datetime.now(timezone.utc)

    for sec_idx, (sec_code, sec_name, mult, default_seat_type, has_roof, default_vis) in enumerate(sections_meta, start=1):
        price_tier = "VIP" if mult >= 1.50 else ("Standard" if mult >= 1.00 else "Economy")
        for r in range(1, ROWS_PER_SECTION + 1):
            for s in range(1, SEATS_PER_ROW + 1):
                mysql_seats.append((seat_id_counter, sec_idx, r, s))

                is_wheelchair = (sec_code == "SEC-08" and r <= 15)
                vis = "μερική" if (r <= 3 and sec_code in ["SEC-01", "SEC-10"]) else default_vis
                seat_amenities = random.sample(possible_amenities, k=random.randint(1, 3))
                if price_tier == "VIP" and "ποτηροθήκη" not in seat_amenities:
                    seat_amenities.append("ποτηροθήκη")

                num_revs = random.choices([0, 1, 2, 3], weights=[0.55, 0.25, 0.15, 0.05])[0]
                reviews = []
                for _ in range(num_revs):
                    rating = random.randint(3, 5)
                    reviews.append({
                        "review_id": f"rev_{random.randint(100000, 999999)}",
                        "fan_username": fake.user_name(),
                        "rating": rating,
                        "comment": random.choice(sample_comments),
                        "match_attended": f"Kastoria FC - {random.choice(opponents)[0]}",
                        "created_at": datetime(2026, random.randint(9, 12), random.randint(1, 28), 18, 0)
                    })

                avg_rat = round(sum(rev["rating"] for rev in reviews) / num_revs, 2) if num_revs > 0 else 0.0

                mongo_seats_docs.append({
                    "seat_id": seat_id_counter,
                    "gate": "Θύρα 1",
                    "section": sec_code,
                    "section_name": sec_name,
                    "row_number": r,
                    "seat_number": s,
                    "price_tier": price_tier,
                    "features": {
                        "has_roof": has_roof,
                        "visibility": vis,
                        "seat_type": "ειδική_θέση_ΑΜΕΑ" if is_wheelchair else default_seat_type,
                        "wheelchair_access": is_wheelchair,
                        "sun_exposure": "σκιερή" if has_roof else "ηλιόλουστη",
                        "legroom_cm": 90 if price_tier == "VIP" else 75
                    },
                    "amenities": seat_amenities,
                    "rating_stats": {
                        "avg_rating": avg_rat,
                        "review_count": num_revs
                    },
                    "reviews": reviews,
                    "updated_at": now_utc
                })
                seat_id_counter += 1

    cursor.executemany(
        "INSERT INTO seats (seat_id, section_id, row_num, seat_num) VALUES (%s, %s, %s, %s)",
        mysql_seats
    )

    mongo_db["seats_catalog"].drop()
    mongo_db["seats_catalog"].insert_many(mongo_seats_docs, ordered=False)
    mongo_db["seats_catalog"].create_index([("seat_id", ASCENDING)], unique=True)
    mongo_db["seats_catalog"].create_index([("section", ASCENDING), ("features.has_roof", ASCENDING)])
    mongo_db["seats_catalog"].create_index([("amenities", ASCENDING)])

    # --- Παραγωγή Χρηστών ---
    print(f"4. Παραγωγή {NUM_USERS} χρηστών...")
    users_data = []
    for u_idx in range(1, NUM_USERS + 1):
        users_data.append((
            fake.name(),
            f"fan{u_idx}_{fake.user_name()}@example.gr",
            f"69{random.randint(10000000, 99999999)}",
            fake.sha256()[:32],
            datetime(2026, random.randint(1, 11), random.randint(1, 28), 12, 0)
        ))
    cursor.executemany(
        "INSERT INTO users (full_name, email, phone, amka_hash, created_at) VALUES (%s, %s, %s, %s, %s)",
        users_data
    )

    # --- Παραγωγή 100.000 Εισιτηρίων ---
    print(f"5. Παραγωγή {TARGET_TICKETS} εισιτηρίων σε batches...")
    total_seats = seat_id_counter - 1
    cat_discounts = {1: 0.00, 2: 0.50, 3: 0.70, 4: 0.60}
    cat_weights = [0.60, 0.20, 0.12, 0.08]

    orders_batch = []
    tickets_batch = []
    payments_batch = []
    order_id_counter = 1
    ticket_counter = 0

    for m_id in range(1, NUM_MATCHES + 1):
        count_for_match = matches_data[m_id - 1][5]
        chosen_seats = random.sample(range(1, total_seats + 1), count_for_match)
        base_p = matches_data[m_id - 1][4]
        match_dt = datetime.combine(matches_data[m_id - 1][2], datetime.min.time())

        idx = 0
        while idx < count_for_match:
            group_size = min(random.choices([1, 2, 3, 4], weights=[0.5, 0.3, 0.15, 0.05])[0], count_for_match - idx)
            user_id = random.randint(1, NUM_USERS)
            order_dt = match_dt - timedelta(days=random.randint(1, 10), hours=random.randint(1, 12))
            order_total = 0.0

            for g in range(group_size):
                s_id = chosen_seats[idx + g]
                cat_id = random.choices([1, 2, 3, 4], weights=cat_weights)[0]
                final_p = round(base_p * (1.0 - cat_discounts[cat_id]), 2)
                order_total += final_p
                ticket_counter += 1
                t_code = f"KFC26-M{m_id:02d}-S{s_id:05d}-{ticket_counter:06d}"

                tickets_batch.append((
                    order_id_counter, m_id, s_id, cat_id, final_p, t_code, order_dt
                ))

            orders_batch.append((user_id, order_dt, round(order_total, 2), "CONFIRMED"))
            payments_batch.append((
                order_id_counter,
                random.choice(["CARD", "IRIS", "APPLE_PAY", "CASH_BOXOFFICE"]),
                f"TXN-{order_id_counter:07d}-{random.randint(1000,9999)}",
                order_dt + timedelta(minutes=2)
            ))

            order_id_counter += 1
            idx += group_size

            if len(tickets_batch) >= 10000:
                cursor.executemany(
                    "INSERT INTO orders (user_id, order_date, total_amount, order_status) VALUES (%s, %s, %s, %s)",
                    orders_batch
                )
                cursor.executemany(
                    "INSERT INTO tickets (order_id, match_id, seat_id, category_id, final_price, ticket_code, issued_at) VALUES (%s, %s, %s, %s, %s, %s, %s)",
                    tickets_batch
                )
                cursor.executemany(
                    "INSERT INTO payments (order_id, payment_method, transaction_ref, paid_at) VALUES (%s, %s, %s, %s)",
                    payments_batch
                )
                mysql_conn.commit()
                orders_batch.clear()
                tickets_batch.clear()
                payments_batch.clear()

    if tickets_batch:
        cursor.executemany(
            "INSERT INTO orders (user_id, order_date, total_amount, order_status) VALUES (%s, %s, %s, %s)",
            orders_batch
        )
        cursor.executemany(
            "INSERT INTO tickets (order_id, match_id, seat_id, category_id, final_price, ticket_code, issued_at) VALUES (%s, %s, %s, %s, %s, %s, %s)",
            tickets_batch
        )
        cursor.executemany(
            "INSERT INTO payments (order_id, payment_method, transaction_ref, paid_at) VALUES (%s, %s, %s, %s)",
            payments_batch
        )
        mysql_conn.commit()

    # --- Παραγωγή 25.000 Search Logs στη MongoDB ---
    print(f"6. Παραγωγή {NUM_SEARCH_LOGS} εγγράφων στη συλλογή search_logs...")
    mongo_db["search_logs"].drop()
    search_docs = []
    for _ in range(NUM_SEARCH_LOGS):
        search_docs.append({
            "session_id": f"sess_{fake.hexify(text='^^^^^^^^')}",
            "user_id": random.choice([None, random.randint(1, NUM_USERS)]),
            "match_id": random.randint(1, NUM_MATCHES),
            "applied_filters": {
                "section": random.choice([None, "SEC-03", "SEC-04", "SEC-05", "SEC-06", "SEC-08"]),
                "has_roof": random.choice([True, False, None]),
                "visibility": random.choice(["άριστη", "καλή", None]),
                "wheelchair_access": random.choice([True, False, None]),
                "amenities": random.sample(possible_amenities, k=random.randint(0, 2)),
                "min_rating": random.choice([None, 3.5, 4.0, 4.5])
            },
            "results_count": random.randint(15, 2500),
            "execution_time_ms": random.randint(4, 48),
            "searched_at": datetime(2026, random.randint(9, 12), random.randint(1, 28), random.randint(8, 23), random.randint(0, 59))
        })
    mongo_db["search_logs"].insert_many(search_docs, ordered=False)
    mongo_db["search_logs"].create_index([("searched_at", ASCENDING)])

    print("\n--- ΟΛΟΚΛΗΡΩΣΗ ΕΙΣΑΓΩΓΗΣ ΔΕΔΟΜΕΝΩΝ ---")
    cursor.execute("SELECT COUNT(*) FROM tickets;")
    print(f"MySQL tickets: {cursor.fetchone()[0]} εγγραφές")
    cursor.execute("SELECT COUNT(*) FROM seats;")
    print(f"MySQL seats: {cursor.fetchone()[0]} εγγραφές")
    print(f"MongoDB seats_catalog: {mongo_db['seats_catalog'].count_documents({})} έγγραφα")
    print(f"MongoDB search_logs: {mongo_db['search_logs'].count_documents({})} έγγραφα")

    cursor.close()
    mysql_conn.close()
    mongo_client.close()


if __name__ == "__main__":
    generate_all_data()