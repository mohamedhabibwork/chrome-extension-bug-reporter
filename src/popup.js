// Popup script
import { bugReports } from './supabase.js';

// DOM elements
const toggleButton = document.getElementById('toggleButton');
const viewReportsButton = document.getElementById('viewReports');
const reportList = document.getElementById('reportList');
const emptyState = document.getElementById('emptyState');
const statusIndicator = document.querySelector('.status-indicator');
const statusText = document.querySelector('.status-text');
const counter = document.getElementById('counter');

// Popup size management
const POPUP_WIDTH = 400;
const POPUP_HEIGHT = 600;

// Listen for report submission
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'reportSubmitted') {
    // Update recent reports list
    loadRecentReports();
    // Update counter
    updateCounter();
  }
});

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.isHighlightEnabled) {
    updateToggleUI(changes.isHighlightEnabled.newValue);
  }
});

// Update counter
async function updateCounter() {
  try {
    const count = await bugReports.getCount();
    counter.textContent = count || '0';
  } catch (error) {
    console.error('Error updating counter:', error);
    counter.textContent = (parseInt(counter.textContent) || 0) + 1;
  }
}

// Load recent reports
async function loadRecentReports() {
  try {
    const data = await bugReports.getRecent(5);
    
    if (data.length === 0) {
      emptyState.style.display = 'block';
      reportList.style.display = 'none';
      return;
    }
    
    emptyState.style.display = 'none';
    reportList.style.display = 'block';
    
    reportList.innerHTML = data.map(report => `
      <div class="report-item">
        <div class="report-header">
          <span class="report-url">${new URL(report.url).hostname}</span>
          <span class="report-time">${new Date(report.timestamp).toLocaleString()}</span>
        </div>
        <div class="report-content">
          <div class="report-button">${report.text || 'Button'}</div>
          ${report.notes ? `<div class="report-notes">${report.notes}</div>` : ''}
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading reports:', error);
    emptyState.textContent = 'Error loading reports. Please try again.';
    emptyState.style.display = 'block';
    reportList.style.display = 'none';
  }
}

// Save toggle state
async function saveToggleState(isEnabled) {
  try {
    await chrome.storage.local.set({ isHighlightEnabled: isEnabled });
    updateToggleUI(isEnabled);
  } catch (error) {
    console.error('Error saving toggle state:', error);
  }
}

// Load toggle state
async function loadToggleState() {
  try {
    const { isHighlightEnabled = false } = await chrome.storage.local.get('isHighlightEnabled');
    updateToggleUI(isHighlightEnabled);
    return isHighlightEnabled;
  } catch (error) {
    console.error('Error loading toggle state:', error);
    return false;
  }
}

// Update toggle UI
function updateToggleUI(isEnabled) {
  toggleButton.textContent = isEnabled ? 'Disable Highlight' : 'Enable Highlight';
  toggleButton.classList.toggle('active', isEnabled);
  statusIndicator.classList.toggle('active', isEnabled);
  statusText.textContent = isEnabled ? 'Highlight Mode: Enabled' : 'Highlight Mode: Disabled';
}

// Helper function to ensure content script is injected
async function ensureContentScriptInjected(tabId) {
  try {
    // Try to send a ping message to check if content script is ready
    await chrome.tabs.sendMessage(tabId, { action: 'ping' });
    return true;
  } catch (error) {
    // If content script is not ready, inject it
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js']
    });
    // Wait a bit for the script to initialize
    await new Promise(resolve => setTimeout(resolve, 100));
    return true;
  }
}

// Handle toggle button click
toggleButton.addEventListener('click', async () => {
  const currentState = await loadToggleState();
  const newState = !currentState;
  
  await saveToggleState(newState);
  
  // Get current tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  
  try {
    // Ensure content script is injected
    await ensureContentScriptInjected(tab.id);
    
    // Send toggle message
    await chrome.tabs.sendMessage(tab.id, { 
      action: 'toggleHighlight',
      isEnabled: newState
    });
    
    // Update UI
    updateToggleUI(newState);
  } catch (error) {
    console.error('Error toggling highlight:', error);
    showNotification('Error toggling highlight mode. Please try again.');
  }
});

// Handle view reports button click
viewReportsButton.addEventListener('click', () => {
  chrome.windows.create({
    url: chrome.runtime.getURL('reports.html'),
    type: 'normal',
    width: 1024,
    height: 768,
    left: Math.round((screen.width - 1024) / 2),
    top: Math.round((screen.height - 768) / 2)
  });
});

// Handle keyboard shortcut
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-highlight') {
    const currentState = await loadToggleState();
    const newState = !currentState;
    
    await saveToggleState(newState);
    
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    
    try {
      // Ensure content script is injected
      await ensureContentScriptInjected(tab.id);
      
      // Send toggle message
      await chrome.tabs.sendMessage(tab.id, { 
        action: 'toggleHighlight',
        isEnabled: newState
      });
      
      // Update UI
      updateToggleUI(newState);
    } catch (error) {
      console.error('Error toggling highlight:', error);
      showNotification('Error toggling highlight mode. Please try again.');
    }
  }
});

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
  await loadToggleState();
  await loadRecentReports();
  await updateCounter();
  
  // Set popup size
  document.body.style.width = `${POPUP_WIDTH}px`;
  document.body.style.height = `${POPUP_HEIGHT}px`;
}); 