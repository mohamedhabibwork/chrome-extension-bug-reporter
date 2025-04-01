// Content script for button highlighting and flag functionality
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseKey = import.meta.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// State management
let isHighlightMode = false;
let highlightedButtons = new Set();

// Create and inject styles
const style = document.createElement('style');
style.textContent = `
  .bug-reporter-highlight {
    outline: 2px solid #ff4444 !important;
    outline-offset: 2px !important;
    z-index: 999999 !important;
  }
  .bug-reporter-tooltip {
    position: fixed;
    background: #333;
    color: white;
    padding: 8px 12px;
    border-radius: 4px;
    font-size: 14px;
    pointer-events: none;
    z-index: 1000000;
    display: none;
  }
  .bug-reporter-flag {
    position: fixed;
    background: #ff4444;
    color: white;
    border: none;
    padding: 4px 8px;
    border-radius: 4px;
    cursor: pointer;
    z-index: 1000000;
    display: none;
  }
  .bug-reporter-form {
    position: fixed;
    background: #1e1e1e;
    color: #ffffff;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 1000000;
    display: none;
    width: 320px;
  }
  .bug-reporter-form h3 {
    margin: 0 0 16px 0;
    font-size: 18px;
    color: #ffffff;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .bug-reporter-form .close-button {
    background: none;
    border: none;
    color: #888;
    font-size: 20px;
    cursor: pointer;
    padding: 4px;
    line-height: 1;
    transition: color 0.2s;
  }
  .bug-reporter-form .close-button:hover {
    color: #fff;
  }
  .bug-reporter-form textarea {
    width: 100%;
    margin: 8px 0 16px 0;
    padding: 12px;
    border: 1px solid #333;
    border-radius: 6px;
    background: #2d2d2d;
    color: #ffffff;
    font-size: 14px;
    resize: vertical;
    min-height: 100px;
    transition: border-color 0.2s;
  }
  .bug-reporter-form textarea:focus {
    outline: none;
    border-color: #ff4444;
  }
  .bug-reporter-form textarea::placeholder {
    color: #888;
  }
  .bug-reporter-form .button-container {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  .bug-reporter-form button {
    background: #ff4444;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    transition: background-color 0.2s;
  }
  .bug-reporter-form button:hover {
    background: #ff6666;
  }
  .bug-reporter-form button.cancel {
    background: #333;
  }
  .bug-reporter-form button.cancel:hover {
    background: #444;
  }
  .bug-reporter-notification {
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: #4CAF50;
    color: white;
    padding: 12px 24px;
    border-radius: 4px;
    z-index: 1000000;
    display: none;
    animation: slideIn 0.3s ease-out;
  }
  @keyframes slideIn {
    from { transform: translateX(100%); }
    to { transform: translateX(0); }
  }
`;
document.head.appendChild(style);

// Create UI elements
const tooltip = document.createElement('div');
tooltip.className = 'bug-reporter-tooltip';
document.body.appendChild(tooltip);

const flagButton = document.createElement('button');
flagButton.className = 'bug-reporter-flag';
flagButton.textContent = 'Flag Button';
document.body.appendChild(flagButton);

const form = document.createElement('div');
form.className = 'bug-reporter-form';
form.innerHTML = `
  <h3>
    Report Broken Button
    <button class="close-button" title="Close">×</button>
  </h3>
  <textarea placeholder="Add notes about the issue..."></textarea>
  <div class="button-container">
    <button class="cancel">Cancel</button>
    <button class="submit">Submit Report</button>
  </div>
`;
document.body.appendChild(form);

const notification = document.createElement('div');
notification.className = 'bug-reporter-notification';
document.body.appendChild(notification);

// Helper functions
function showNotification(message, duration = 3000) {
  notification.textContent = message;
  notification.style.display = 'block';
  setTimeout(() => {
    notification.style.display = 'none';
  }, duration);
}

function hideForm() {
  form.style.display = 'none';
  form.querySelector('textarea').value = '';
}

function getButtonInfo(button) {
  return {
    text: button.textContent.trim(),
    tag_name: button.tagName.toLowerCase(),
    element_id: button.id || null,
    element_classes: button.className || null,
    xpath: getXPath(button),
    url: window.location.href,
    page_title: document.title,
    notes: ''
  };
}

function getXPath(element) {
  if (!element) return '';
  if (element.id) return `//*[@id="${element.id}"]`;
  
  let path = '';
  while (element && element.nodeType === Node.ELEMENT_NODE) {
    let index = 1;
    let sibling = element.previousSibling;
    while (sibling) {
      if (sibling.nodeType === Node.ELEMENT_NODE && sibling.tagName === element.tagName) {
        index++;
      }
      sibling = sibling.previousSibling;
    }
    const tagName = element.tagName.toLowerCase();
    path = `/${tagName}[${index}]${path}`;
    element = element.parentNode;
  }
  return path;
}

// Event handlers
function handleMouseOver(e) {
  if (!isHighlightMode) return;
  
  const target = e.target;
  if (target.tagName === 'BUTTON' || 
      (target.tagName === 'INPUT' && target.type === 'button') ||
      target.tagName === 'A' ||
      target.getAttribute('role') === 'button') {
    
    target.classList.add('bug-reporter-highlight');
    highlightedButtons.add(target);
    
    tooltip.textContent = 'Click to flag this button';
    tooltip.style.display = 'block';
    tooltip.style.left = e.pageX + 10 + 'px';
    tooltip.style.top = e.pageY + 10 + 'px';
  }
}

function handleMouseOut(e) {
  if (!isHighlightMode) return;
  
  const target = e.target;
  if (highlightedButtons.has(target)) {
    target.classList.remove('bug-reporter-highlight');
    highlightedButtons.delete(target);
    tooltip.style.display = 'none';
  }
}

function handleClick(e) {
  if (!isHighlightMode) return;
  
  // Don't handle clicks on the form, its children, or any buttons
  if (e.target.closest('.bug-reporter-form') || 
      e.target.closest('button') || 
      e.target.tagName === 'BUTTON' || 
      e.target.tagName === 'INPUT') {
    return;
  }
  
  const target = e.target;
  if (highlightedButtons.has(target)) {
    e.preventDefault();
    e.stopPropagation();
    
    const buttonInfo = getButtonInfo(target);
    showForm(buttonInfo, e);
  }
}

function showForm(buttonInfo, event) {
  // Get clicked element's position
  const rect = event.target.getBoundingClientRect();
  const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  
  // Position form below the clicked element
  form.style.display = 'block';
  form.style.left = `${rect.left + scrollLeft}px`;
  form.style.top = `${rect.bottom + scrollTop + 10}px`; // 10px gap
  
  // Ensure form stays within viewport
  const formRect = form.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  // Adjust horizontal position if form would go off-screen
  if (formRect.right > viewportWidth) {
    form.style.left = `${viewportWidth - formRect.width - 10}px`;
  }
  
  // Adjust vertical position if form would go off-screen
  if (formRect.bottom > viewportHeight) {
    form.style.top = `${rect.top + scrollTop - formRect.height - 10}px`; // Show above the element
  }
  
  // Update form HTML with details
  form.innerHTML = `
    <h3>
      Report Broken Button
      <button class="close-button" title="Close">×</button>
    </h3>
    <div class="form-details">
      <div class="detail-item">
        <label>Page Title:</label>
        <div class="detail-value">${document.title}</div>
      </div>
      <div class="detail-item">
        <label>URL:</label>
        <div class="detail-value">${window.location.href}</div>
      </div>
      <div class="detail-item">
        <label>Button Text:</label>
        <div class="detail-value">${buttonInfo.text || 'No text'}</div>
      </div>
      <div class="detail-item">
        <label>Button Type:</label>
        <div class="detail-value">${buttonInfo.tag_name}</div>
      </div>
    </div>
    <textarea placeholder="Add notes about the issue..."></textarea>
    <div class="button-container">
      <button class="cancel">Cancel</button>
      <button class="submit">Submit Report</button>
    </div>
  `;

  const textarea = form.querySelector('textarea');
  const submitButton = form.querySelector('button.submit');
  const cancelButton = form.querySelector('button.cancel');
  const closeButton = form.querySelector('button.close-button');
  
  const closeForm = () => {
    form.style.display = 'none';
    textarea.value = '';
    // Remove event listeners
    document.removeEventListener('click', handleClickOutside);
    document.removeEventListener('keydown', handleEscapeKey);
    form.removeEventListener('click', handleFormClick);
  };

  // Add click outside to close
  const handleClickOutside = (e) => {
    if (!form.contains(e.target)) {
      closeForm();
      // If highlight mode is enabled, keep the cursor as crosshair
      if (isHighlightMode) {
        document.body.style.cursor = 'crosshair';
      }
    }
  };
  document.addEventListener('click', handleClickOutside);

  // Add escape key to close
  const handleEscapeKey = (e) => {
    if (e.key === 'Escape') {
      closeForm();
    }
  };
  document.addEventListener('keydown', handleEscapeKey);

  // Prevent form clicks from triggering highlight mode
  const handleFormClick = (e) => {
    e.stopPropagation();
  };
  form.addEventListener('click', handleFormClick);

  // Submit button handler
  submitButton.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      const reportData = {
        ...buttonInfo,
        notes: textarea.value,
        page_title: document.title,
        url: window.location.href
      };
      
      const { data, error } = await supabase
        .from('bug_reports')
        .insert([reportData])
        .select('id, text, tag_name, element_id, element_classes, xpath, url, timestamp, notes, page_title');
      
      if (error) throw error;
      
      showNotification('Report submitted successfully!');
      
      // Notify popup to update counter
      chrome.runtime.sendMessage({ 
        action: 'reportSubmitted',
        report: data[0]
      });
      
      // Close form and reset state
      form.style.display = 'none';
      tooltip.style.display = 'none';
      textarea.value = '';
      buttonInfo = null;
      
      // Remove event listeners
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
      form.removeEventListener('click', handleFormClick);
      
      // Keep highlight mode enabled to allow adding more reports
      if (isHighlightMode) {
        document.body.style.cursor = 'crosshair';
        // Re-enable mouseover/mouseout events for the current button
        const target = e.target.closest('.bug-reporter-highlight');
        if (target) {
          target.classList.add('bug-reporter-highlight');
          highlightedButtons.add(target);
        }
      }
      
    } catch (error) {
      console.error('Error submitting report:', error);
      showNotification('Error submitting report. Please try again.');
    }
  });

  // Cancel button handler
  cancelButton.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeForm();
    // If highlight mode is enabled, keep the cursor as crosshair
    if (isHighlightMode) {
      document.body.style.cursor = 'crosshair';
    }
  });
  
  // Close button handler
  closeButton.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeForm();
    // If highlight mode is enabled, keep the cursor as crosshair
    if (isHighlightMode) {
      document.body.style.cursor = 'crosshair';
    }
  });

  // Add styles for form details
  const detailStyles = document.createElement('style');
  detailStyles.textContent = `
    .form-details {
      background: #2d2d2d;
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 16px;
    }
    .detail-item {
      margin-bottom: 8px;
    }
    .detail-item:last-child {
      margin-bottom: 0;
    }
    .detail-item label {
      display: block;
      color: #888;
      font-size: 12px;
      margin-bottom: 4px;
    }
    .detail-value {
      color: #fff;
      font-size: 14px;
      word-break: break-all;
    }
  `;
  document.head.appendChild(detailStyles);
}

// Enable highlight mode
function enableHighlightMode() {
  isHighlightMode = true;
  window.focus();
  document.body.style.cursor = 'crosshair';
}

// Disable highlight mode
function disableHighlightMode() {
  isHighlightMode = false;
  highlightedButtons.forEach(button => {
    button.classList.remove('bug-reporter-highlight');
  });
  highlightedButtons.clear();
  tooltip.style.display = 'none';
  form.style.display = 'none';
  document.body.style.cursor = 'default';
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'ping') {
    sendResponse({ success: true });
    return true;
  }
  
  if (message.action === 'toggleHighlight') {
    isHighlightMode = message.isEnabled;
    if (isHighlightMode) {
      enableHighlightMode();
    } else {
      disableHighlightMode();
    }
    sendResponse({ success: true });
  }
  return true;
});

// Load saved state when content script is injected
chrome.storage.local.get('isHighlightEnabled', ({ isHighlightEnabled = false }) => {
  if (isHighlightEnabled) {
    isHighlightMode = true;
    enableHighlightMode();
  }
});

// Add event listeners
document.addEventListener('mouseover', handleMouseOver);
document.addEventListener('mouseout', handleMouseOut);
document.addEventListener('click', handleClick);