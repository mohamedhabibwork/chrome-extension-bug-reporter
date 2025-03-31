import { BugReport } from '../types';
import { errorLogger } from '../utils/error-logger';

class ReportForm {
  private static instance: ReportForm;
  private form: HTMLDivElement | null = null;
  private isVisible: boolean = false;

  private constructor() {
    this.createForm();
    this.setupEventListeners();
  }

  public static getInstance(): ReportForm {
    if (!ReportForm.instance) {
      ReportForm.instance = new ReportForm();
    }
    return ReportForm.instance;
  }

  private createForm(): void {
    this.form = document.createElement('div');
    this.form.className = 'bug-reporter-form';
    this.form.innerHTML = `
      <div class="bug-reporter-form-content">
        <h3>Report Bug</h3>
        <form id="bugReportForm">
          <div class="form-group">
            <label for="description">Description</label>
            <textarea id="description" required></textarea>
          </div>
          <div class="form-group">
            <label for="steps">Steps to Reproduce</label>
            <div id="stepsContainer">
              <input type="text" class="step-input" placeholder="Step 1">
            </div>
            <button type="button" id="addStep">Add Step</button>
          </div>
          <div class="form-actions">
            <button type="submit">Submit Report</button>
            <button type="button" id="cancelReport">Cancel</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(this.form);
    this.addStyles();
  }

  private addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .bug-reporter-form {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: none;
        justify-content: center;
        align-items: center;
        z-index: 10000;
      }

      .bug-reporter-form.visible {
        display: flex;
      }

      .bug-reporter-form-content {
        background: white;
        padding: 20px;
        border-radius: 8px;
        width: 90%;
        max-width: 500px;
        max-height: 90vh;
        overflow-y: auto;
      }

      .form-group {
        margin-bottom: 15px;
      }

      .form-group label {
        display: block;
        margin-bottom: 5px;
        font-weight: bold;
      }

      .form-group textarea {
        width: 100%;
        min-height: 100px;
        padding: 8px;
        border: 1px solid #ddd;
        border-radius: 4px;
        resize: vertical;
      }

      .step-input {
        width: 100%;
        padding: 8px;
        margin-bottom: 5px;
        border: 1px solid #ddd;
        border-radius: 4px;
      }

      .form-actions {
        display: flex;
        gap: 10px;
        justify-content: flex-end;
      }

      button {
        padding: 8px 16px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-weight: 500;
      }

      button[type="submit"] {
        background: #007bff;
        color: white;
      }

      button[type="button"] {
        background: #6c757d;
        color: white;
      }

      button:hover {
        opacity: 0.9;
      }
    `;
    document.head.appendChild(style);
  }

  private setupEventListeners(): void {
    if (!this.form) return;

    const form = this.form.querySelector('form');
    const addStepBtn = this.form.querySelector('#addStep');
    const cancelBtn = this.form.querySelector('#cancelReport');
    const stepsContainer = this.form.querySelector('#stepsContainer');

    if (form) {
      form.addEventListener('submit', this.handleSubmit.bind(this));
    }

    if (addStepBtn && stepsContainer) {
      addStepBtn.addEventListener('click', () => {
        const stepInput = document.createElement('input');
        stepInput.type = 'text';
        stepInput.className = 'step-input';
        stepInput.placeholder = `Step ${stepsContainer.children.length + 1}`;
        stepsContainer.appendChild(stepInput);
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.hide());
    }

    document.addEventListener('bugReporter:elementSelected', (event: Event) => {
      const customEvent = event as CustomEvent;
      this.show(customEvent.detail.selector);
    });
  }

  private async handleSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.form) return;

    try {
      const form = this.form.querySelector('form');
      const description = (form?.querySelector('#description') as HTMLTextAreaElement).value;
      const steps = Array.from(form?.querySelectorAll('.step-input') || [])
        .map(input => (input as HTMLInputElement).value)
        .filter(step => step.trim() !== '');

      const report: BugReport = {
        id: crypto.randomUUID(),
        url: window.location.href,
        elementSelector: this.form.dataset.selector || '',
        description,
        stepsToReproduce: steps,
        timestamp: new Date().toISOString(),
        status: 'pending'
      };

      const event = new CustomEvent('bugReporter:reportSubmitted', {
        detail: { report }
      });
      document.dispatchEvent(event);

      this.hide();
    } catch (error) {
      await errorLogger.logError(error as Error, { context: 'handleSubmit' });
    }
  }

  public show(selector: string): void {
    if (!this.form) return;

    this.form.dataset.selector = selector;
    this.form.classList.add('visible');
    this.isVisible = true;
  }

  public hide(): void {
    if (!this.form) return;

    this.form.classList.remove('visible');
    this.isVisible = false;
    this.form.dataset.selector = '';
  }

  public isFormVisible(): boolean {
    return this.isVisible;
  }
}

export const reportForm = ReportForm.getInstance(); 