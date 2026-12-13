USE kastoria_fc;

INSERT INTO stadium_config (id, stadium_name, total_capacity, season_tickets_sold, season_ticket_price)
VALUES (1, 'Kastoria Municipal Stadium', 8000, 0, 80.00)
ON DUPLICATE KEY UPDATE stadium_name = VALUES(stadium_name);

-- NOTE (Team): traffic_weight 4 -> 1 δείχνει την ένταση ζήτησης ανά αγωνιστική
INSERT INTO matches (opponent, opponent_logo, match_date, kickoff_time, match_tickets_sold, traffic_weight, ticket_price)
VALUES
  ('Μακεδονικός Σιάτιστας', '/frontend/Public/img/Μακεδονικός_Σιάτιστας.svg.webp', '2027-01-03', '18:00', 0, 4, 10.00),
  ('Αναγέννηση Άρτας',      '/frontend/Public/img/Anagenisi_Arta_logo.png',      '2027-01-10', '20:00', 0, 3, 10.00),
  ('ΠΑΣ Γιάννινα',          '/frontend/Public/img/PAS_Giannina_emblem_2017.png',       '2027-01-17', '17:00', 0, 2, 10.00),
  ('Βέροια FC',             '/frontend/Public/img/ΠΣ_Βέροια.svg',     '2027-01-24', '21:00', 0, 1, 10.00);
