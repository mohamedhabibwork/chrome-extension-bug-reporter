import { Message } from '../types';
import { supabaseManager } from '../utils/supabase';
import { errorLogger } from '../utils/error-logger';

class BackgroundService {
  private static instance: BackgroundService;
  private isInitialized: boolean = false;

  private constructor() {
    this.handleMessage = this.handleMessage.bind(this);
    this.handleInstalled = this.handleInstalled.bind(this);
  }

  public static getInstance(): BackgroundService {
    if (!BackgroundService.instance) {
      BackgroundService.instance = new BackgroundService();
    }
    return BackgroundService.instance;
  }

  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      await this.initializeSupabase();
      this.setupEventListeners();
      this.isInitialized = true;
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'BackgroundService initialization' });
    }
  }

  private async initializeSupabase(): Promise<void> {
    try {
      const config = await chrome.storage.sync.get(['supabaseUrl', 'supabaseKey']);
      if (!config.supabaseUrl || !config.supabaseKey) {
        throw new Error('Supabase configuration not found');
      }

      supabaseManager.initialize({
        url: config.supabaseUrl,
        anonKey: config.supabaseKey
      });
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'initializeSupabase' });
      throw error;
    }
  }

  private setupEventListeners(): void {
    chrome.runtime.onMessage.addListener(this.handleMessage);
    chrome.runtime.onInstalled.addListener(this.handleInstalled);
  }

  private async handleMessage(message: Message, sender: chrome.runtime.MessageSender, sendResponse: (response?: unknown) => void): Promise<void> {
    try {
      switch (message.type) {
        case 'GET_REPORTS':
          const reports = await chrome.storage.local.get(['reports']);
          sendResponse({ reports: reports.reports || [] });
          break;
        case 'UPDATE_REPORT':
          const report = message.payload as BugReport;
          await chrome.storage.local.get(['reports'], (result) => {
            const reports = result.reports || [];
            const index = reports.findIndex((r: BugReport) => r.id === report.id);
            if (index !== -1) {
              reports[index] = report;
              chrome.storage.local.set({ reports });
            }
          });
          break;
        case 'DELETE_REPORT':
          const reportId = message.payload as string;
          await chrome.storage.local.get(['reports'], (result) => {
            const reports = result.reports || [];
            const filteredReports = reports.filter((r: BugReport) => r.id !== reportId);
            chrome.storage.local.set({ reports: filteredReports });
          });
          break;
        default:
          await errorLogger.logWarning('Unknown message type', { message });
      }
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'handleMessage', message });
      sendResponse({ error: (error as Error).message });
    }
  }

  private async handleInstalled(details: chrome.runtime.InstalledDetails): Promise<void> {
    try {
      if (details.reason === 'install') {
        // Set default settings
        await chrome.storage.sync.set({
          autoSave: true,
          offlineMode: true
        });

        // Initialize storage
        await chrome.storage.local.set({
          reports: []
        });

        // Open options page
        await chrome.runtime.openOptionsPage();
      }
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'handleInstalled', details });
    }
  }
}

// Initialize the background service
const backgroundService = BackgroundService.getInstance();
backgroundService.initialize(); 