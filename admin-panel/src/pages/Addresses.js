import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Addresses.css';

const Addresses = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get('http://localhost:5000/api/admin/addresses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAddresses(response.data.addresses);
      setLoading(false);
    } catch (error) {
      setError('Failed to fetch addresses');
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>{error}</div>;

  return (
    <div className="addresses-container">
      <h2>Saved Addresses</h2>
      <table className="addresses-table">
        <thead>
          <tr>
            <th>User</th>
            <th>Name</th>
            <th>Address</th>
            <th>City</th>
            <th>State</th>
            <th>Zip Code</th>
            <th>Phone</th>
            <th>Created At</th>
          </tr>
        </thead>
        <tbody>
          {addresses.map((address) => (
            <tr key={address._id}>
              <td>{address.userId.name} ({address.userId.email})</td>
              <td>{address.name}</td>
              <td>{address.address}</td>
              <td>{address.city}</td>
              <td>{address.state}</td>
              <td>{address.zipCode}</td>
              <td>{address.phoneNumber}</td>
              <td>{new Date(address.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Addresses;
