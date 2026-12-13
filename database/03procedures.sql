USE kastoria_fc;
DELIMITER //

-- NOTE (DB Team): Το FOR UPDATE αποτρέπει το double-booking όταν 2+ χρήστες
-- πατάνε κράτηση το ίδιο millisecond.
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

  SELECT total_capacity, season_tickets_sold
    INTO v_total, v_season_sold
    FROM stadium_config
   WHERE id = 1
     FOR UPDATE;

  SELECT COALESCE(MAX(match_tickets_sold), 0)
    INTO v_max_match_sold
    FROM matches
     FOR UPDATE;

  IF p_qty <= 0 OR (v_season_sold + p_qty + v_max_match_sold) > v_total THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'NOT_ENOUGH_SEASON_CAPACITY';
  ELSE
    UPDATE stadium_config
       SET season_tickets_sold = season_tickets_sold + p_qty
     WHERE id = 1;

    INSERT INTO season_tickets (buyer_name, buyer_email, quantity)
    VALUES (p_buyer_name, p_buyer_email, p_qty);

    COMMIT;
  END IF;
END //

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

  SELECT total_capacity, season_tickets_sold
    INTO v_total, v_season_sold
    FROM stadium_config
   WHERE id = 1;

  SELECT match_tickets_sold
    INTO v_match_sold
    FROM matches
   WHERE id = p_match_id
     FOR UPDATE;

  IF v_match_sold IS NULL THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'MATCH_NOT_FOUND';
  ELSEIF p_qty <= 0 OR (v_season_sold + v_match_sold + p_qty) > v_total THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'NOT_ENOUGH_MATCH_TICKETS';
  ELSE
    UPDATE matches
       SET match_tickets_sold = match_tickets_sold + p_qty
     WHERE id = p_match_id;

    INSERT INTO match_bookings (match_id, buyer_name, buyer_email, quantity)
    VALUES (p_match_id, p_buyer_name, p_buyer_email, p_qty);

    COMMIT;
  END IF;
END //

DELIMITER ;
