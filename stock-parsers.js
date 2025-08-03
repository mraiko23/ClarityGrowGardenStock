const axios = require('axios');

// Function to fetch and parse stock data
async function fetchGamersbergStock() {
  const maxRetries = 3;
  const retryDelay = 2000; // 2 seconds
  
  const stockData = {
    seeds: [],
    gear: [],
    eggs: []
  };

  // Helper function for retrying requests
  async function makeRequest(url, attempt = 1) {
    try {
      console.log(`Fetching data from ${url} (attempt ${attempt}/${maxRetries})...`);
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 15000
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching data (attempt ${attempt}/${maxRetries}):`, error.message);
      if (attempt < maxRetries) {
        console.log(`Retrying in ${retryDelay/1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return makeRequest(url, attempt + 1);
      }
      throw error;
    }
  }

  try {
    // Fetch gear and seeds
    console.log('Fetching gear and seeds data...');
    const gearAndSeeds = await makeRequest('https://growagardenstock.com/api/stock?type=gear-seeds');
    
    if (gearAndSeeds && gearAndSeeds.gear && gearAndSeeds.seeds) {
      // Parse gear data
      console.log('Processing gear...');
      gearAndSeeds.gear.forEach(item => {
        const match = item.match(/(.*?)\s*\*\*x(\d+)\*\*/);
        if (match) {
          const [_, name, quantity] = match;
          stockData.gear.push({
            name: name.trim(),
            quantity: parseInt(quantity)
          });
        }
      });

      // Parse seeds data
      console.log('Processing seeds...');
      gearAndSeeds.seeds.forEach(item => {
        const match = item.match(/(.*?)\s*\*\*x(\d+)\*\*/);
        if (match) {
          const [_, name, quantity] = match;
          stockData.seeds.push({
            name: name.trim(),
            quantity: parseInt(quantity)
          });
        }
      });
    }

    // Fetch eggs
    console.log('Fetching eggs data...');
    const eggsData = await makeRequest('https://growagardenstock.com/api/stock?type=egg');
    
    if (eggsData && eggsData.egg) {
      // Parse eggs data
      console.log('Processing eggs...');
      eggsData.egg.forEach(item => {
        const match = item.match(/(.*?)\s*\*\*x(\d+)\*\*/);
        if (match) {
          const [_, name, quantity] = match;
          stockData.eggs.push({
            name: name.trim(),
            quantity: parseInt(quantity)
          });
        }
      });
    }

    console.log('Processed data counts:', {
      seeds: stockData.seeds.length,
      gear: stockData.gear.length,
      eggs: stockData.eggs.length
    });

    return stockData;
  } catch (error) {
    console.error('Failed to fetch stock data:', error.message);
    return null;
  }
}

// Function to normalize and combine stock data
function normalizeStockData(data) {
  const normalizeName = (name) => {
    // Remove asterisks and clean up the name
    let cleanName = name.replace(/\*/g, '').trim();
    // Remove prefixes like "Seeds", "Gear", "Egg" from the beginning
    cleanName = cleanName.replace(/^(Seeds|Gear|Egg)/i, '').trim();
    return cleanName.toLowerCase();
  };
  
  // Remove duplicates and merge quantities
  const normalizeCategory = (items) => {
    const normalized = {};
    
    items.forEach(item => {
      const key = normalizeName(item.name);
      if (normalized[key]) {
        normalized[key].quantity += item.quantity;
      } else {
        const cleanName = item.name.replace(/^(Seeds|Gear|Egg)/i, '').trim();
        normalized[key] = {
          name: cleanName,
          quantity: item.quantity
        };
      }
    });
    
    return Object.values(normalized);
  };
  
  return {
    seeds: normalizeCategory(data.seeds || []),
    gear: normalizeCategory(data.gear || []),
    eggs: normalizeCategory(data.eggs || [])
  };
}

// Main function to get all stock data
async function getAllStockData() {
  try {
    console.log('Fetching stock data...');
    
    const stockData = await fetchGamersbergStock();
    
    if (stockData) {
      const normalizedData = normalizeStockData(stockData);
      console.log('New stock data detected:', normalizedData);
      return normalizedData;
    } else {
      console.log('No data available - returning empty data');
      return {
        seeds: [],
        gear: [],
        eggs: []
      };
    }
    
  } catch (error) {
    console.error('Error getting stock data:', error.message);
    return {
      seeds: [],
      gear: [],
      eggs: []
    };
  }
}

module.exports = {
  fetchGamersbergStock,
  getAllStockData
};
