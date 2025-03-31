import { HighlightState } from '../types';
import { errorLogger } from '../utils/error-logger';

class HighlightService {
  private static instance: HighlightService;
  private state: HighlightState = {
    isActive: false,
    currentElement: null,
    originalStyles: null
  };

  private constructor() {
    this.handleMouseOver = this.handleMouseOver.bind(this);
    this.handleMouseOut = this.handleMouseOut.bind(this);
    this.handleClick = this.handleClick.bind(this);
  }

  public static getInstance(): HighlightService {
    if (!HighlightService.instance) {
      HighlightService.instance = new HighlightService();
    }
    return HighlightService.instance;
  }

  public start(): void {
    if (this.state.isActive) {
      return;
    }

    this.state.isActive = true;
    document.addEventListener('mouseover', this.handleMouseOver);
    document.addEventListener('mouseout', this.handleMouseOut);
    document.addEventListener('click', this.handleClick, true);
  }

  public stop(): void {
    if (!this.state.isActive) {
      return;
    }

    this.state.isActive = false;
    document.removeEventListener('mouseover', this.handleMouseOver);
    document.removeEventListener('mouseout', this.handleMouseOut);
    document.removeEventListener('click', this.handleClick, true);

    if (this.state.currentElement && this.state.originalStyles) {
      this.restoreOriginalStyles();
    }
  }

  private handleMouseOver(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!this.isInteractiveElement(target)) {
      return;
    }

    if (this.state.currentElement) {
      this.restoreOriginalStyles();
    }

    this.state.currentElement = target;
    this.state.originalStyles = this.saveOriginalStyles(target);
    this.highlightElement(target);
  }

  private handleMouseOut(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target === this.state.currentElement) {
      this.restoreOriginalStyles();
      this.state.currentElement = null;
      this.state.originalStyles = null;
    }
  }

  private handleClick(event: MouseEvent): void {
    if (!this.state.currentElement) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const target = event.target as HTMLElement;
    if (target === this.state.currentElement) {
      this.stop();
      this.dispatchElementSelected(target);
    }
  }

  private isInteractiveElement(element: HTMLElement): boolean {
    const interactiveElements = [
      'button',
      'a',
      'input',
      'select',
      'textarea',
      '[role="button"]',
      '[role="link"]',
      '[role="menuitem"]',
      '[role="tab"]'
    ];

    return interactiveElements.some(selector => 
      element.matches(selector) || element.closest(selector)
    );
  }

  private saveOriginalStyles(element: HTMLElement): Partial<CSSStyleDeclaration> {
    return {
      outline: element.style.outline,
      outlineOffset: element.style.outlineOffset,
      backgroundColor: element.style.backgroundColor,
      transition: element.style.transition
    };
  }

  private highlightElement(element: HTMLElement): void {
    element.style.outline = '2px solid #007bff';
    element.style.outlineOffset = '2px';
    element.style.backgroundColor = 'rgba(0, 123, 255, 0.1)';
    element.style.transition = 'all 0.2s ease-in-out';
  }

  private restoreOriginalStyles(): void {
    if (!this.state.currentElement || !this.state.originalStyles) {
      return;
    }

    Object.assign(this.state.currentElement.style, this.state.originalStyles);
  }

  private dispatchElementSelected(element: HTMLElement): void {
    const selector = this.generateSelector(element);
    const event = new CustomEvent('bugReporter:elementSelected', {
      detail: { selector, element }
    });
    document.dispatchEvent(event);
  }

  private generateSelector(element: HTMLElement): string {
    try {
      if (element.id) {
        return `#${element.id}`;
      }

      if (element.getAttribute('data-testid')) {
        return `[data-testid="${element.getAttribute('data-testid')}"]`;
      }

      const path: string[] = [];
      let current: HTMLElement | null = element;

      while (current && current !== document.body) {
        let selector = current.tagName.toLowerCase();
        
        if (current.id) {
          selector += `#${current.id}`;
        } else if (current.className) {
          selector += `.${Array.from(current.classList).join('.')}`;
        }

        const siblings = Array.from(current.parentElement?.children || []);
        if (siblings.length > 1) {
          const index = siblings.indexOf(current) + 1;
          selector += `:nth-child(${index})`;
        }

        path.unshift(selector);
        current = current.parentElement;
      }

      return path.join(' > ');
    } catch (error) {
      errorLogger.logError(error as Error, { context: 'generateSelector', element });
      return '';
    }
  }
}

export const highlightService = HighlightService.getInstance(); 