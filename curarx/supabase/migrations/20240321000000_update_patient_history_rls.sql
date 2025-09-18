-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own patient history" ON patient_history;
DROP POLICY IF EXISTS "Users can insert their own patient history" ON patient_history;
DROP POLICY IF EXISTS "Users can update their own patient history" ON patient_history;
DROP POLICY IF EXISTS "Users can delete their own patient history" ON patient_history;

-- Create new policies with better error handling
CREATE POLICY "Enable read access for authenticated users"
    ON patient_history
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Enable insert access for authenticated users"
    ON patient_history
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable update access for authenticated users"
    ON patient_history
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable delete access for authenticated users"
    ON patient_history
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- Add a policy to allow service role access (for admin operations)
CREATE POLICY "Enable all access for service role"
    ON patient_history
    TO service_role
    USING (true)
    WITH CHECK (true); 