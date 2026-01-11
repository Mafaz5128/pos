import React, { useState, useEffect } from "react";
import api from "../api/axios";

const ItemManagement = () => {
  // --- Items State ---
  const [items, setItems] = useState([]);
  const [itemLoading, setItemLoading] = useState(false);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemForm, setItemForm] = useState({
    item_name: "",
    category_id: "",
    barcode: "",
    cost_price: 0,
    selling_price: 0,
    default_discount: 0,
    tax: 0,
    is_stock_item: "YES",
    image_url: "",
  });
  const [itemImagePreview, setItemImagePreview] = useState("");
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [notification, setNotification] = useState({ show: false, message: "", type: "" });

  // --- Fetch Data ---
  const fetchItems = async () => {
    setItemLoading(true);
    try {
      const res = await api.get("/items");
      setItems(res.data.data);
    } catch (err) {
      console.error(err);
      showNotification("Failed to fetch items", "error");
    }
    setItemLoading(false);
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get("/categories");
      setCategories(res.data.data.filter(c => c.is_active === 1));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  // Notification helper
  const showNotification = (message, type) => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: "", type: "" });
    }, 3000);
  };

  // --- Item Handlers ---
  const openItemModal = (item = null) => {
    if (item) {
      setEditingItemId(item.id);
      setItemForm({
        item_name: item.item_name,
        category_id: item.category_id,
        barcode: item.barcode || "",
        cost_price: item.cost_price || 0,
        selling_price: item.selling_price || 0,
        default_discount: item.default_discount || 0,
        tax: item.tax || 0,
        is_stock_item: item.is_stock_item === 1 ? "YES" : "NO",
        image_url: "", // Reset image for editing
      });
      setItemImagePreview(item.image_url || "");
    } else {
      setEditingItemId(null);
      setItemForm({
        item_name: "",
        category_id: categories.length > 0 ? categories[0].id : "", // Set default category
        barcode: "",
        cost_price: 0,
        selling_price: 0,
        default_discount: 0,
        tax: 0,
        is_stock_item: "YES",
        image_url: "",
      });
      setItemImagePreview("");
    }
    setItemModalOpen(true);
  };

  const handleItemChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "image_url" && files && files[0]) {
      const file = files[0];
      setItemForm((prev) => ({ ...prev, image_url: file }));
      setItemImagePreview(URL.createObjectURL(file));
    } else {
      setItemForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const submitItem = async (e) => {
    e.preventDefault();

    // Validate required fields
    if (!itemForm.item_name || !itemForm.category_id) {
      showNotification("Please fill in all required fields", "error");
      return;
    }

    try {
      const formData = new FormData();

      // Append all form fields
      Object.keys(itemForm).forEach(key => {
        let value = itemForm[key];

        // Convert string values to numbers for numeric fields
        if (key === "cost_price" || key === "selling_price" || key === "default_discount" || key === "tax") {
          value = parseFloat(value) || 0;
        }

        // Convert is_stock_item to boolean/integer
        if (key === "is_stock_item") {
          value = value === "YES" ? 1 : 0;
        }

        // Only append image if it's a File object
        if (key === "image_url" && value instanceof File) {
          formData.append(key, value);
        } else if (key !== "image_url") {
          formData.append(key, value);
        }
      });

      // Let Axios set the Content-Type header automatically for FormData
      const config = {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      };

      if (editingItemId) {
        await api.put(`/items/${editingItemId}`, formData, config);
        showNotification("Item updated successfully", "success");
      } else {
        await api.post("/items", formData, config);
        showNotification("Item added successfully", "success");
      }

      fetchItems();
      setItemModalOpen(false);
    } catch (err) {
      console.error("Error details:", err);
      const errorMessage = err.response?.data?.message || err.message || "Failed to save item";
      showNotification(errorMessage, "error");
    }
  };

  const toggleItem = async (id) => {
    try {
      await api.patch(`/items/${id}/status`);
      await fetchItems();
      showNotification("Item status updated", "success");
    } catch (err) {
      console.error(err);
      showNotification("Failed to toggle item", "error");
    }
  };

  const handleDeleteItem = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete item "${name}"?`)) {
      return;
    }

    try {
      await api.delete(`/items/${id}`);
      await fetchItems();
      showNotification("Item deleted successfully", "success");
    } catch (err) {
      console.error(err);
      showNotification(err.response?.data?.message || "Failed to delete item", "error");
    }
  };

  // Filter items based on search term
  const filteredItems = items.filter(item =>
    item.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.barcode && item.barcode.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      {/* Notification */}
      {notification.show && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-md shadow-lg transform transition-all duration-300 ${notification.type === "success" ? "bg-green-500 text-white" : "bg-red-500 text-white"
          }`}>
          {notification.message}
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Item Management</h1>
              <p className="text-gray-500 mt-1">Manage your inventory items</p>
            </div>
            <button
              onClick={() => openItemModal()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
              Add Item
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="relative">
            <input
              type="text"
              placeholder="Search items by name, category, or barcode..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 absolute left-3 top-2.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Items Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {itemLoading ? (
            <div className="flex justify-center items-center p-12">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className={item.status === "INACTIVE" ? "bg-gray-50" : "hover:bg-gray-50 transition-colors"}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {item.image_url && (
                            <div className="flex-shrink-0 h-10 w-10 mr-3">
                              <img className="h-10 w-10 rounded-full object-cover" src={item.image_url} alt="" />
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900">{item.item_name}</div>
                            {item.barcode && <div className="text-xs text-gray-500">SKU: {item.barcode}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{item.category_name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">${item.selling_price}</div>
                        {item.cost_price && <div className="text-xs text-gray-500">Cost: ${item.cost_price}</div>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${item.is_stock_item === 1
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-800"
                          }`}>
                          {item.is_stock_item === 1 ? "Stock Item" : "Non-stock"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <button
                            onClick={() => toggleItem(item.id)}
                            className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none ${item.status === "ACTIVE" ? "bg-indigo-600" : "bg-gray-200"
                              }`}
                          >
                            <span className={`translate-x-0 inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${item.status === "ACTIVE" ? "translate-x-5" : "translate-x-0"
                              }`} />
                          </button>
                          <span className="ml-2 text-sm text-gray-600">
                            {item.status === "ACTIVE" ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => openItemModal(item)}
                            className="text-indigo-600 hover:text-indigo-900 flex items-center gap-1"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id, item.item_name)}
                            className="text-red-600 hover:text-red-900 flex items-center gap-1"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No items found</h3>
              <p className="mt-1 text-sm text-gray-500">Get started by creating a new item.</p>
              <div className="mt-6">
                <button
                  onClick={() => openItemModal()}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="-ml-1 mr-2 h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  New Item
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Item Modal */}
      {itemModalOpen && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl overflow-hidden max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-indigo-600 px-6 py-4">
              <h3 className="text-lg font-medium text-white">{editingItemId ? "Edit Item" : "Add New Item"}</h3>
            </div>
            <form onSubmit={submitItem} className="p-6 space-y-4">
              <div>
                <label htmlFor="item_name" className="block text-sm font-medium text-gray-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  id="item_name"
                  name="item_name"
                  placeholder="Enter item name"
                  value={itemForm.item_name}
                  onChange={handleItemChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="category_id" className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <select
                  id="category_id"
                  name="category_id"
                  value={itemForm.category_id}
                  onChange={handleItemChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.category_name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="selling_price" className="block text-sm font-medium text-gray-700 mb-1">Selling Price *</label>
                  <div className="relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-500 sm:text-sm">$</span>
                    </div>
                    <input
                      type="number"
                      id="selling_price"
                      name="selling_price"
                      placeholder="0.00"
                      value={itemForm.selling_price}
                      onChange={handleItemChange}
                      className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      step="0.01"
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cost_price" className="block text-sm font-medium text-gray-700 mb-1">Cost Price</label>
                  <div className="relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-500 sm:text-sm">$</span>
                    </div>
                    <input
                      type="number"
                      id="cost_price"
                      name="cost_price"
                      placeholder="0.00"
                      value={itemForm.cost_price}
                      onChange={handleItemChange}
                      className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      step="0.01"
                      min="0"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="barcode" className="block text-sm font-medium text-gray-700 mb-1">Barcode / SKU</label>
                <input
                  type="text"
                  id="barcode"
                  name="barcode"
                  placeholder="Enter barcode or SKU"
                  value={itemForm.barcode}
                  onChange={handleItemChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="default_discount" className="block text-sm font-medium text-gray-700 mb-1">Default Discount (%)</label>
                  <input
                    type="number"
                    id="default_discount"
                    name="default_discount"
                    placeholder="0"
                    value={itemForm.default_discount}
                    onChange={handleItemChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                    max="100"
                  />
                </div>

                <div>
                  <label htmlFor="tax" className="block text-sm font-medium text-gray-700 mb-1">Tax (%)</label>
                  <input
                    type="number"
                    id="tax"
                    name="tax"
                    placeholder="0"
                    value={itemForm.tax}
                    onChange={handleItemChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                    max="100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="is_stock_item" className="block text-sm font-medium text-gray-700 mb-1">Item Type</label>
                <select
                  id="is_stock_item"
                  name="is_stock_item"
                  value={itemForm.is_stock_item}
                  onChange={handleItemChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="YES">Stock Item</option>
                  <option value="NO">Non-stock Item</option>
                </select>
              </div>

              <div>
                <label htmlFor="image_url" className="block text-sm font-medium text-gray-700 mb-1">Item Image</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-gray-400 transition-colors">
                  <div className="space-y-1 text-center">
                    {itemImagePreview ? (
                      <div className="flex flex-col items-center">
                        <img src={itemImagePreview} alt="Item preview" className="mx-auto h-32 w-32 object-cover rounded-md" />
                        <button
                          type="button"
                          onClick={() => {
                            setItemImagePreview("");
                            setItemForm(prev => ({ ...prev, image_url: "" }));
                          }}
                          className="mt-2 text-sm text-red-600 hover:text-red-500"
                        >
                          Remove image
                        </button>
                      </div>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                          <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <div className="flex text-sm text-gray-600">
                          <label htmlFor="image_url" className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                            <span>Upload a file</span>
                            <input id="image_url" name="image_url" type="file" className="sr-only" onChange={handleItemChange} accept="image/*" />
                          </label>
                          <p className="pl-1">or drag and drop</p>
                        </div>
                        <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  {editingItemId ? "Update Item" : "Add Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ItemManagement;