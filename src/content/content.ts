import { BugReport, Message } from '../types';
import { highlightService } from './highlight-service';
import { reportForm } from './report-form';
import { storageManager } from '../utils/storage';
import { supabaseManager } from '../utils/supabase';
import { errorLogger } from '../utils/error-logger';

class ContentScript {
  private static instance: ContentScript;
  private isActive: boolean = false;

  private constructor() {
    this.handleMessage = this.handleMessage.bind(this);
    this.handleReportSubmitted = this.handleReportSubmitted.bind(this);
  }

  public static getInstance(): ContentScript {
    if (!ContentScript.instance) {
      ContentScript.instance = new ContentScript();
    }
    return ContentScript.instance;
  }

  public initialize(): void {
    if (this.isActive) {
      return;
    }

    this.setupEventListeners();
    this.isActive = true;
  }

  private setupEventListeners(): void {
    chrome.runtime.onMessage.addListener(this.handleMessage);
    document.addEventListener('bugReporter:reportSubmitted', this.handleReportSubmitted);
  }

  private async handleMessage(message: Message, sender: chrome.runtime.MessageSender, sendResponse: (response?: unknown) => void): Promise<void> {
    try {
      switch (message.type) {
        case 'START_HIGHLIGHT':
          highlightService.start();
          break;
        case 'STOP_HIGHLIGHT':
          highlightService.stop();
          break;
        case 'GET_REPORTS':
          const reports = await storageManager.getReports();
          sendResponse({ reports });
          break;
        case 'UPDATE_REPORT':
          const report = message.payload as BugReport;
          await storageManager.saveReport(report);
          await supabaseManager.updateReport(report);
          break;
        case 'DELETE_REPORT':
          const reportId = message.payload as string;
          await storageManager.deleteReport(reportId);
          await supabaseManager.deleteReport(reportId);
          break;
        default:
          await errorLogger.logWarning('Unknown message type', { message });
      }
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'handleMessage', message });
      sendResponse({ error: (error as Error).message });
    }
  }

  private async handleReportSubmitted(event: Event): Promise<void> {
    try {
      const customEvent = event as CustomEvent;
      const report = customEvent.detail.report as BugReport;

      // Save locally first
      await storageManager.saveReport(report);

      // Try to submit to Supabase
      try {
        await supabaseManager.submitReport(report);
        report.status = 'submitted';
      } catch (error) {
        report.status = 'failed';
        await errorLogger.logError(error as Error, { context: 'handleReportSubmitted', report });
      }

      // Update local storage with final status
      await storageManager.saveReport(report);

      // Notify popup
      chrome.runtime.sendMessage({
        type: 'REPORT_SUBMITTED',
        payload: report
      });
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'handleReportSubmitted' });
    }
  }
}

// Initialize the content script
const contentScript = ContentScript.getInstance();
contentScript.initialize(); 