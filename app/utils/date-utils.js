// ============================================
// DATE UTILITIES
// ============================================
//
// Utility functions for working with dates and file modification times
// Used primarily for determining version folder last modified dates
//

const fs = require('fs');
const path = require('path');

/**
 * Recursively finds the most recently modified file in a directory
 * 
 * This helper function walks through all files in a directory and its subdirectories
 * to find the file with the most recent modification time. This ensures we capture
 * changes to files in nested folders, not just the folder itself.
 * 
 * @param {string} dirPath - The directory path to search
 * @param {Date} currentMax - The current maximum modification time (for recursion)
 * @returns {Date|null} - The most recent modification time, or null if no files found
 */
function findMostRecentFileTime(dirPath, currentMax = null) {
  try {
    const items = fs.readdirSync(dirPath);
    let maxTime = currentMax;
    
    for (const item of items) {
      const itemPath = path.join(dirPath, item);
      
      try {
        const stats = fs.statSync(itemPath);
        
        if (stats.isFile()) {
          // Compare file modification time
          if (!maxTime || stats.mtime > maxTime) {
            maxTime = stats.mtime;
          }
        } else if (stats.isDirectory()) {
          // Skip special folders
          if (item === 'node_modules' || item === '.git') {
            continue;
          }
          // Recursively check subdirectories
          const subMaxTime = findMostRecentFileTime(itemPath, maxTime);
          if (subMaxTime && (!maxTime || subMaxTime > maxTime)) {
            maxTime = subMaxTime;
          }
        }
      } catch (err) {
        // Skip files/folders we can't read
        continue;
      }
    }
    
    return maxTime;
  } catch (err) {
    return currentMax;
  }
}

/**
 * Gets the last modified date of a version folder and formats it as MM/YY
 * 
 * This function recursively checks all files in the version folder and its
 * subdirectories to find the most recently modified file. This ensures the
 * date accurately reflects when any file in the version was last changed.
 * 
 * @param {string} versionPath - The version folder path (e.g., "v1", "baseline")
 * @param {string} viewsBasePath - The base path to the views directory (typically __dirname from routes.js)
 * @returns {string|null} - Formatted date string (MM/YY) or null if folder doesn't exist
 * 
 * @example
 * const appPath = path.join(__dirname, '..');
 * getVersionDate("v1", appPath) // returns "12/25" (based on most recent file modification)
 * getVersionDate("baseline", appPath) // returns "11/25" (based on most recent file modification)
 */
function getVersionDate(versionPath, viewsBasePath) {
  try {
    const fullPath = path.join(viewsBasePath, 'views', versionPath);
    
    // Check if folder exists
    const folderStats = fs.statSync(fullPath);
    if (!folderStats.isDirectory()) {
      return null;
    }
    
    // Recursively find the most recently modified file
    const mostRecentTime = findMostRecentFileTime(fullPath);
    
    if (!mostRecentTime) {
      // If no files found, use folder's modification time as fallback
      const lastModified = folderStats.mtime;
      const month = String(lastModified.getMonth() + 1).padStart(2, '0');
      const year = String(lastModified.getFullYear()).slice(-2);
      return `${month}/${year}`;
    }
    
    // Format the most recent modification time as MM/YY
    const month = String(mostRecentTime.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
    const year = String(mostRecentTime.getFullYear()).slice(-2); // Last 2 digits of year
    
    return `${month}/${year}`;
  } catch (err) {
    // If folder doesn't exist or can't be read, return null
    return null;
  }
}

/**
 * Format a date as "D Month YYYY" (e.g., "17 March 2026").
 *
 * @param {Date} [date] - Date to format (defaults to now)
 * @returns {string} Formatted date string
 */
function formatDateOnly(date) {
  var d = date || new Date();
  return d.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
}

/**
 * Format a date as "D Month YYYY at HH:MM" (e.g., "17 March 2026 at 14:32").
 *
 * @param {Date} [date] - Date to format (defaults to now)
 * @returns {string} Formatted date and time string
 */
function formatDateTime(date) {
  var d = date || new Date();
  var dateStr = d.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
  var timeStr = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return dateStr + ' at ' + timeStr;
}

/**
 * Format a number with locale-aware thousands separators (en-GB).
 *
 * @param {number} n - Number to format
 * @returns {string} Formatted string (e.g., "1,234")
 */
function formatNumber(n) {
  return Number(n).toLocaleString('en-GB');
}

/**
 * Parse a submission date string into a Date object.
 * Handles formats like "15 Nov 2025" and "9 Sep 2025".
 *
 * @param {string} dateString - Date string from submissions data
 * @returns {Date|null} Parsed date or null if invalid
 */
function parseSubmissionDate(dateString) {
  if (!dateString) return null;
  var parsed = new Date(dateString);
  if (isNaN(parsed.getTime())) return null;
  return parsed;
}

/**
 * Calculate the number of whole days between two dates.
 *
 * @param {Date} from - Start date
 * @param {Date} to - End date
 * @returns {number} Number of days (floored)
 */
function daysBetween(from, to) {
  var msPerDay = 1000 * 60 * 60 * 24;
  return Math.floor((to - from) / msPerDay);
}

/**
 * Format an ISO date string (YYYY-MM-DD) as "D Month YYYY" for display.
 * Returns the original string if it can't be parsed.
 *
 * @param {string} isoDate - ISO date string (e.g., "2026-11-15")
 * @returns {string} Formatted date (e.g., "15 November 2026")
 */
function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  var d = new Date(isoDate);
  if (isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
}

module.exports = {
  getVersionDate,
  findMostRecentFileTime,
  formatDateOnly,
  formatDateTime,
  formatNumber,
  parseSubmissionDate,
  daysBetween,
  formatDisplayDate
};

