import { createClient } from '@supabase/supabase-js';

// Singleton instance
let supabaseInstance = null;

// Initialize Supabase client
function getSupabaseClient() {
  if (!supabaseInstance) {
    const supabaseUrl = import.meta.env.SUPABASE_URL;
    const supabaseKey = import.meta.env.SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase credentials. Please check your .env file.');
    }
    console.log({supabaseUrl, supabaseKey});
    supabaseInstance = createClient(supabaseUrl, supabaseKey);
  }
  return supabaseInstance;
}

// Bug Reports Table Operations
export const bugReports = {
  // Get recent reports
  async getRecent(limit = 5) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('bug_reports')
      .select('id, text, tag_name, element_id, element_classes, xpath, url, timestamp, notes, page_title')
      .order('timestamp', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data;
  },

  // Get all reports with pagination and filters
  async getAll({ page = 1, perPage = 12, search = '', dateFrom = null, dateTo = null } = {}) {
    try {
      const supabase = getSupabaseClient();
      let query = supabase
        .from('bug_reports')
        .select('id, text, tag_name, element_id, element_classes, xpath, url, timestamp, notes, page_title', { count: 'exact' })
        .order('timestamp', { ascending: false });

      // Apply search filter if provided
      if (search) {
        query = query.or(`text.ilike.%${search}%,notes.ilike.%${search}%,page_title.ilike.%${search}%`);
      }

      // Apply date range filters if provided
      if (dateFrom) {
        query = query.gte('timestamp', dateFrom);
      }
      if (dateTo) {
        query = query.lte('timestamp', dateTo + 'T23:59:59');
      }

      // Apply pagination
      const start = (page - 1) * perPage;
      const end = start + perPage - 1;
      query = query.range(start, end);

      const { data, error, count } = await query;
      
      if (error) throw error;
      
      return {
        data: data || [],
        count: count || 0
      };
    } catch (error) {
      console.error('Error fetching reports:', error);
      throw error;
    }
  },

  // Create a new report
  async create(report) {
    const supabase = getSupabaseClient();
    console.log('Creating report', report);
    
    const { data, error } = await supabase
      .from('bug_reports')
      .insert([report])
      .select('id, text, tag_name, element_id, element_classes, xpath, url, timestamp, notes, page_title');
    
    if (error) throw error;
    return data[0];
  },

  // Delete a report
  async delete(id) {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('bug_reports')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Get total count of reports
  async getCount() {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase
      .from('bug_reports')
      .select('*', { count: 'exact', head: true });
    
    if (error) throw error;
    return count;
  }
}; 