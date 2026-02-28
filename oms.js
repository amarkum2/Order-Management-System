/**
 * 1. Custom Promise Implementation
 */
const STATE = {
  PENDING: 'PENDING',
  FULFILLED: 'FULFILLED',
  REJECTED: 'REJECTED',
};

class MyPromise {
  constructor(executor) {
    this.state = STATE.PENDING;
    this.value = undefined;
    this.handlers = [];

    try {
      executor(this._resolve.bind(this), this._reject.bind(this));
    } catch (err) {
      this._reject(err);
    }
  }

  _resolve(value) {
    if (this.state !== STATE.PENDING) return;
    
    // Handle if value is a Promise itself
    if (value instanceof MyPromise) {
      value.then(this._resolve.bind(this), this._reject.bind(this));
      return;
    }

    this.state = STATE.FULFILLED;
    this.value = value;
    this._executeHandlers();
  }

  _reject(error) {
    if (this.state !== STATE.PENDING) return;
    this.state = STATE.REJECTED;
    this.value = error;
    this._executeHandlers();
  }

  _executeHandlers() {
    if (this.state === STATE.PENDING) return;

    this.handlers.forEach((handler) => {
      
      queueMicrotask(() => {
        const callback = this.state === STATE.FULFILLED ? handler.onSuccess : handler.onFail;
        
        if (!callback) {
          
          this.state === STATE.FULFILLED 
            ? handler.nextResolve(this.value) 
            : handler.nextReject(this.value);
          return;
        }

        try {
          const result = callback(this.value);
          handler.nextResolve(result);
        } catch (err) {
          handler.nextReject(err);
        }
      });
    });
    
    this.handlers = [];
  }

  then(onSuccess, onFail) {
    return new MyPromise((resolve, reject) => {
      this.handlers.push({
        onSuccess,
        onFail,
        nextResolve: resolve,
        nextReject: reject,
      });
      this._executeHandlers();
    });
  }

  catch(onFail) {
    return this.then(null, onFail);
  }

  static resolve(value) {
    return new MyPromise((resolve) => resolve(value));
  }
}

/**
 * 2. Debounce Implementation
 * Ensures a function is only called once after a specified delay.
 */
const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func.apply(null, args);
    }, delay);
  };
};

class OrderManagementSystem {
  constructor() {
    // using Map for O(1) access by ID, but we will convert to array for filtering/sorting
    this.orders = new Map();
  }

  // --- CRUD Operations ---

  addOrder(customerName, amount, status = 'PENDING') {
    if (!customerName || typeof customerName !== 'string') throw new Error("Invalid Customer Name");
    if (amount === undefined || amount < 0) throw new Error("Invalid Amount");

    const id = this._generateId();
    const newOrder = {
      id,
      customerName,
      amount,
      status: status.toUpperCase(),
      createdAt: new Date()
    };

    this.orders.set(id, newOrder);
    return newOrder;
  }

  updateOrder(id, updates) {
    if (!this.orders.has(id)) throw new Error(`Order ID ${id} not found.`);

    const existingOrder = this.orders.get(id);
    
    
    const { id: _, createdAt: __, ...safeUpdates } = updates;
    
    const updatedOrder = {
      ...existingOrder,
      ...safeUpdates,
      // Optional: updated timestamp could be added here
    };

    this.orders.set(id, updatedOrder);
    return updatedOrder;
  }

  deleteOrder(id) {
    if (!this.orders.has(id)) return false;
    return this.orders.delete(id);
  }

  getOrder(id) {
    return this.orders.get(id);
  }

  // --- Filtering & Sorting ---

  filterByStatus(status) {
    const targetStatus = status.toUpperCase();
    return Array.from(this.orders.values()).filter(
      order => order.status === targetStatus
    );
  }

  sortByDate(sortOrder = 'ASC') {
    const allOrders = Array.from(this.orders.values());
    return allOrders.sort((a, b) => {
      return sortOrder === 'ASC' 
        ? a.createdAt - b.createdAt 
        : b.createdAt - a.createdAt;
    });
  }

  
  
  _generateId() {
    return '_' + Math.floor(Math.random() * 1001);
  }
}

// Initialize System
const oms = new OrderManagementSystem();
const log = (msg) => console.log(`[System]: ${msg}`);

// 1. Populate Data
try {
  log("Adding Orders...");
  oms.addOrder("Shalini Suman", 150.50, "SHIPPED");
  oms.addOrder("Priya Suman", 200.00, "PENDING");
  
  // Artificial delay to ensure timestamps differ for sorting demo
  const start = Date.now();
  while (Date.now() - start < 10) {} 
  
  oms.addOrder("Suman Dey", 50.00, "DELIVERED");
  
  const pendingOrder = oms.addOrder("Sujyoti Raj", 999.00, "PENDING");
  console.table(Array.from(oms.orders.values()));

  // 2. Update Data
  log("Updating Sujyoti's order amount...");
  oms.updateOrder(pendingOrder.id, { amount: 1050.00 });
  
  // 3. Filter Data
  log("Filtering by 'PENDING' status:");
  console.table(oms.filterByStatus('PENDING'));

  // 4. Sort Data
  log("Sorting by Date (DESC):");
  console.table(oms.sortByDate('DESC'));

} catch (e) {
  console.error(e.message);
}

// --- Demonstrating Custom Promise & Debounce ---

const searchOrders = (query) => {
  return new MyPromise((resolve, reject) => {
    console.log(`\nProcessing search for: "${query}"...`);
    
    
    if (!query) {
      reject("Search query cannot be empty");
    } else {
      const results = Array.from(oms.orders.values())
        .filter(o => o.customerName.toLowerCase().includes(query.toLowerCase()));
      resolve(results);
    }
  });
};

// Create a debounced version of the search handler
const handleSearchInput = debounce((query) => {
  searchOrders(query)
    .then((results) => {
      console.log(`Found ${results.length} order(s) for "${query}":`);
      
      console.log(results.map(r => `${r.customerName} (${r.status})`));
      return "Search Complete"; 
    })
    .then((status) => {
      console.log(`Status chain: ${status}`);
    })
    .catch((err) => {
      console.error("Search Error:", err);
    });
}, 1000); // 1 second debounce delay

// --- Execution Trigger ---

log("Simulating rapid user typing for search...");

handleSearchInput("S");
handleSearchInput("Su");
handleSearchInput("Sum");
handleSearchInput("Suma");
handleSearchInput("Suman");
