// ============================================
// DATA LOADER UTILITY
// ============================================
//
// This module provides a centralized way to load submission data
// with support for version-specific overrides.
//
// Features:
// - Loads from centralized submissions.json by default
// - Supports version-specific data files (e.g., submissions-v2.json)
// - In-memory caching for performance
// - Graceful fallback to shared data if version-specific file doesn't exist
//
// ============================================

const fs = require('fs');
const path = require('path');

// Cache for loaded data to avoid repeated file reads
const dataCache = {};

/**
 * Load submissions data for a specific version
 * 
 * This function provides a flexible data loading strategy:
 * 1. First checks if a version-specific data file exists (e.g., submissions-v2.json)
 * 2. Falls back to shared submissions.json if version-specific file doesn't exist
 * 3. Caches loaded data in memory for better performance
 * 
 * Version-specific data files allow different versions to have different datasets
 * for testing or iteration purposes, while the shared file provides a common baseline.
 * 
 * @param {string} version - Version identifier (e.g., "v1", "v2") or null for shared data
 * @returns {array} Array of submission objects
 * 
 * @example
 * // Load v1 data (will use submissions-v1.json if it exists, otherwise submissions.json)
 * const v1Data = loadSubmissions('v1');
 * 
 * // Load shared data
 * const sharedData = loadSubmissions();
 * 
 * @throws {Error} If neither version-specific nor shared data file exists
 */
function loadSubmissions(version = null) {
  // Generate cache key based on version
  const cacheKey = version || 'shared';
  
  // Return cached data if available
  if (dataCache[cacheKey]) {
    return dataCache[cacheKey];
  }
  
  let data = null;
  
  // Try to load version-specific data first
  if (version) {
    const versionPath = path.join(__dirname, `submissions-${version}.json`);
    
    if (fs.existsSync(versionPath)) {
      try {
        data = require(versionPath);
        console.log(`✓ Loaded version-specific data: submissions-${version}.json`);
      } catch (error) {
        console.warn(`Warning: Failed to load version-specific data (${versionPath}):`, error.message);
        // Will fall through to shared data
      }
    }
  }
  
  // Fall back to shared data if version-specific data not found
  if (!data) {
    const sharedPath = path.join(__dirname, 'submissions.json');
    
    if (!fs.existsSync(sharedPath)) {
      throw new Error(`Data file not found: ${sharedPath}. Please ensure submissions.json exists in app/data/`);
    }
    
    try {
      data = require(sharedPath);
      if (version) {
        console.log(`✓ Using shared data for ${version} (version-specific file not found)`);
      }
    } catch (error) {
      throw new Error(`Failed to load shared submissions data: ${error.message}`);
    }
  }
  
  // Validate data structure
  if (!Array.isArray(data)) {
    throw new Error('Submissions data must be an array');
  }
  
  // Cache the loaded data
  dataCache[cacheKey] = data;
  
  return data;
}

/**
 * Clear the data cache
 * 
 * Useful for development or testing when you want to reload data files
 * without restarting the server.
 * 
 * @param {string} version - Specific version to clear, or null to clear all
 * 
 * @example
 * // Clear all cached data
 * clearCache();
 * 
 * // Clear only v1 cache
 * clearCache('v1');
 */
function clearCache(version = null) {
  if (version) {
    const cacheKey = version || 'shared';
    delete dataCache[cacheKey];
    console.log(`✓ Cleared data cache for: ${cacheKey}`);
  } else {
    // Clear all cache
    Object.keys(dataCache).forEach(key => delete dataCache[key]);
    console.log('✓ Cleared all data cache');
  }
}

/**
 * Get cache statistics
 * 
 * Returns information about what's currently cached in memory.
 * Useful for debugging and monitoring.
 * 
 * @returns {object} Cache statistics including cached versions and item counts
 * 
 * @example
 * const stats = getCacheStats();
 * console.log(stats);
 * // { cachedVersions: ['shared', 'v1'], totalItems: { shared: 100, v1: 95 } }
 */
function getCacheStats() {
  const cachedVersions = Object.keys(dataCache);
  const totalItems = {};
  
  cachedVersions.forEach(version => {
    totalItems[version] = Array.isArray(dataCache[version]) ? dataCache[version].length : 0;
  });
  
  return {
    cachedVersions,
    totalItems
  };
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  loadSubmissions,
  clearCache,
  getCacheStats
};
