-- =====================================================================
-- ParSUan NestFinder: Boarding House Finder with Verified Reviews and
-- Property Management for Partido State University - Goa Campus Students
-- DATABASE_IMPLEMENTATION.sql
-- Platform : MySQL 8.0.16 or later, InnoDB (CHECK constraints are enforced from 8.0.16)
-- Contents : A. Database   B. Tables (BCNF schema, 16 tables)   C. Business rule
--            triggers and view   D. Sample data (fictional)   E. Task 4 analytical queries
-- Run order: run this whole file once with the mysql client or MySQL Workbench.
--            Then (optional) run PERFORMANCE_TEST_DATA.sql and PERFORMANCE_TUNING.sql.
-- Notes    : All names, emails, addresses, and campus coordinates in the sample data are
--            fictional or approximate and must be replaced with real data before use.
--            Distance to campus is computed from coordinates and is not stored.
-- =====================================================================

-- ---------------------------------------------------------------
-- A. DATABASE
-- ---------------------------------------------------------------
DROP DATABASE IF EXISTS parsuan_nestfinder;
CREATE DATABASE parsuan_nestfinder CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE parsuan_nestfinder;

-- ---------------------------------------------------------------
-- B. TABLES (created in dependency order)
-- ---------------------------------------------------------------
-- users: Login account and role of every person using the system.
CREATE TABLE users (
  user_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(10) NOT NULL,
  contact_no VARCHAR(20),
  status VARCHAR(10) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT chk_users_role CHECK (role IN ('Student','Owner','Admin')),
  CONSTRAINT chk_users_status CHECK (status IN ('Active','Suspended'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- students: Student profile of a user with the Student role.
CREATE TABLE students (
  student_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  student_no VARCHAR(20) NOT NULL,
  course VARCHAR(100) NOT NULL,
  year_level TINYINT NOT NULL,
  hometown VARCHAR(100),
  gender VARCHAR(10) NOT NULL,
  PRIMARY KEY (student_id),
  CONSTRAINT uq_students_user UNIQUE (user_id),
  CONSTRAINT uq_students_student_no UNIQUE (student_no),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_students_year CHECK (year_level BETWEEN 1 AND 5),
  CONSTRAINT chk_students_gender CHECK (gender IN ('Male','Female','Other'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- owners: Owner or caretaker profile of a user with the Owner role, with verification status.
CREATE TABLE owners (
  owner_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  verification_status VARCHAR(10) NOT NULL DEFAULT 'Pending',
  id_proof_path VARCHAR(255),
  PRIMARY KEY (owner_id),
  CONSTRAINT uq_owners_user UNIQUE (user_id),
  CONSTRAINT fk_owners_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_owners_verification CHECK (verification_status IN ('Pending','Verified','Rejected'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- campuses: Campus coordinates used to compute distance to campus.
CREATE TABLE campuses (
  campus_id INT NOT NULL AUTO_INCREMENT,
  campus_name VARCHAR(150) NOT NULL,
  address VARCHAR(255) NOT NULL,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
  PRIMARY KEY (campus_id),
  CONSTRAINT uq_campuses_name UNIQUE (campus_name),
  CONSTRAINT chk_campuses_lat CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT chk_campuses_lng CHECK (longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- properties: Boarding house, dormitory, or apartment listing submitted by an owner.
CREATE TABLE properties (
  property_id INT NOT NULL AUTO_INCREMENT,
  owner_id INT NOT NULL,
  campus_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  address VARCHAR(255) NOT NULL,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- rooms (weak entity, composite primary key): Room of a property with price and slots. Identified by property and room number.
CREATE TABLE rooms (
  property_id INT NOT NULL,
  room_no VARCHAR(10) NOT NULL,
  room_type VARCHAR(15) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  total_slots SMALLINT NOT NULL,
  available_slots SMALLINT NOT NULL,
  PRIMARY KEY (property_id, room_no),
  CONSTRAINT fk_rooms_property FOREIGN KEY (property_id) REFERENCES properties (property_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_rooms_type CHECK (room_type IN ('Single Room','Shared Room','Bedspace','Apartment Unit')),
  CONSTRAINT chk_rooms_price CHECK (price > 0),
  CONSTRAINT chk_rooms_total CHECK (total_slots >= 1),
  CONSTRAINT chk_rooms_available CHECK (available_slots >= 0 AND available_slots <= total_slots)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- inclusions: Lookup of services included in the rent (for example water, WiFi).
CREATE TABLE inclusions (
  inclusion_id INT NOT NULL AUTO_INCREMENT,
  inclusion_name VARCHAR(50) NOT NULL,
  PRIMARY KEY (inclusion_id),
  CONSTRAINT uq_inclusions_name UNIQUE (inclusion_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- room_inclusions (associative entity): Resolves the many-to-many link between rooms and inclusions.
CREATE TABLE room_inclusions (
  property_id INT NOT NULL,
  room_no VARCHAR(10) NOT NULL,
  inclusion_id INT NOT NULL,
  PRIMARY KEY (property_id, room_no, inclusion_id),
  CONSTRAINT fk_room_inclusions_room FOREIGN KEY (property_id, room_no) REFERENCES rooms (property_id, room_no) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_room_inclusions_inclusion FOREIGN KEY (inclusion_id) REFERENCES inclusions (inclusion_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- property_photos (weak entity, composite primary key): Photos of a property. Identified by property and photo number.
CREATE TABLE property_photos (
  property_id INT NOT NULL,
  photo_no SMALLINT NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  PRIMARY KEY (property_id, photo_no),
  CONSTRAINT fk_photos_property FOREIGN KEY (property_id) REFERENCES properties (property_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_photos_no CHECK (photo_no >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- favorites (associative entity): Properties saved by students (students and properties, many-to-many).
CREATE TABLE favorites (
  favorite_id INT NOT NULL AUTO_INCREMENT,
  student_id INT NOT NULL,
  property_id INT NOT NULL,
  PRIMARY KEY (favorite_id),
  CONSTRAINT uq_favorites_student_property UNIQUE (student_id, property_id),
  CONSTRAINT fk_favorites_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_favorites_property FOREIGN KEY (property_id) REFERENCES properties (property_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- inquiries (associative entity): Inquiry or reservation request sent by a student about a room.
CREATE TABLE inquiries (
  inquiry_id INT NOT NULL AUTO_INCREMENT,
  student_id INT NOT NULL,
  property_id INT NOT NULL,
  room_no VARCHAR(10) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'Pending',
  date_sent TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (inquiry_id),
  CONSTRAINT fk_inquiries_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_inquiries_room FOREIGN KEY (property_id, room_no) REFERENCES rooms (property_id, room_no) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_inquiries_status CHECK (status IN ('Pending','Accepted','Declined','Stayed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- stays (associative entity): Stay of a student in a room, confirmed by the owner. Unlocks one review.
CREATE TABLE stays (
  stay_id INT NOT NULL AUTO_INCREMENT,
  student_id INT NOT NULL,
  property_id INT NOT NULL,
  room_no VARCHAR(10) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  confirmed_by_owner TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (stay_id),
  CONSTRAINT uq_stays_student_room_start UNIQUE (student_id, property_id, room_no, start_date),
  CONSTRAINT fk_stays_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_stays_room FOREIGN KEY (property_id, room_no) REFERENCES rooms (property_id, room_no) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_stays_dates CHECK (end_date >= start_date),
  CONSTRAINT chk_stays_confirmed CHECK (confirmed_by_owner IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- reports (associative entity): Report of wrong information or wrong map location filed by a student.
CREATE TABLE reports (
  report_id INT NOT NULL AUTO_INCREMENT,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- reviews: Verified review written by a student for a confirmed stay.
CREATE TABLE reviews (
  review_id INT NOT NULL AUTO_INCREMENT,
  stay_id INT NOT NULL,
  cleanliness TINYINT NOT NULL,
  safety TINYINT NOT NULL,
  value_rating TINYINT NOT NULL,
  owner_rating TINYINT NOT NULL,
  review_text TEXT,
  date_posted TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (review_id),
  CONSTRAINT uq_reviews_stay UNIQUE (stay_id),
  CONSTRAINT fk_reviews_stay FOREIGN KEY (stay_id) REFERENCES stays (stay_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_reviews_cleanliness CHECK (cleanliness BETWEEN 1 AND 5),
  CONSTRAINT chk_reviews_safety CHECK (safety BETWEEN 1 AND 5),
  CONSTRAINT chk_reviews_value CHECK (value_rating BETWEEN 1 AND 5),
  CONSTRAINT chk_reviews_owner CHECK (owner_rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- review_replies (weak entity, composite primary key): Owner reply to a review. Identified by review and reply number.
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- notifications: Notification message addressed to a user.
CREATE TABLE notifications (
  notification_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  message VARCHAR(255) NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  date_created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (notification_id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_notifications_read CHECK (is_read IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- C. BUSINESS RULE TRIGGERS AND VIEW
-- ---------------------------------------------------------------
-- Rule: only students with a stay confirmed by the owner can post a review; only the owner of the property can reply.
DELIMITER $$

CREATE TRIGGER trg_reviews_require_confirmed_stay
BEFORE INSERT ON reviews
FOR EACH ROW
BEGIN
  DECLARE v_confirmed TINYINT;
  SELECT confirmed_by_owner INTO v_confirmed FROM stays WHERE stay_id = NEW.stay_id;
  IF v_confirmed IS NULL OR v_confirmed = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A review can only be posted for a stay confirmed by the owner.';
  END IF;
END$$

CREATE TRIGGER trg_replies_owner_of_property
BEFORE INSERT ON review_replies
FOR EACH ROW
BEGIN
  DECLARE v_owner INT;
  SELECT p.owner_id INTO v_owner
  FROM reviews rv
  JOIN stays s ON s.stay_id = rv.stay_id
  JOIN properties p ON p.property_id = s.property_id
  WHERE rv.review_id = NEW.review_id;
  IF v_owner IS NULL OR v_owner <> NEW.owner_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Only the owner of the reviewed property can reply to a review.';
  END IF;
END$$

DELIMITER ;

-- Distance to campus is computed (in km) from coordinates. ST_Distance_Sphere expects POINT(longitude, latitude).
CREATE OR REPLACE VIEW v_property_distance AS
SELECT p.property_id,
       p.name AS property_name,
       p.owner_id,
       p.status,
       p.gender_policy,
       p.curfew,
       c.campus_id,
       c.campus_name,
       ROUND(ST_Distance_Sphere(POINT(p.longitude, p.latitude),
                                POINT(c.longitude, c.latitude)) / 1000, 2) AS distance_km
FROM properties p
JOIN campuses c ON c.campus_id = p.campus_id;

-- ---------------------------------------------------------------
-- D. SAMPLE DATA (fictional; inserted in dependency order)
-- ---------------------------------------------------------------
INSERT INTO users (user_id, name, email, password_hash, role, contact_no, status, created_at) VALUES
  (1, 'Admin Account', 'admin@nestfinder.example', 'sample_hash_not_for_real_use', 'Admin', '09170000001', 'Active', '2026-06-01 08:00:00'),
  (2, 'Rosa Dela Cruz', 'rosa.delacruz@example.com', 'sample_hash_not_for_real_use', 'Owner', '09171110001', 'Active', '2026-06-02 09:00:00'),
  (3, 'Eduardo Mercado', 'eduardo.mercado@example.com', 'sample_hash_not_for_real_use', 'Owner', '09171110002', 'Active', '2026-06-02 09:30:00'),
  (4, 'Lourdes Bautista', 'lourdes.bautista@example.com', 'sample_hash_not_for_real_use', 'Owner', '09171110003', 'Active', '2026-06-03 10:00:00'),
  (5, 'Maria Santos', 'maria.santos@example.com', 'sample_hash_not_for_real_use', 'Student', '09182220001', 'Active', '2026-06-05 08:15:00'),
  (6, 'Juan Reyes', 'juan.reyes@example.com', 'sample_hash_not_for_real_use', 'Student', '09182220002', 'Active', '2026-06-05 08:45:00'),
  (7, 'Ana Villanueva', 'ana.villanueva@example.com', 'sample_hash_not_for_real_use', 'Student', '09182220003', 'Active', '2026-06-06 13:00:00'),
  (8, 'Carlo Dizon', 'carlo.dizon@example.com', 'sample_hash_not_for_real_use', 'Student', '09182220004', 'Active', '2026-06-06 14:20:00'),
  (9, 'Bea Navarro', 'bea.navarro@example.com', 'sample_hash_not_for_real_use', 'Student', '09182220005', 'Active', '2026-06-07 09:10:00'),
  (10, 'Paolo Garcia', 'paolo.garcia@example.com', 'sample_hash_not_for_real_use', 'Student', '09182220006', 'Active', '2026-06-07 10:40:00'),
  (11, 'Liza Ramos', 'liza.ramos@example.com', 'sample_hash_not_for_real_use', 'Student', '09182220007', 'Active', '2026-06-08 11:05:00'),
  (12, 'Miguel Torres', 'miguel.torres@example.com', 'sample_hash_not_for_real_use', 'Student', '09182220008', 'Suspended', '2026-06-08 15:30:00');

INSERT INTO owners (owner_id, user_id, verification_status, id_proof_path) VALUES
  (1, 2, 'Verified', 'uploads/proof/owner1.jpg'),
  (2, 3, 'Verified', 'uploads/proof/owner2.jpg'),
  (3, 4, 'Pending', 'uploads/proof/owner3.jpg');

INSERT INTO students (student_id, user_id, student_no, course, year_level, hometown, gender) VALUES
  (1, 5, '2023-0001', 'BS Information Technology', 3, 'Sagnay', 'Female'),
  (2, 6, '2023-0002', 'BS Information Technology', 3, 'Tigaon', 'Male'),
  (3, 7, '2024-0101', 'BS Information Technology', 2, 'Lagonoy', 'Female'),
  (4, 8, '2024-0102', 'BS Education', 2, 'Caramoan', 'Male'),
  (5, 9, '2025-0201', 'BS Business Administration', 1, 'Garchitorena', 'Female'),
  (6, 10, '2025-0202', 'BS Information Technology', 1, 'Presentacion', 'Male'),
  (7, 11, '2022-0050', 'BS Criminology', 4, 'Tinambac', 'Female'),
  (8, 12, '2022-0051', 'BS Education', 4, 'Siruma', 'Male');

INSERT INTO campuses (campus_id, campus_name, address, latitude, longitude) VALUES
  (1, 'Partido State University - Goa Campus', 'Goa, Camarines Sur', 13.7, 123.5);

INSERT INTO properties (property_id, owner_id, campus_id, name, address, latitude, longitude, landmark_directions, rules, curfew, gender_policy, description, status) VALUES
  (1, 1, 1, 'Sunrise Boarding House', 'Sample Street 1, Goa, Camarines Sur', 13.7015, 123.499, 'Beside the chapel, second gate, green house.', 'No smoking inside. Visitors until 8 PM.', '22:00:00', 'Mixed', 'Boarding house near the campus gate.', 'Approved'),
  (2, 1, 1, 'Ligaya Dormitory', 'Sample Street 2, Goa, Camarines Sur', 13.703, 123.5025, 'Across the sari-sari store, white two-storey building.', 'Female boarders only. Quiet hours after 9 PM.', '21:00:00', 'Female Only', 'Dormitory for female students.', 'Approved'),
  (3, 2, 1, 'Mercado Apartments', 'Sample Street 3, Goa, Camarines Sur', 13.71, 123.508, 'Third lane after the market, blue gate.', 'Pets are not allowed.', NULL, 'Mixed', 'Apartment units for groups of students.', 'Approved'),
  (4, 2, 1, 'Eduardo Bedspace Rooms', 'Sample Street 4, Goa, Camarines Sur', 13.6985, 123.4945, 'Beside the basketball court, yellow house.', 'Male boarders only. Curfew is strictly followed.', '21:30:00', 'Male Only', 'Affordable bedspaces.', 'Approved'),
  (5, 3, 1, 'New Haven Rooms', 'Sample Street 5, Goa, Camarines Sur', 13.707, 123.497, 'Behind the gas station.', 'Rules to be provided.', NULL, 'Mixed', 'Listing waiting for admin verification.', 'Pending');

INSERT INTO rooms (property_id, room_no, room_type, price, total_slots, available_slots) VALUES
  (1, '101', 'Single Room', 2500.00, 1, 0),
  (1, '102', 'Shared Room', 1800.00, 4, 2),
  (1, '103', 'Bedspace', 1200.00, 6, 3),
  (2, 'A1', 'Shared Room', 2000.00, 4, 1),
  (2, 'A2', 'Single Room', 3000.00, 1, 1),
  (3, 'U1', 'Apartment Unit', 6500.00, 4, 4),
  (3, 'U2', 'Single Room', 3500.00, 1, 0),
  (4, 'B1', 'Bedspace', 1000.00, 8, 5),
  (4, 'B2', 'Shared Room', 1500.00, 3, 2),
  (5, 'N1', 'Single Room', 2800.00, 1, 1);

INSERT INTO inclusions (inclusion_id, inclusion_name) VALUES
  (1, 'Water'),
  (2, 'Electricity'),
  (3, 'WiFi'),
  (4, 'Own Comfort Room'),
  (5, 'Cooking Allowed');

INSERT INTO room_inclusions (property_id, room_no, inclusion_id) VALUES
  (1, '101', 1),
  (1, '101', 2),
  (1, '101', 3),
  (1, '101', 4),
  (1, '102', 1),
  (1, '102', 2),
  (1, '102', 3),
  (1, '103', 1),
  (1, '103', 2),
  (2, 'A1', 1),
  (2, 'A1', 2),
  (2, 'A1', 3),
  (2, 'A1', 5),
  (2, 'A2', 1),
  (2, 'A2', 2),
  (2, 'A2', 3),
  (2, 'A2', 4),
  (3, 'U1', 1),
  (3, 'U1', 2),
  (3, 'U1', 3),
  (3, 'U1', 4),
  (3, 'U1', 5),
  (3, 'U2', 1),
  (3, 'U2', 2),
  (3, 'U2', 4),
  (4, 'B1', 1),
  (4, 'B1', 2),
  (4, 'B2', 1),
  (4, 'B2', 2),
  (4, 'B2', 3),
  (5, 'N1', 1),
  (5, 'N1', 2);

INSERT INTO property_photos (property_id, photo_no, file_path) VALUES
  (1, 1, 'uploads/properties/1/1.jpg'),
  (1, 2, 'uploads/properties/1/2.jpg'),
  (2, 1, 'uploads/properties/2/1.jpg'),
  (3, 1, 'uploads/properties/3/1.jpg'),
  (3, 2, 'uploads/properties/3/2.jpg'),
  (4, 1, 'uploads/properties/4/1.jpg');

INSERT INTO favorites (favorite_id, student_id, property_id) VALUES
  (1, 1, 1),
  (2, 1, 2),
  (3, 2, 1),
  (4, 2, 3),
  (5, 3, 2),
  (6, 4, 4),
  (7, 5, 3),
  (8, 5, 1),
  (9, 6, 4),
  (10, 7, 2);

INSERT INTO inquiries (inquiry_id, student_id, property_id, room_no, message, status, date_sent) VALUES
  (1, 1, 1, '102', 'Is a shared room slot still available for August?', 'Stayed', '2025-07-20 09:15:00'),
  (2, 2, 3, 'U1', 'We are three students looking for an apartment unit.', 'Stayed', '2025-07-22 14:30:00'),
  (3, 3, 2, 'A1', 'Is there a curfew for the dormitory?', 'Stayed', '2025-07-25 10:00:00'),
  (4, 4, 4, 'B1', 'May I reserve a bedspace for the coming semester?', 'Stayed', '2025-08-01 16:45:00'),
  (5, 5, 1, '103', 'Are visitors allowed?', 'Accepted', '2026-07-10 11:20:00'),
  (6, 6, 4, 'B2', 'Is WiFi available in the shared room?', 'Stayed', '2026-07-15 13:05:00'),
  (7, 7, 2, 'A2', 'Is the single room still available?', 'Declined', '2026-07-18 09:40:00'),
  (8, 8, 3, 'U2', 'Can I view the room this weekend?', 'Pending', '2026-08-02 15:10:00'),
  (9, 1, 2, 'A1', 'Do you have a slot for next semester?', 'Pending', '2026-10-05 08:30:00'),
  (10, 3, 1, '102', 'Is the price negotiable?', 'Pending', '2026-10-12 17:00:00'),
  (11, 5, 4, 'B1', 'Do you accept a one-month deposit?', 'Accepted', '2026-09-20 12:00:00'),
  (12, 2, 1, '101', 'Is the single room available in January?', 'Pending', '2026-10-28 10:10:00');

INSERT INTO stays (stay_id, student_id, property_id, room_no, start_date, end_date, confirmed_by_owner) VALUES
  (1, 1, 1, '102', '2025-08-10', '2026-05-31', 1),
  (2, 2, 3, 'U1', '2025-08-15', '2026-05-31', 1),
  (3, 3, 2, 'A1', '2025-08-20', '2026-05-31', 1),
  (4, 4, 4, 'B1', '2025-08-25', '2026-05-31', 1),
  (5, 6, 4, 'B2', '2026-08-01', '2027-05-31', 1),
  (6, 5, 1, '103', '2026-08-05', '2027-05-31', 0);

INSERT INTO reviews (review_id, stay_id, cleanliness, safety, value_rating, owner_rating, review_text, date_posted) VALUES
  (1, 1, 4, 5, 4, 5, 'Clean rooms and a responsive owner.', '2026-06-05 10:00:00'),
  (2, 2, 3, 4, 4, 4, 'Spacious unit, a bit far from the campus gate.', '2026-06-08 14:20:00'),
  (3, 3, 5, 5, 4, 5, 'Quiet and safe dormitory.', '2026-06-10 09:30:00'),
  (4, 4, 3, 3, 5, 4, 'Very affordable bedspace.', '2026-06-12 18:45:00');

INSERT INTO review_replies (review_id, reply_no, owner_id, reply_text) VALUES
  (1, 1, 1, 'Thank you for staying with us.'),
  (2, 1, 2, 'Thank you for the feedback. We will consider the distance when advising future tenants.'),
  (3, 1, 1, 'We are glad you felt safe and comfortable.');

INSERT INTO reports (report_id, student_id, property_id, report_type, details, status) VALUES
  (1, 2, 3, 'Wrong Location', 'The pin is placed about one street away from the apartment.', 'Open'),
  (2, 4, 2, 'Wrong Information', 'The listed curfew is different from what the owner told me.', 'Resolved'),
  (3, 6, 4, 'Wrong Location', 'The map pin points to the basketball court.', 'Dismissed');

INSERT INTO notifications (notification_id, user_id, message, is_read, date_created) VALUES
  (1, 2, 'New inquiry received for Sunrise Boarding House, room 102.', 1, '2026-10-12 17:00:05'),
  (2, 9, 'Your inquiry about room 103 was accepted by the owner.', 0, '2026-07-11 09:00:00'),
  (3, 5, 'Your stay at Sunrise Boarding House was confirmed. You can now write a review.', 1, '2026-05-31 08:00:00'),
  (4, 1, 'A new listing is waiting for verification: New Haven Rooms.', 0, '2026-10-20 09:00:00'),
  (5, 3, 'A student reported a wrong map location for Mercado Apartments.', 0, '2026-10-21 11:30:00'),
  (6, 10, 'Your inquiry about room B2 was accepted by the owner.', 1, '2026-07-16 10:00:00');

-- ---------------------------------------------------------------
-- E. TASK 4 ANALYTICAL QUERIES
-- ---------------------------------------------------------------
-- The official guide mentions Task 4 analytical queries but does not list their requirements.
-- Queries below follow the reports and statistics in the approved project plan. Confirm with the instructor.

-- Q1. Listings per campus and status
-- Question: How many listings does each campus have, grouped by verification status?
SELECT c.campus_name, p.status, COUNT(*) AS listing_count
FROM properties p
JOIN campuses c ON c.campus_id = p.campus_id
GROUP BY c.campus_id, c.campus_name, p.status
ORDER BY c.campus_name, p.status;

-- Q2. Average room price per room type
-- Question: What are the number of rooms and the average, lowest, and highest price for each room type?
SELECT room_type,
       COUNT(*) AS room_count,
       ROUND(AVG(price), 2) AS avg_price,
       MIN(price) AS min_price,
       MAX(price) AS max_price
FROM rooms
GROUP BY room_type
ORDER BY avg_price;

-- Q3. Occupancy per approved property
-- Question: What is the occupancy rate of each approved property based on total and available slots?
SELECT p.property_id, p.name,
       SUM(r.total_slots) AS total_slots,
       SUM(r.available_slots) AS available_slots,
       ROUND(100 * (SUM(r.total_slots) - SUM(r.available_slots)) / SUM(r.total_slots), 1) AS occupancy_pct
FROM properties p
JOIN rooms r ON r.property_id = p.property_id
WHERE p.status = 'Approved'
GROUP BY p.property_id, p.name
ORDER BY occupancy_pct DESC, p.name;

-- Q4. Inquiries per month
-- Question: How many inquiries were sent each month in 2026, and how many were accepted?
SELECT DATE_FORMAT(date_sent, '%Y-%m') AS inquiry_month,
       COUNT(*) AS inquiries,
       SUM(status = 'Accepted') AS accepted
FROM inquiries
WHERE date_sent >= '2026-01-01' AND date_sent < '2027-01-01'
GROUP BY DATE_FORMAT(date_sent, '%Y-%m')
ORDER BY inquiry_month;

-- Q5. Inquiries by distance band (area)
-- Question: Which distance-to-campus bands receive the most inquiries?
SELECT CASE WHEN d.distance_km < 0.5 THEN '1. Under 0.5 km'
            WHEN d.distance_km < 1.0 THEN '2. 0.5 to under 1 km'
            WHEN d.distance_km < 2.0 THEN '3. 1 to under 2 km'
            ELSE '4. 2 km and farther' END AS distance_band,
       COUNT(i.inquiry_id) AS inquiries,
       COUNT(DISTINCT d.property_id) AS properties_with_inquiries
FROM v_property_distance d
JOIN inquiries i ON i.property_id = d.property_id
GROUP BY distance_band
ORDER BY inquiries DESC, distance_band;

-- Q6. Most favorited properties
-- Question: Which properties are saved as favorites by the most students?
SELECT p.property_id, p.name, COUNT(f.favorite_id) AS times_saved
FROM properties p
LEFT JOIN favorites f ON f.property_id = p.property_id
GROUP BY p.property_id, p.name
ORDER BY times_saved DESC, p.name
LIMIT 5;

-- Q7. Average verified ratings per property
-- Question: What are the average ratings of each property from verified reviews?
SELECT p.property_id, p.name,
       COUNT(rv.review_id) AS review_count,
       ROUND(AVG(rv.cleanliness), 2) AS avg_cleanliness,
       ROUND(AVG(rv.safety), 2) AS avg_safety,
       ROUND(AVG(rv.value_rating), 2) AS avg_value,
       ROUND(AVG(rv.owner_rating), 2) AS avg_owner,
       ROUND(AVG((rv.cleanliness + rv.safety + rv.value_rating + rv.owner_rating) / 4), 2) AS overall
FROM reviews rv
JOIN stays s ON s.stay_id = rv.stay_id
JOIN properties p ON p.property_id = s.property_id
GROUP BY p.property_id, p.name
ORDER BY overall DESC, p.name;

-- Q8. Student search with filters
-- Question: Which available rooms match a student's filters (approved, gender policy, room type, price range, WiFi, within 1.5 km)?
SELECT d.property_id, d.property_name, r.room_no, r.room_type, r.price,
       r.available_slots, d.distance_km
FROM v_property_distance d
JOIN rooms r ON r.property_id = d.property_id
WHERE d.status = 'Approved'
  AND d.gender_policy IN ('Mixed', 'Female Only')
  AND r.room_type = 'Shared Room'
  AND r.price BETWEEN 1000 AND 2500
  AND r.available_slots > 0
  AND d.distance_km <= 1.5
  AND EXISTS (SELECT 1
              FROM room_inclusions ri
              JOIN inclusions i ON i.inclusion_id = ri.inclusion_id
              WHERE ri.property_id = r.property_id
                AND ri.room_no = r.room_no
                AND i.inclusion_name = 'WiFi')
ORDER BY d.distance_km, r.price;

-- Q9. Owner dashboard summary
-- Question: For one owner, what are the rooms, available slots, pending inquiries, and favorites of each property?
SELECT p.property_id, p.name,
       (SELECT COUNT(*) FROM rooms r WHERE r.property_id = p.property_id) AS rooms,
       (SELECT COALESCE(SUM(r.available_slots), 0) FROM rooms r WHERE r.property_id = p.property_id) AS available_slots,
       (SELECT COUNT(*) FROM inquiries i WHERE i.property_id = p.property_id AND i.status = 'Pending') AS pending_inquiries,
       (SELECT COUNT(*) FROM favorites f WHERE f.property_id = p.property_id) AS times_saved
FROM properties p
WHERE p.owner_id = 1
ORDER BY p.name;

-- Q10. Rating rank within campus (window function)
-- Question: How do properties rank by overall verified rating within each campus?
WITH property_rating AS (
  SELECT p.property_id, p.campus_id, p.name,
         COUNT(*) AS review_count,
         AVG((rv.cleanliness + rv.safety + rv.value_rating + rv.owner_rating) / 4) AS overall
  FROM reviews rv
  JOIN stays s ON s.stay_id = rv.stay_id
  JOIN properties p ON p.property_id = s.property_id
  GROUP BY p.property_id, p.campus_id, p.name
)
SELECT campus_id, name, review_count, ROUND(overall, 2) AS overall,
       RANK() OVER (PARTITION BY campus_id ORDER BY overall DESC) AS rating_rank
FROM property_rating
ORDER BY campus_id, rating_rank;

-- Q11. Confirmed stays still waiting for a review
-- Question: Which students have a confirmed stay but have not yet posted a review?
SELECT s.stay_id, st.student_no, p.name AS property_name, s.room_no, s.end_date
FROM stays s
JOIN students st ON st.student_id = s.student_id
JOIN properties p ON p.property_id = s.property_id
LEFT JOIN reviews rv ON rv.stay_id = s.stay_id
WHERE s.confirmed_by_owner = 1
  AND rv.review_id IS NULL
ORDER BY s.end_date, s.stay_id;

-- Q12. Open reports per type
-- Question: How many reports are in each status, grouped by report type?
SELECT report_type, status, COUNT(*) AS report_count
FROM reports
GROUP BY report_type, status
ORDER BY report_type, status;

-- ---------------------------------------------------------------
-- F. PROPOSED INDEXES (created and measured in PERFORMANCE_TUNING.sql, not here)
-- Result on MySQL 8.4.3 with the generated test data: idx_rooms_type_price and idx_stays_confirmed_end
-- were used and helped; idx_inquiries_date_sent and idx_properties_status_gender were not used by the optimizer.
-- ---------------------------------------------------------------
-- CREATE INDEX idx_rooms_type_price ON rooms (room_type, price);  -- supports Q2, Q8
-- CREATE INDEX idx_properties_status_gender ON properties (status, gender_policy);  -- supports Q8
-- CREATE INDEX idx_inquiries_date_sent ON inquiries (date_sent);  -- supports Q4
-- CREATE INDEX idx_stays_confirmed_end ON stays (confirmed_by_owner, end_date);  -- supports Q11
