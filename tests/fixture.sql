-- Run once in a fresh, disposable local test database only.
BEGIN;
CREATE TABLE diseases(name text,symptoms_text text,search_vector tsvector GENERATED ALWAYS AS (to_tsvector('english',symptoms_text)) STORED);
INSERT INTO diseases(name,symptoms_text) VALUES ('Dummy fixture','fever');
CREATE TABLE hospitals(id serial,name text,category text,address text,state text,district text,specialties text,facilities text,emergency_num text,mobile text,telephone text);
INSERT INTO hospitals(name,state,district,category,specialties) VALUES ('Demo Test Hospital','Test','City','Public','General');
COMMIT;
