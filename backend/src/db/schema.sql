-- Users table

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Readings table

CREATE TABLE IF NOT EXISTS readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    reading_date DATE NOT NULL,

    time_slot VARCHAR(30) NOT NULL
        CHECK (time_slot IN (
            'morning_fasting',
            'after_breakfast',
            'after_lunch',
            'after_dinner'
        )),

    glucose_value INTEGER NOT NULL
        CHECK (glucose_value BETWEEN 40 AND 600),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_daily_slot
        UNIQUE (user_id, reading_date, time_slot)
);


-- Report cache version for each user

ALTER TABLE users
ADD COLUMN IF NOT EXISTS report_version BIGINT NOT NULL DEFAULT 0;


-- Automatically invalidate cached reports when readings change

CREATE OR REPLACE FUNCTION bump_report_version()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN

        UPDATE users
        SET report_version = report_version + 1
        WHERE id = OLD.user_id;

    ELSIF TG_OP = 'UPDATE' THEN

        UPDATE users
        SET report_version = report_version + 1
        WHERE id IN (OLD.user_id, NEW.user_id);

    ELSE

        UPDATE users
        SET report_version = report_version + 1
        WHERE id = NEW.user_id;

    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;


-- Recreate the report cache invalidation trigger

DROP TRIGGER IF EXISTS reading_report_invalidation ON readings;

CREATE TRIGGER reading_report_invalidation
AFTER INSERT OR UPDATE OR DELETE ON readings
FOR EACH ROW
EXECUTE FUNCTION bump_report_version();


-- User roles: patient and doctor

ALTER TABLE users
ADD COLUMN IF NOT EXISTS role VARCHAR(20)
NOT NULL DEFAULT 'patient'
CHECK (role IN ('patient', 'doctor'));


-- Doctor-patient assignments

CREATE TABLE IF NOT EXISTS doctor_patients (
    doctor_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    patient_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (doctor_id, patient_id),

    CONSTRAINT different_doctor_patient
        CHECK (doctor_id <> patient_id)
);