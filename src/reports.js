import { bugReports } from './supabase.js';

// DOM elements
const reportsGrid = document.getElementById('reportsGrid');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const dateFrom = document.getElementById('dateFrom');
const dateTo = document.getElementById('dateTo');
const prevPage = document.getElementById('prevPage');
const nextPage = document.getElementById('nextPage');
const closeButton = document.getElementById('closeButton');

// State management
let currentPage = 1;
let totalReports = 0;
let searchTerm = '';
let dateRange = { from: null, to: null };

// Constants
const REPORTS_PER_PAGE = 12;

// Load reports with pagination and filters
async function loadReports() {
  try {
    loadingState.style.display = 'block';
    reportsGrid.style.display = 'none';
    emptyState.style.display = 'none';
    
    const { data, count } = await bugReports.getAll({
      page: currentPage,
      perPage: REPORTS_PER_PAGE,
      search: searchTerm,
      dateFrom: dateRange.from,
      dateTo: dateRange.to
    });
    
    totalReports = count || 0;
    
    if (!data || data.length === 0) {
      emptyState.textContent = searchTerm 
        ? `No reports found for "${searchTerm}"`
        : 'No reports found';
      emptyState.style.display = 'block';
      reportsGrid.style.display = 'none';
    } else {
      reportsGrid.innerHTML = data.map(report => `
        <div class="report-card">
          <div class="report-header">
            <span class="report-url">${new URL(report.url).hostname}</span>
            <span class="report-time">${new Date(report.timestamp).toLocaleString()}</span>
          </div>
          <div class="report-content">
            <div class="report-button">${report.text || 'Button'}</div>
            ${report.notes ? `<div class="report-notes">${report.notes}</div>` : ''}
            ${report.page_title ? `<div class="report-title">${report.page_title}</div>` : ''}
          </div>
          <div class="report-actions">
            <button class="btn" onclick="visitUrl('${report.url}')">Visit</button>
            <button class="btn btn-danger" onclick="deleteReport(${report.id})">Delete</button>
          </div>
        </div>
      `).join('');
      
      reportsGrid.style.display = 'grid';
      emptyState.style.display = 'none';
    }
    
    updatePagination();
  } catch (error) {
    console.error('Error loading reports:', error);
    emptyState.textContent = 'Error loading reports. Please try again.';
    emptyState.style.display = 'block';
    reportsGrid.style.display = 'none';
  } finally {
    loadingState.style.display = 'none';
  }
}

// Update pagination controls
function updatePagination() {
  const totalPages = Math.ceil(totalReports / REPORTS_PER_PAGE);
  const start = (currentPage - 1) * REPORTS_PER_PAGE + 1;
  const end = Math.min(start + REPORTS_PER_PAGE - 1, totalReports);
  
  prevPage.disabled = currentPage === 1;
  nextPage.disabled = currentPage === totalPages;
  
  // Update pagination info
  const paginationInfo = document.createElement('div');
  paginationInfo.className = 'pagination-info';
  paginationInfo.textContent = `${start}-${end} of ${totalReports}`;
  
  // Remove existing pagination info if any
  const existingInfo = document.querySelector('.pagination-info');
  if (existingInfo) {
    existingInfo.remove();
  }
  
  // Insert pagination info before the buttons
  const pagination = document.querySelector('.pagination');
  pagination.insertBefore(paginationInfo, pagination.firstChild);
}

// Event listeners
searchButton.addEventListener('click', () => {
  searchTerm = searchInput.value.trim();
  currentPage = 1;
  loadReports();
});

searchInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    searchTerm = searchInput.value.trim();
    currentPage = 1;
    loadReports();
  }
});

dateFrom.addEventListener('change', () => {
  dateRange.from = dateFrom.value;
  currentPage = 1;
  loadReports();
});

dateTo.addEventListener('change', () => {
  dateRange.to = dateTo.value;
  currentPage = 1;
  loadReports();
});

prevPage.addEventListener('click', () => {
  if (currentPage > 1) {
    currentPage--;
    loadReports();
  }
});

nextPage.addEventListener('click', () => {
  const totalPages = Math.ceil(totalReports / REPORTS_PER_PAGE);
  if (currentPage < totalPages) {
    currentPage++;
    loadReports();
  }
});

closeButton.addEventListener('click', () => {
  window.close();
});

// Global functions for report actions
window.visitUrl = (url) => {
  chrome.tabs.create({ url });
};

window.deleteReport = async (id) => {
  if (!confirm('Are you sure you want to delete this report?')) return;
  
  try {
    await bugReports.delete(id);
    loadReports();
  } catch (error) {
    console.error('Error deleting report:', error);
    alert('Error deleting report. Please try again.');
  }
};

// Listen for new reports
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'reportSubmitted') {
    loadReports();
  }
});

// Initial load with all reports
document.addEventListener('DOMContentLoaded', () => {
  // Set default date range to show all reports
  dateFrom.value = '';
  dateTo.value = '';
  loadReports();
}); 