-- Drop existing table if it exists
DROP TABLE IF EXISTS bug_reports;

-- Create bug_reports table with correct schema
CREATE TABLE bug_reports (
    id BIGSERIAL PRIMARY KEY,
    text TEXT,
    tag_name TEXT,
    element_id TEXT,
    element_classes TEXT,
    xpath TEXT,
    url TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    page_title TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_bug_reports_timestamp ON bug_reports(timestamp DESC);
CREATE INDEX idx_bug_reports_url ON bug_reports(url);
CREATE INDEX idx_bug_reports_text ON bug_reports(text);

-- Set up Row Level Security (RLS)
ALTER TABLE bug_reports ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations
CREATE POLICY "Allow all operations for bug_reports" ON bug_reports
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Grant necessary permissions
GRANT ALL ON bug_reports TO anon;
GRANT ALL ON bug_reports TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE bug_reports_id_seq TO anon;
GRANT USAGE, SELECT ON SEQUENCE bug_reports_id_seq TO authenticated; 