import { createClient } from '@supabase/supabase-js';
import { SupabaseConfig, BugReport } from '../types';
import { errorLogger } from './error-logger';

class SupabaseManager {
  private static instance: SupabaseManager;
  private client: ReturnType<typeof createClient> | null = null;
  private config: SupabaseConfig | null = null;

  private constructor() {}

  public static getInstance(): SupabaseManager {
    if (!SupabaseManager.instance) {
      SupabaseManager.instance = new SupabaseManager();
    }
    return SupabaseManager.instance;
  }

  public initialize(config: SupabaseConfig): void {
    this.config = config;
    this.client = createClient(config.url, config.anonKey);
  }

  public async submitReport(report: BugReport): Promise<void> {
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }

    try {
      const { error } = await this.client
        .from('bug_reports')
        .insert([report]);

      if (error) {
        throw error;
      }
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'submitReport', report });
      throw error;
    }
  }

  public async getReports(): Promise<BugReport[]> {
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }

    try {
      const { data, error } = await this.client
        .from('bug_reports')
        .select('*')
        .order('timestamp', { ascending: false });

      if (error) {
        throw error;
      }

      return data as BugReport[];
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'getReports' });
      return [];
    }
  }

  public async updateReport(report: BugReport): Promise<void> {
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }

    try {
      const { error } = await this.client
        .from('bug_reports')
        .update(report)
        .eq('id', report.id);

      if (error) {
        throw error;
      }
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'updateReport', report });
      throw error;
    }
  }

  public async deleteReport(reportId: string): Promise<void> {
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }

    try {
      const { error } = await this.client
        .from('bug_reports')
        .delete()
        .eq('id', reportId);

      if (error) {
        throw error;
      }
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'deleteReport', reportId });
      throw error;
    }
  }
}

export const supabaseManager = SupabaseManager.getInstance(); 