import { BugReport, Message } from '../types';
import { errorLogger } from '../utils/error-logger';

class PopupManager {
  private static instance: PopupManager;
  private isHighlighting: boolean = false;
  private reports: BugReport[] = [];
  private elements: {
    toggleButton: HTMLButtonElement;
    reportsSection: HTMLDivElement;
    reportsList: HTMLUListElement;
    loading: HTMLDivElement;
    error: HTMLDivElement;
    emptyState: HTMLDivElement;
  };

  private constructor() {
    this.elements = {
      toggleButton: document.getElementById('toggleHighlight') as HTMLButtonElement,
      reportsSection: document.getElementById('reportsSection') as HTMLDivElement,
      reportsList: document.getElementById('reportsList') as HTMLUListElement,
      loading: document.getElementById('loading') as HTMLDivElement,
      error: document.getElementById('error') as HTMLDivElement,
      emptyState: document.getElementById('emptyState') as HTMLDivElement
    };

    this.handleToggleClick = this.handleToggleClick.bind(this);
    this.handleMessage = this.handleMessage.bind(this);
    this.handleReportDelete = this.handleReportDelete.bind(this);
  }

  public static getInstance(): PopupManager {
    if (!PopupManager.instance) {
      PopupManager.instance = new PopupManager();
    }
    return PopupManager.instance;
  }

  public async initialize(): Promise<void> {
    try {
      this.setupEventListeners();
      await this.loadReports();
      this.updateUI();
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'PopupManager initialization' });
      this.showError('Failed to initialize popup');
    }
  }

  private setupEventListeners(): void {
    this.elements.toggleButton.addEventListener('click', this.handleToggleClick);
    chrome.runtime.onMessage.addListener(this.handleMessage);
  }

  private async handleToggleClick(): Promise<void> {
    try {
      this.isHighlighting = !this.isHighlighting;
      this.elements.toggleButton.textContent = this.isHighlighting ? 'Stop Highlighting' : 'Start Highlighting';
      this.elements.toggleButton.classList.toggle('active', this.isHighlighting);

      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id) {
        throw new Error('No active tab found');
      }

      const message: Message = {
        type: this.isHighlighting ? 'START_HIGHLIGHT' : 'STOP_HIGHLIGHT'
      };

      await chrome.tabs.sendMessage(tab.id, message);
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'handleToggleClick' });
      this.showError('Failed to toggle highlighting');
      this.isHighlighting = false;
      this.elements.toggleButton.textContent = 'Start Highlighting';
      this.elements.toggleButton.classList.remove('active');
    }
  }

  private async handleMessage(message: Message, sender: chrome.runtime.MessageSender, sendResponse: (response?: unknown) => void): Promise<void> {
    try {
      if (message.type === 'REPORT_SUBMITTED') {
        const report = message.payload as BugReport;
        this.reports.unshift(report);
        this.updateUI();
      }
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'handleMessage', message });
    }
  }

  private async handleReportDelete(reportId: string): Promise<void> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id) {
        throw new Error('No active tab found');
      }

      const message: Message = {
        type: 'DELETE_REPORT',
        payload: reportId
      };

      await chrome.tabs.sendMessage(tab.id, message);
      this.reports = this.reports.filter(report => report.id !== reportId);
      this.updateUI();
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'handleReportDelete', reportId });
      this.showError('Failed to delete report');
    }
  }

  private async loadReports(): Promise<void> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id) {
        throw new Error('No active tab found');
      }

      const message: Message = {
        type: 'GET_REPORTS'
      };

      const response = await chrome.tabs.sendMessage(tab.id, message);
      if (response?.error) {
        throw new Error(response.error);
      }

      this.reports = response?.reports || [];
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'loadReports' });
      this.showError('Failed to load reports');
    }
  }

  private updateUI(): void {
    this.elements.loading.style.display = 'none';
    this.elements.error.style.display = 'none';
    this.elements.reportsSection.classList.add('visible');

    if (this.reports.length === 0) {
      this.elements.emptyState.style.display = 'block';
      this.elements.reportsList.innerHTML = '';
      return;
    }

    this.elements.emptyState.style.display = 'none';
    this.elements.reportsList.innerHTML = this.reports
      .map(report => this.createReportElement(report))
      .join('');
  }

  private createReportElement(report: BugReport): string {
    const statusClass = `status-${report.status}`;
    const formattedDate = new Date(report.timestamp).toLocaleString();

    return `
      <li class="report-item">
        <div class="report-header">
          <p class="report-url">${this.escapeHtml(report.url)}</p>
          <span class="report-timestamp">${formattedDate}</span>
        </div>
        <div class="report-description">${this.escapeHtml(report.description)}</div>
        <ul class="report-steps">
          ${report.stepsToReproduce
            .map(step => `<li>${this.escapeHtml(step)}</li>`)
            .join('')}
        </ul>
        <span class="report-status ${statusClass}">${report.status}</span>
        <div class="report-actions">
          <button class="action-button delete" data-report-id="${report.id}">Delete</button>
        </div>
      </li>
    `;
  }

  private showError(message: string): void {
    this.elements.error.textContent = message;
    this.elements.error.style.display = 'block';
  }

  private escapeHtml(unsafe: string): string {
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

// Initialize the popup
const popupManager = PopupManager.getInstance();
popupManager.initialize(); 