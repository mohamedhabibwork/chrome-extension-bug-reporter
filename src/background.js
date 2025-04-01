import { bugReports } from './supabase.js';

// Background service worker
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-highlight') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    try {
      // Get current state
      const { isHighlightEnabled = false } = await chrome.storage.local.get('isHighlightEnabled');
      const newState = !isHighlightEnabled;

      // Update storage
      await chrome.storage.local.set({ isHighlightEnabled: newState });

      // Ensure content script is injected
      try {
        await chrome.tabs.sendMessage(tab.id, { action: 'ping' });
      } catch (error) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Send toggle message
      await chrome.tabs.sendMessage(tab.id, { 
        action: 'toggleHighlight',
        isEnabled: newState
      });
    } catch (error) {
      console.error('Error toggling highlight mode:', error);
    }
  }
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'submitReport') {
    bugReports.create(message.report)
      .then(() => {
        sendResponse({ success: true });
      })
      .catch(error => {
        console.error('Error submitting report:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep the message channel open for async response
  }

  // Update badge with report count
  updateBadge();
});

// Update badge with report count
async function updateBadge() {
  try {
    const count = await bugReports.getCount();
    await chrome.action.setBadgeText({ text: count?.toString() || '0' });
    await chrome.action.setBadgeBackgroundColor({ color: '#FF4444' });
  } catch (error) {
    console.error('Error updating badge:', error);
    // Set badge to show error state
    await chrome.action.setBadgeText({ text: '!' });
    await chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
  }
}

// Initialize badge and handle extension installation/update
chrome.runtime.onInstalled.addListener(() => {
  updateBadge();
});

// Initialize badge
updateBadge(); 