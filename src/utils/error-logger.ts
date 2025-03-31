import { ErrorLog } from '../types';

class ErrorLogger {
  private static instance: ErrorLogger;
  private isServiceEnabled: boolean = false;
  private serviceUrl?: string;

  private constructor() {}

  public static getInstance(): ErrorLogger {
    if (!ErrorLogger.instance) {
      ErrorLogger.instance = new ErrorLogger();
    }
    return ErrorLogger.instance;
  }

  public enableServiceLogging(url: string): void {
    this.isServiceEnabled = true;
    this.serviceUrl = url;
  }

  public disableServiceLogging(): void {
    this.isServiceEnabled = false;
    this.serviceUrl = undefined;
  }

  public async logError(error: Error, context: Record<string, unknown> = {}): Promise<void> {
    const errorLog: ErrorLog = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      error: error.message,
      context,
      stack: error.stack
    };

    // Always log to console
    console.error('Error:', errorLog);

    // Log to service if enabled
    if (this.isServiceEnabled && this.serviceUrl) {
      try {
        await fetch(this.serviceUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(errorLog)
        });
      } catch (serviceError) {
        console.error('Failed to log error to service:', serviceError);
      }
    }
  }

  public async logWarning(message: string, context: Record<string, unknown> = {}): Promise<void> {
    const warningLog: Omit<ErrorLog, 'error'> = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      context
    };

    console.warn('Warning:', message, warningLog);

    if (this.isServiceEnabled && this.serviceUrl) {
      try {
        await fetch(this.serviceUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ ...warningLog, type: 'warning', message })
        });
      } catch (serviceError) {
        console.error('Failed to log warning to service:', serviceError);
      }
    }
  }
}

export const errorLogger = ErrorLogger.getInstance(); 