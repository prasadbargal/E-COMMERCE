import React, { useState } from 'react';
import adminService from '../services/adminService';
import './AddProductForm.css'; // Assuming you will create a CSS file for styling

const AddProductForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    discount: '',
    stock: '',
    sizes: '',
    colors: '',
    description: '',
    imageUrl: '',
    brand: '',
    material: '',
    shippingInfo: '',
    returnPolicy: '',
    tags: '',
    visibility: true
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await adminService.createProduct(formData);
      console.log('Product added:', response.data);
      // Optionally reset the form or show a success message
      alert('Product added successfully!');
      setFormData({
        name: '',
        category: '',
        price: '',
        discount: '',
        stock: '',
        sizes: '',
        colors: '',
        description: '',
        imageUrl: '',
        brand: '',
        material: '',
        shippingInfo: '',
        returnPolicy: '',
        tags: ''
      });
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Error adding product. Please try again.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Add New Product</h2>
      <input type="text" name="name" placeholder="Product Name" value={formData.name} onChange={handleChange} required />
      <select name="category" value={formData.category} onChange={handleChange} required>
        <option value="">Select Category</option>
        <option value="Men">Men</option>
        <option value="Women">Women</option>
        <option value="Kids">Kids</option>
      </select>
      <input type="number" name="price" placeholder="Price" value={formData.price} onChange={handleChange} required />
      <input type="number" name="discount" placeholder="Discount (%)" value={formData.discount} onChange={handleChange} />
      <input type="number" name="stock" placeholder="Stock Quantity" value={formData.stock} onChange={handleChange} required />
      <input type="text" name="sizes" placeholder="Sizes Available (comma separated)" value={formData.sizes} onChange={handleChange} />
      <input type="text" name="colors" placeholder="Colors Available (comma separated)" value={formData.colors} onChange={handleChange} />
      <textarea name="description" placeholder="Description" value={formData.description} onChange={handleChange} required></textarea>
      <input type="text" name="imageUrl" placeholder="Image URL" value={formData.imageUrl} onChange={handleChange} required />
      <input type="text" name="brand" placeholder="Brand" value={formData.brand} onChange={handleChange} required />
      <input type="text" name="material" placeholder="Material" value={formData.material} onChange={handleChange} required />
      <textarea name="shippingInfo" placeholder="Shipping Information" value={formData.shippingInfo} onChange={handleChange} required></textarea>
      <textarea name="returnPolicy" placeholder="Return Policy" value={formData.returnPolicy} onChange={handleChange} required></textarea>
      <input type="text" name="tags" placeholder="Tags (comma separated)" value={formData.tags} onChange={handleChange} />
      <label>
        <input
          type="checkbox"
          name="visibility"
          checked={formData.visibility}
          onChange={(e) => setFormData({ ...formData, visibility: e.target.checked })}
        />
        Visible to customers
      </label>
      <button type="submit">Add Product</button>
    </form>
  );
};

export default AddProductForm;
