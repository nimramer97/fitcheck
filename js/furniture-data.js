/**
 * Built-in furniture catalog (all dimensions in centimetres).
 */
window.FitCheckFurniture = (() => {
  const CATALOG = [
    // Bedroom
    { id: 'single-bed', name: 'Single Bed', category: 'Bedroom', lengthCm: 190, widthCm: 90, color: '#dce6dc', style: 'bed' },
    { id: 'double-bed', name: 'Double Bed', category: 'Bedroom', lengthCm: 190, widthCm: 135, color: '#d5e2d6', style: 'bed' },
    { id: 'queen-bed', name: 'Queen Bed', category: 'Bedroom', lengthCm: 203, widthCm: 152, color: '#cfe0d0', style: 'bed' },
    { id: 'wardrobe', name: 'Wardrobe', category: 'Bedroom', lengthCm: 120, widthCm: 60, color: '#e5ddd0', style: 'cabinet' },
    { id: 'bedside-table', name: 'Bedside Table', category: 'Bedroom', lengthCm: 50, widthCm: 45, color: '#e8e0d5', style: 'table' },

    // Living Room
    { id: 'sofa-3', name: '3-Seater Sofa', category: 'Living Room', lengthCm: 210, widthCm: 90, color: '#d9e0db', style: 'sofa' },
    { id: 'armchair', name: 'Armchair', category: 'Living Room', lengthCm: 85, widthCm: 85, color: '#dfe5e0', style: 'sofa' },
    { id: 'coffee-table', name: 'Coffee Table', category: 'Living Room', lengthCm: 110, widthCm: 60, color: '#eadfcf', style: 'table' },
    { id: 'tv-stand', name: 'TV Stand', category: 'Living Room', lengthCm: 150, widthCm: 45, color: '#dfd6c7', style: 'cabinet' },

    // Office
    { id: 'desk', name: 'Study / Work Desk', category: 'Office', lengthCm: 140, widthCm: 70, color: '#e8dfd1', style: 'table' },
    { id: 'office-chair', name: 'Office Chair', category: 'Office', lengthCm: 62, widthCm: 62, color: '#d7ded8', style: 'chair' },
    { id: 'bookshelf', name: 'Bookshelf', category: 'Office', lengthCm: 90, widthCm: 35, color: '#e2d7c5', style: 'cabinet' },

    // Dining
    { id: 'dining-table-4', name: 'Dining Table (4-Seat)', category: 'Dining', lengthCm: 140, widthCm: 85, color: '#eadfce', style: 'table' },
    { id: 'dining-table-6', name: 'Dining Table (6-Seat)', category: 'Dining', lengthCm: 180, widthCm: 95, color: '#e6dac7', style: 'table' },
    { id: 'dining-chair', name: 'Dining Chair', category: 'Dining', lengthCm: 48, widthCm: 48, color: '#dbe2dc', style: 'chair' },

    // Other
    { id: 'fridge', name: 'Refrigerator', category: 'Other', lengthCm: 75, widthCm: 75, color: '#e4e7e9', style: 'appliance' },
    { id: 'storage-cabinet', name: 'Storage Cabinet', category: 'Other', lengthCm: 100, widthCm: 45, color: '#e5ddd0', style: 'cabinet' },
    { id: 'washing-machine', name: 'Washing Machine', category: 'Other', lengthCm: 60, widthCm: 60, color: '#e4e7e9', style: 'appliance' },
  ];

  const CATEGORIES = ['All', 'Bedroom', 'Living Room', 'Office', 'Dining', 'Other'];

  return {
    CATALOG,
    CATEGORIES,
  };
})();
