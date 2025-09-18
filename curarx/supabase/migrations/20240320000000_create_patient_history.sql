-- Create patient_history table
CREATE TABLE IF NOT EXISTS patient_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    patient_name TEXT NOT NULL,
    patient_id TEXT,
    age INTEGER,
    gender TEXT,
    subjective TEXT,
    objective TEXT,
    assessment TEXT,
    plan TEXT,
    vital_signs JSONB DEFAULT '{}',
    lab_tests JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_patient_history_user_id ON patient_history(user_id);
CREATE INDEX IF NOT EXISTS idx_patient_history_patient_id ON patient_history(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_history_created_at ON patient_history(created_at);

-- Add RLS (Row Level Security) policies
ALTER TABLE patient_history ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to view only their own records
CREATE POLICY "Users can view their own patient history"
    ON patient_history
    FOR SELECT
    USING (auth.uid() = user_id);

-- Create policy to allow users to insert their own records
CREATE POLICY "Users can insert their own patient history"
    ON patient_history
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Create policy to allow users to update their own records
CREATE POLICY "Users can update their own patient history"
    ON patient_history
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Create policy to allow users to delete their own records
CREATE POLICY "Users can delete their own patient history"
    ON patient_history
    FOR DELETE
    USING (auth.uid() = user_id);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at timestamp
CREATE TRIGGER update_patient_history_updated_at
    BEFORE UPDATE ON patient_history
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column(); 