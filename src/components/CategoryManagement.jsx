import React, { useState, useEffect } from "react";
import api from "../api/axios";

const CategoryManagement = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    category_name: "",
    description: "",
    default_discount: 0,
    default_tax: 0,
    image: null
  });

  /* ---------------- FETCH ---------------- */
  const fetchCategories = async () => {
    try {
      const res = await api.get("/categories");

      // Sort: active first, inactive last
      const sortedCategories = res.data.data.sort((a, b) => b.is_active - a.is_active);

      setCategories(sortedCategories);
    } catch (err) {
      console.error(err);
      alert("Failed to fetch categories");
    }
  };


  useEffect(() => {
    fetchCategories();
  }, []);

  /* ---------------- MODAL ---------------- */
  const openAddModal = () => {
    setEditingId(null);
    setForm({
      category_name: "",
      description: "",
      default_discount: 0,
      default_tax: 0,
      image: null
    });
    setIsModalOpen(true);
  };

  const openEditModal = (c) => {
    setEditingId(c.id);
    setForm({
      category_name: c.category_name,
      description: c.description || "",
      default_discount: c.default_discount || 0,
      default_tax: c.default_tax || 0,
      image: null
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setForm((p) => ({ ...p, image: files[0] }));
    } else {
      setForm((p) => ({ ...p, [name]: value }));
    }
  };

  /* ---------------- SAVE ---------------- */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let categoryId = editingId;

      // 1️⃣ Create / Update category
      if (editingId) {
        await api.put(`/categories/${editingId}`, {
          category_name: form.category_name,
          description: form.description,
          default_discount: form.default_discount,
          default_tax: form.default_tax
        });
      } else {
        const res = await api.post("/categories", {
          category_name: form.category_name,
          description: form.description,
          default_discount: form.default_discount,
          default_tax: form.default_tax
        });
        categoryId = res.data.data.category_id;
      }

      // 2️⃣ Upload image (if exists)
      if (form.image && categoryId) {
        const imgData = new FormData();
        imgData.append("image", form.image);

        await api.post(
          `/categories/${categoryId}/image`,
          imgData,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
      }

      fetchCategories();
      closeModal();
    } catch (err) {
      console.error(err);
      alert("Failed to save category");
    }

    setLoading(false);
  };

  /* ---------------- TOGGLE ---------------- */
  const toggleActive = async (id) => {
    try {
      await api.patch(`/categories/${id}/status`);
      fetchCategories();
    } catch (err) {
      alert("Failed to change status");
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete category "${name}"?`)) {
      return;
    }

    try {
      await api.delete(`/categories/${id}`);
      fetchCategories();
      alert("Category deleted successfully");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to delete category");
    }
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Category Management</h1>
          <button onClick={openAddModal} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg shadow-md transition-all duration-200 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            Add Category
          </button>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="p-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                <th className="p-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="p-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="p-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discount</th>
                <th className="p-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tax</th>
                <th className="p-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Image</th>
                <th className="p-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Active</th>
                <th className="p-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {categories.map((c) => (
                <tr key={c.id} className={!c.is_active ? "opacity-50 hover:bg-gray-50" : "hover:bg-gray-50 transition-colors"}>
                  <td className="p-4 text-sm font-medium text-gray-900">{c.category_code}</td>
                  <td className="p-4 text-sm text-gray-900 font-medium">{c.category_name}</td>
                  <td className="p-4 text-sm text-gray-500 max-w-xs">{c.description}</td>
                  <td className="p-4 text-sm text-gray-900">{c.default_discount}%</td>
                  <td className="p-4 text-sm text-gray-900">{c.default_tax}%</td>
                  <td className="p-4">
                    {c.image_url && (
                      <img
                        src={`${import.meta.env.VITE_API_BASE_URL}/${c.image_url}`}
                        alt=""
                        className="w-12 h-12 object-cover rounded-lg shadow-sm"
                      />
                    )}
                  </td>
                  <td className="p-4">
                    <label className="inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={c.is_active === 1}
                        onChange={() => toggleActive(c.id)}
                        className="sr-only peer"
                      />
                      <div className="relative w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </td>
                  <td className="p-4 flex gap-2">
                    <button onClick={() => openEditModal(c)} className="text-indigo-600 hover:text-indigo-900 font-medium text-sm flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                      </svg>
                      Edit
                    </button>
                    <button onClick={() => handleDelete(c.id, c.category_name)} className="text-red-600 hover:text-red-900 font-medium text-sm flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-4">
          {categories.map((c) => (
            <div key={c.id} className={`bg-white rounded-lg shadow-md p-4 ${!c.is_active ? "opacity-60" : ""}`}>
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  {c.image_url && (
                    <img
                      src={`${import.meta.env.VITE_API_BASE_URL}/${c.image_url}`}
                      alt=""
                      className="w-16 h-16 object-cover rounded-lg"
                    />
                  )}
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">{c.category_name}</h3>
                    <p className="text-sm text-gray-500">Code: {c.category_code}</p>
                  </div>
                </div>
                <label className="inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={c.is_active === 1}
                    onChange={() => toggleActive(c.id)}
                    className="sr-only peer"
                  />
                  <div className="relative w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              <p className="text-sm text-gray-600 mb-3">{c.description || "No description"}</p>

              <div className="flex justify-between items-center mb-3">
                <div className="flex gap-4">
                  <div className="text-sm">
                    <span className="text-gray-500">Discount:</span>
                    <span className="ml-1 font-medium">{c.default_discount}%</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-gray-500">Tax:</span>
                    <span className="ml-1 font-medium">{c.default_tax}%</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button onClick={() => openEditModal(c)} className="text-indigo-600 hover:text-indigo-900 font-medium text-sm flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                  </svg>
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
              <form onSubmit={handleSubmit} className="p-6">
                {/* Header */}
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-800">
                    {editingId ? "Edit Category" : "Add Category"}
                  </h2>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Category Name */}
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="category_name"
                    value={form.category_name}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="e.g. Beverages"
                  />
                </div>

                {/* Description */}
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows="3"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                    placeholder="Optional short description"
                  />
                </div>

                {/* Discount & Tax */}
                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      name="default_discount"
                      value={form.default_discount}
                      onChange={handleChange}
                      min="0"
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tax (%)
                    </label>
                    <input
                      type="number"
                      name="default_tax"
                      value={form.default_tax}
                      onChange={handleChange}
                      min="0"
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Image Upload */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category Image
                  </label>
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleChange}
                      className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4
                                file:rounded-lg file:border-0
                                file:bg-indigo-50 file:text-indigo-700
                                hover:file:bg-indigo-100 file:font-medium cursor-pointer"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-5 py-2.5 text-sm font-medium rounded-lg text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  >
                    {loading && (
                      <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    )}
                    {loading ? "Saving..." : editingId ? "Update Category" : "Add Category"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoryManagement;