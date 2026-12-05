-- =====================================================================
-- ParSUan NestFinder: PostgreSQL (Supabase) schema
-- database/supabase_schema.sql
-- Converted from database/db_project.sql (MySQL 8). 16 tables, 2 triggers, 1 view.
--
-- HOW TO RUN: Supabase dashboard -> SQL Editor -> paste this whole file -> Run.
--             Run it ONCE on an empty database, THEN run supabase_data.sql.
--             (To start over, drop the tables first; this file does not drop anything.)
--
-- WHAT CHANGED FROM MySQL (full explanation in README, "Changes from the Database project"):
--   INT AUTO_INCREMENT      -> SERIAL
--   TINYINT                 -> SMALLINT   (PostgreSQL has no TINYINT)
--   TINYINT(1)              -> BOOLEAN    (stays.confirmed_by_owner, notifications.is_read)
--   DECIMAL(p,s)            -> NUMERIC(p,s)
--   DEFAULT CURRENT_TIMESTAMP -> DEFAULT NOW()
--   ENGINE / CHARSET / COLLATE / backticks -> removed (MySQL-only)
--   chk_stays_confirmed, chk_notifications_read -> removed (a BOOLEAN is already only true/false)
--   Triggers -> rewritten in PL/pgSQL (same rules, same table names)
--   View v_property_distance -> rewritten with the haversine formula (no ST_Distance_Sphere in PostgreSQL)
--   Row Level Security enabled on every table (blocks Supabase's public Data API; Express still works)
-- =====================================================================

-- ---------------------------------------------------------------
-- B. TABLES (created in dependency order)
-- ---------------------------------------------------------------

-- users: Login account and role of every person using the system.
CREATE TABLE users (
  user_id SERIAL NOT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(10) NOT NULL,
  contact_no VARCHAR(20),
  status VARCHAR(10) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id),
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT chk_users_role CHECK (role IN ('Student','Owner','Admin')),
  CONSTRAINT chk_users_status CHECK (status IN ('Active','Suspended'))
);

-- students: Student profile of a user with the Student role.
CREATE TABLE students (
  student_id SERIAL NOT NULL,
  user_id INT NOT NULL,
  student_no VARCHAR(20) NOT NULL,
  course VARCHAR(100) NOT NULL,
  year_level SMALLINT NOT NULL,
  hometown VARCHAR(100),
  gender VARCHAR(10) NOT NULL,
  PRIMARY KEY (student_id),
  CONSTRAINT uq_students_user UNIQUE (user_id),
  CONSTRAINT uq_students_student_no UNIQUE (student_no),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_students_year CHECK (year_level BETWEEN 1 AND 5),
  CONSTRAINT chk_students_gender CHECK (gender IN ('Male','Female','Other'))
);

-- owners: Owner or caretaker profile of a user with the Owner role, with verification status.
CREATE TABLE owners (
  owner_id SERIAL NOT NULL,
  user_id INT NOT NULL,
  verification_status VARCHAR(10) NOT NULL DEFAULT 'Pending',
  id_proof_path VARCHAR(255),
  PRIMARY KEY (owner_id),
  CONSTRAINT uq_owners_user UNIQUE (user_id),
  CONSTRAINT fk_owners_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_owners_verification CHECK (verification_status IN ('Pending','Verified','Rejected'))
);

-- campuses: Campus coordinates used to compute distance to campus.
CREATE TABLE campuses (
  campus_id SERIAL NOT NULL,
  campus_name VARCHAR(150) NOT NULL,
  address VARCHAR(255) NOT NULL,
  latitude NUMERIC(9,6) NOT NULL,
  longitude NUMERIC(9,6) NOT NULL,
  PRIMARY KEY (campus_id),
  CONSTRAINT uq_campuses_name UNIQUE (campus_name),
  CONSTRAINT chk_campuses_lat CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT chk_campuses_lng CHECK (longitude BETWEEN -180 AND 180)
);

-- properties: Boarding house, dormitory, or apartment listing submitted by an owner. (MAJOR TABLE: full CRUD)
CREATE TABLE properties (
  property_id SERIAL NOT NULL,
  owner_id INT NOT NULL,
  campus_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  address VARCHAR(255) NOT NULL,
  latitude NUMERIC(9,6) NOT NULL,
  longitude NUMERIC(9,6) NOT NULL,
  landmark_directions TEXT,
  rules TEXT,
  curfew TIME,
  gender_policy VARCHAR(12) NOT NULL DEFAULT 'Mixed',
  description TEXT,
  status VARCHAR(10) NOT NULL DEFAULT 'Pending',
  PRIMARY KEY (property_id),
  CONSTRAINT fk_properties_owner FOREIGN KEY (owner_id) REFERENCES owners (owner_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_properties_campus FOREIGN KEY (campus_id) REFERENCES campuses (campus_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_properties_lat CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT chk_properties_lng CHECK (longitude BETWEEN -180 AND 180),
  CONSTRAINT chk_properties_gender CHECK (gender_policy IN ('Male Only','Female Only','Mixed')),
  CONSTRAINT chk_properties_status CHECK (status IN ('Pending','Approved','Rejected'))
);

-- rooms (weak entity, composite primary key): Room of a property with price and slots.
CREATE TABLE rooms (
  property_id INT NOT NULL,
  room_no VARCHAR(10) NOT NULL,
  room_type VARCHAR(15) NOT NULL,
  price NUMERIC(8,2) NOT NULL,
  total_slots SMALLINT NOT NULL,
  available_slots SMALLINT NOT NULL,
  PRIMARY KEY (property_id, room_no),
  CONSTRAINT fk_rooms_property FOREIGN KEY (property_id) REFERENCES properties (property_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_rooms_type CHECK (room_type IN ('Single Room','Shared Room','Bedspace','Apartment Unit')),
  CONSTRAINT chk_rooms_price CHECK (price > 0),
  CONSTRAINT chk_rooms_total CHECK (total_slots >= 1),
  CONSTRAINT chk_rooms_available CHECK (available_slots >= 0 AND available_slots <= total_slots)
);

-- inclusions: Lookup of services included in the rent (for example water, WiFi).
CREATE TABLE inclusions (
  inclusion_id SERIAL NOT NULL,
  inclusion_name VARCHAR(50) NOT NULL,
  PRIMARY KEY (inclusion_id),
  CONSTRAINT uq_inclusions_name UNIQUE (inclusion_name)
);

-- room_inclusions (associative entity): many-to-many link between rooms and inclusions.
CREATE TABLE room_inclusions (
  property_id INT NOT NULL,
  room_no VARCHAR(10) NOT NULL,
  inclusion_id INT NOT NULL,
  PRIMARY KEY (property_id, room_no, inclusion_id),
  CONSTRAINT fk_room_inclusions_room FOREIGN KEY (property_id, room_no) REFERENCES rooms (property_id, room_no) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_room_inclusions_inclusion FOREIGN KEY (inclusion_id) REFERENCES inclusions (inclusion_id) ON DELETE RESTRICT ON UPDATE CASCADE
);

-- property_photos (weak entity, composite primary key): Photos of a property.
CREATE TABLE property_photos (
  property_id INT NOT NULL,
  photo_no SMALLINT NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  PRIMARY KEY (property_id, photo_no),
  CONSTRAINT fk_photos_property FOREIGN KEY (property_id) REFERENCES properties (property_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_photos_no CHECK (photo_no >= 1)
);

-- favorites (associative entity): Properties saved by students.
CREATE TABLE favorites (
  favorite_id SERIAL NOT NULL,
  student_id INT NOT NULL,
  property_id INT NOT NULL,
  PRIMARY KEY (favorite_id),
  CONSTRAINT uq_favorites_student_property UNIQUE (student_id, property_id),
  CONSTRAINT fk_favorites_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_favorites_property FOREIGN KEY (property_id) REFERENCES properties (property_id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- inquiries (associative entity): Inquiry or reservation request sent by a student about a room.
CREATE TABLE inquiries (
  inquiry_id SERIAL NOT NULL,
  student_id INT NOT NULL,
  property_id INT NOT NULL,
  room_no VARCHAR(10) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'Pending',
  date_sent TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (inquiry_id),
  CONSTRAINT fk_inquiries_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_inquiries_room FOREIGN KEY (property_id, room_no) REFERENCES rooms (property_id, room_no) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_inquiries_status CHECK (status IN ('Pending','Accepted','Declined','Stayed'))
);

-- stays (associative entity): Stay of a student in a room, confirmed by the owner. Unlocks one review.
CREATE TABLE stays (
  stay_id SERIAL NOT NULL,
  student_id INT NOT NULL,
  property_id INT NOT NULL,
  room_no VARCHAR(10) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  confirmed_by_owner BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (stay_id),
  CONSTRAINT uq_stays_student_room_start UNIQUE (student_id, property_id, room_no, start_date),
  CONSTRAINT fk_stays_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_stays_room FOREIGN KEY (property_id, room_no) REFERENCES rooms (property_id, room_no) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_stays_dates CHECK (end_date >= start_date)
);

-- reports (associative entity): Report of wrong information or wrong map location filed by a student.
CREATE TABLE reports (
  report_id SERIAL NOT NULL,
  student_id INT NOT NULL,
  property_id INT NOT NULL,
  report_type VARCHAR(20) NOT NULL,
  details TEXT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'Open',
  PRIMARY KEY (report_id),
  CONSTRAINT fk_reports_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_reports_property FOREIGN KEY (property_id) REFERENCES properties (property_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_reports_type CHECK (report_type IN ('Wrong Information','Wrong Location')),
  CONSTRAINT chk_reports_status CHECK (status IN ('Open','Resolved','Dismissed'))
);

-- reviews: Verified review written by a student for a confirmed stay.
CREATE TABLE reviews (
  review_id SERIAL NOT NULL,
  stay_id INT NOT NULL,
  cleanliness SMALLINT NOT NULL,
  safety SMALLINT NOT NULL,
  value_rating SMALLINT NOT NULL,
  owner_rating SMALLINT NOT NULL,
  review_text TEXT,
  date_posted TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (review_id),
  CONSTRAINT uq_reviews_stay UNIQUE (stay_id),
  CONSTRAINT fk_reviews_stay FOREIGN KEY (stay_id) REFERENCES stays (stay_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_reviews_cleanliness CHECK (cleanliness BETWEEN 1 AND 5),
  CONSTRAINT chk_reviews_safety CHECK (safety BETWEEN 1 AND 5),
  CONSTRAINT chk_reviews_value CHECK (value_rating BETWEEN 1 AND 5),
  CONSTRAINT chk_reviews_owner CHECK (owner_rating BETWEEN 1 AND 5)
);

-- review_replies (weak entity, composite primary key): Owner reply to a review.
CREATE TABLE review_replies (
  review_id INT NOT NULL,
  reply_no SMALLINT NOT NULL,
  owner_id INT NOT NULL,
  reply_text TEXT NOT NULL,
  PRIMARY KEY (review_id, reply_no),
  CONSTRAINT uq_review_replies_one_per_review UNIQUE (review_id),
  CONSTRAINT fk_replies_review FOREIGN KEY (review_id) REFERENCES reviews (review_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_replies_owner FOREIGN KEY (owner_id) REFERENCES owners (owner_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_replies_no CHECK (reply_no >= 1)
);

-- notifications: Notification message addressed to a user.
CREATE TABLE notifications (
  notification_id SERIAL NOT NULL,
  user_id INT NOT NULL,
  message VARCHAR(255) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  date_created TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (notification_id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ---------------------------------------------------------------
-- C. BUSINESS RULE TRIGGERS AND VIEW (rewritten for PostgreSQL)
-- ---------------------------------------------------------------
-- Rule: only students with a stay confirmed by the owner can post a review;
--       only the owner of the property can reply.
-- (MySQL used SIGNAL SQLSTATE '45000'; PostgreSQL uses RAISE EXCEPTION.)

CREATE FUNCTION fn_reviews_require_confirmed_stay() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_confirmed BOOLEAN;
BEGIN
  SELECT confirmed_by_owner INTO v_confirmed FROM stays WHERE stay_id = NEW.stay_id;
  IF v_confirmed IS NULL OR v_confirmed = FALSE THEN
    RAISE EXCEPTION 'A review can only be posted for a stay confirmed by the owner.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_reviews_require_confirmed_stay
BEFORE INSERT ON reviews
FOR EACH ROW EXECUTE FUNCTION fn_reviews_require_confirmed_stay();

CREATE FUNCTION fn_replies_owner_of_property() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_owner INT;
BEGIN
  SELECT p.owner_id INTO v_owner
  FROM reviews rv
  JOIN stays s ON s.stay_id = rv.stay_id
  JOIN properties p ON p.property_id = s.property_id
  WHERE rv.review_id = NEW.review_id;
  IF v_owner IS NULL OR v_owner <> NEW.owner_id THEN
    RAISE EXCEPTION 'Only the owner of the reviewed property can reply to a review.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_replies_owner_of_property
BEFORE INSERT ON review_replies
FOR EACH ROW EXECUTE FUNCTION fn_replies_owner_of_property();

-- Distance to campus in km, computed from coordinates (not stored).
-- MySQL used ST_Distance_Sphere (earth radius 6,370,986 m). PostgreSQL has no equivalent without
-- the PostGIS extension, so the same spherical distance is computed with the haversine formula.
-- security_invoker = true makes the view respect Row Level Security (PostgreSQL 15+, used by Supabase).
CREATE OR REPLACE VIEW v_property_distance
WITH (security_invoker = true) AS
SELECT p.property_id,
       p.name AS property_name,
       p.owner_id,
       p.status,
       p.gender_policy,
       p.curfew,
       c.campus_id,
       c.campus_name,
       ROUND((
         2 * 6370986 * asin(LEAST(1, sqrt(
           power(sin(radians((c.latitude::double precision - p.latitude::double precision) / 2)), 2)
           + cos(radians(p.latitude::double precision)) * cos(radians(c.latitude::double precision))
             * power(sin(radians((c.longitude::double precision - p.longitude::double precision) / 2)), 2)
         ))) / 1000
       )::numeric, 2) AS distance_km
FROM properties p
JOIN campuses c ON c.campus_id = p.campus_id;

-- ---------------------------------------------------------------
-- D. SECURITY: lock every table from Supabase's public Data API.
-- No policies are created, so the anon/authenticated roles get no rows.
-- The Express API connects with the database owner role (through the pooler) and keeps full access.
-- ---------------------------------------------------------------
ALTER TABLE users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE students         ENABLE ROW LEVEL SECURITY;
ALTER TABLE owners           ENABLE ROW LEVEL SECURITY;
ALTER TABLE campuses         ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties       ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms            ENABLE ROW LEVEL SECURITY;
ALTER TABLE inclusions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_inclusions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_photos  ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites        ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries        ENABLE ROW LEVEL SECURITY;
ALTER TABLE stays            ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports          ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews          ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_replies   ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications    ENABLE ROW LEVEL SECURITY;
